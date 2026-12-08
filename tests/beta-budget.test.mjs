import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID, createHash } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { BETA_POLICY, createBetaLedger, checkLedger, beginAssessment, reserveGeneration, releaseGeneration, requirePilotOpen, conservativeInputAllowance } from '../lib/beta-policy.ts';
import { updateBeta, redisBetaStore, BETA_CAS_LUA } from '../lib/beta-store.ts';
import { betaConfig, participantForCode, signBetaSession, verifyBetaSession, cookieFromRequest, betaResponse, localMockOnly } from '../lib/beta-access.ts';
import { XLABS_GUIDE_SYSTEM_PROMPT } from '../lib/xlabs-guide-prompt.ts';

const start = 1793059200000;
test('legacy mock escape requires both explicit test mode and exact loopback destination',()=>{
  assert.equal(localMockOnly({}),false);
  assert.equal(localMockOnly({XLABS_LOCAL_MOCK:'1',AI_GATEWAY_BASE_URL:'https://ai-gateway.vercel.sh'}),false);
  assert.equal(localMockOnly({AI_GATEWAY_BASE_URL:'http://127.0.0.1:4010'}),false);
  assert.equal(localMockOnly({XLABS_LOCAL_MOCK:'1',AI_GATEWAY_BASE_URL:'http://127.0.0.1:4010'}),true);
});
const fresh = () => createBetaLedger('pilot-test', start);
const assessment = (state, id='P1') => { const key=randomUUID(); beginAssessment(state,id,key,start); return key; };

test('pilot pricing uses integer nanodollars; proposed token envelope costs $0.0026, not one cent', () => {
  assert.equal(20000*BETA_POLICY.inputPriceNano+4000*BETA_POLICY.outputPriceNano,2600000);
  assert.equal(BETA_POLICY.budgetNano,3e9); assert.equal(BETA_POLICY.testBudgetNano,1e7);
  assert.ok(conservativeInputAllowance('ع')>4096);
  assert.ok(conservativeInputAllowance('<|endoftext|>')>4096);
  const input=conservativeInputAllowance({system:XLABS_GUIDE_SYSTEM_PROMPT,messages:[{role:'user',content:[{type:'text',text:'Hello'}]}]});
  assert.ok(input<=BETA_POLICY.inputPerTest,'the actual full system prompt must fit at least one paid admission');
});
test('three starts per participant per UTC day, separate people and exact reset', () => {
  const state=fresh(); for(let i=0;i<3;i++)assessment(state);
  assert.throws(()=>assessment(state),{status:429}); assessment(state,'P2');
  beginAssessment(state,'P1',randomUUID(),start+86400000);
});
test('expiry, future window, operator stop and per-user revocation deny access', () => {
  const state=fresh(); assert.throws(()=>requirePilotOpen(state,'P1',start-1),{status:403});
  requirePilotOpen(state,'P1',state.ends-1); assert.throws(()=>requirePilotOpen(state,'P1',state.ends),{status:403});
  state.revoked=['P1']; assert.throws(()=>requirePilotOpen(state,'P1',start),{status:401});
  requirePilotOpen(state,'P2',start); state.enabled=false; assert.throws(()=>requirePilotOpen(state,'P2',start),{status:403});
});
test('assessment ownership, bounded input and repeated history count on every paid admission', () => {
  const state=fresh(), id=assessment(state);
  assert.throws(()=>reserveGeneration(state,'P2',id,randomUUID(),100,start),{status:403});
  assert.throws(()=>reserveGeneration(state,'P1',id,randomUUID(),NaN,start),{status:429});
  const r=randomUUID();reserveGeneration(state,'P1',id,r,10000,start);releaseGeneration(state,'P1',r);
  reserveGeneration(state,'P1',id,randomUUID(),10000,start+60000);
  assert.equal(state.assessments[id].input,20000);
  assert.throws(()=>reserveGeneration(state,'P1',id,randomUUID(),1,start+180000),{status:429});
});
test('per-person concurrency survives lease retry; stale finish cannot release a newer lease', () => {
  const state=fresh(), id=assessment(state), old=randomUUID(), next=randomUUID();
  reserveGeneration(state,'P1',id,old,100,start);
  assert.throws(()=>reserveGeneration(state,'P1',id,next,100,start+1),{status:429});
  const held=state.reserved;
  reserveGeneration(state,'P1',id,next,100,start+120000); releaseGeneration(state,'P1',old);
  assert.equal(state.active.P1.id,next); assert.ok(state.reserved>held);
});
test('minute rate, output truncation budget and no refund on failure/cancellation', () => {
  const state=fresh(),id=assessment(state); let last;
  for(let i=0;i<2;i++){const r=randomUUID();last=reserveGeneration(state,'P1',id,r,100,start);releaseGeneration(state,'P1',r);}
  assert.throws(()=>reserveGeneration(state,'P1',id,randomUUID(),100,start),{status:429});
  for(let i=0;i<2;i++){const r=randomUUID();last=reserveGeneration(state,'P1',id,r,100,start+60000);releaseGeneration(state,'P1',r);}
  assert.equal(last.output,400);assert.equal(state.assessments[id].output,4000);
  const held=state.reserved;assert.throws(()=>reserveGeneration(state,'P1',id,randomUUID(),100,start+180000),{status:429});
  assert.equal(state.reserved,held);
});
test('global and per-assessment monetary limits reject before incrementing counters', () => {
  for(const scope of ['global','assessment']){
    const state=fresh(),id=assessment(state), before=JSON.stringify(state);
    if(scope==='global')state.reserved=BETA_POLICY.budgetNano;
    else state.assessments[id].reserved=BETA_POLICY.testBudgetNano;
    const exhausted=JSON.stringify(state);
    assert.throws(()=>reserveGeneration(state,'P1',id,randomUUID(),100,start),{status:429});
    assert.equal(JSON.stringify(state),exhausted);assert.notEqual(before,exhausted);
  }
});
test('missing, corrupted and wrong-campaign ledgers fail closed without recreation',async()=>{
  for(const value of [null,'broken','{}',JSON.stringify({...fresh(),campaign:'another'})]){
    let writes=0;const store={read:async()=>value,compareAndSet:async()=>{writes++;return true;}};
    await assert.rejects(updateBeta(store,'pilot-test',()=>{}),{status:503});assert.equal(writes,0);
  }
  assert.throws(()=>checkLedger({...fresh(),reserved:-1},'pilot-test'),{status:503});
  for(const field of ['active','daily','minute','assessments'])assert.throws(()=>checkLedger({...fresh(),[field]:[]},'pilot-test'),{status:503});
});
test('two independent clients share durable atomic budget under 100 racing admissions and restart',async()=>{
  // SQLite is a LOCAL contract test backend, never a Vercel production fallback.
  const dir=mkdtempSync(join(tmpdir(),'xlabs-beta-')),path=join(dir,'test.db');
  let first,second;
  const connect=()=>{
    const db=new DatabaseSync(path);db.exec('CREATE TABLE IF NOT EXISTS ledger (id INTEGER PRIMARY KEY, state TEXT NOT NULL)');
    return {db,store:{read:async()=>db.prepare('SELECT state FROM ledger WHERE id=1').get()?.state??null,
      compareAndSet:async(previous,next)=>Number(db.prepare('UPDATE ledger SET state=? WHERE id=1 AND state=?').run(next,previous).changes)===1}};
  };
  try{
    first=connect();second=connect();const state=fresh(),ids={};
    for(let i=1;i<=6;i++)ids['P'+i]=assessment(state,'P'+i);
    const one=100*50+1200*400;state.reserved=BETA_POLICY.budgetNano-10*one;
    first.db.prepare('INSERT INTO ledger VALUES(1,?)').run(JSON.stringify(state));
    const results=await Promise.allSettled(Array.from({length:100},(_,i)=>{
      const participant='P'+(i%6+1),r=randomUUID();return updateBeta((i%2?first:second).store,'pilot-test',s=>{
        reserveGeneration(s,participant,ids[participant],r,100,start);releaseGeneration(s,participant,r);
      });
    }));
    assert.equal(results.filter(r=>r.status==='fulfilled').length,10);
    assert.equal(JSON.parse(await first.store.read()).reserved,BETA_POLICY.budgetNano);
    first.db.close();second.db.close();first=connect();second=connect();
    await assert.rejects(updateBeta(second.store,'pilot-test',s=>reserveGeneration(s,'P1',ids.P1,randomUUID(),100,start+60000)),{status:429});
  }finally{first?.db.close();second?.db.close();rmSync(dir,{recursive:true,force:true});}
});
test('Redis adapter sends atomic CAS and masks credentials/raw errors; transport outage and conflicts fail closed',async()=>{
  const seen=[];const transport=async(url,options)=>{seen.push(JSON.parse(options.body));return Response.json({result:seen.length===1?JSON.stringify(fresh()):1});};
  const store=redisBetaStore('https://test.upstash.io','PRIVATE_SENTINEL','pilot-test',transport);
  await updateBeta(store,'pilot-test',s=>assessment(s));
  assert.equal(seen[0][0],'GET');assert.deepEqual(seen[1].slice(0,4),['EVAL',BETA_CAS_LUA,'1','xlabs:beta:pilot-test']);
  const failing=redisBetaStore('https://test.upstash.io','PRIVATE_SENTINEL','pilot-test',async()=>{throw new Error('PRIVATE_SENTINEL');});
  await assert.rejects(failing.read(),e=>e.status===503&&!e.message.includes('PRIVATE_SENTINEL'));
  await assert.rejects(updateBeta({read:async()=>JSON.stringify(fresh()),compareAndSet:async()=>false},'pilot-test',()=>{}),{status:503});
  for(const url of ['http://test.upstash.io','https://test.upstash.io.evil.test','https://test.upstash.io/?secret=1'])assert.throws(()=>redisBetaStore(url,'token','pilot-test'));
});

const code='A'.repeat(43), secret='S'.repeat(43);
const config={campaign:'pilot-test',secret,participants:[{id:'P1',codeHash:createHash('sha256').update(code).digest('hex')}],url:'https://test.upstash.io',token:'secret'};
test('individual codes sign HttpOnly-session payloads; tamper, expiry, revocation and campaign switching rejected',()=>{
  const person=participantForCode(code,config),cookie=signBetaSession(person,config,start+1000);
  assert.equal(verifyBetaSession(cookie,config,start),'P1');
  for(const value of [undefined,cookie+'x',cookie.replace(/^./,'!')])assert.throws(()=>verifyBetaSession(value,config,start),{status:401});
  assert.throws(()=>verifyBetaSession(cookie,config,start+1000),{status:401});
  assert.throws(()=>verifyBetaSession(cookie,{...config,participants:[]},start),{status:401});
  assert.throws(()=>verifyBetaSession(cookie,{...config,campaign:'other'},start),{status:401});
  assert.throws(()=>participantForCode('B'.repeat(43),config),{status:401});
  assert.equal(cookieFromRequest(new Request('https://app.test',{headers:{cookie:'other=x; xlabs_beta='+cookie}})),cookie);
});
test('missing or duplicate access configuration is closed and error responses never echo raw exceptions',async()=>{
  const env={XLABS_BETA_CAMPAIGN:'pilot-test',XLABS_BETA_SESSION_SECRET:secret,XLABS_BETA_PARTICIPANTS:JSON.stringify(config.participants),XLABS_BETA_REDIS_URL:config.url,XLABS_BETA_REDIS_TOKEN:'token'};
  assert.equal(betaConfig(env).participants.length,1);
  for(const bad of [{},{...env,XLABS_BETA_PARTICIPANTS:JSON.stringify([...config.participants,...config.participants])}])assert.throws(()=>betaConfig(bad),{status:503});
  const response=betaResponse(new Error('PRIVATE_SENTINEL'));assert.equal(response.status,503);assert.ok(!(await response.text()).includes('PRIVATE_SENTINEL'));
});
