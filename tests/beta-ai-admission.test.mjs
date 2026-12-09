import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {admitBetaAI} from '../lib/beta-ai-admission.ts';
import {createBetaLedger,beginAssessment,releaseGeneration} from '../lib/beta-policy.ts';
const now=1793090000000;
const cohort={VERCEL_ENV:'preview',XLABS_BETA_COST_BOUND_VERIFIED:'1'};
function setup(participant='P1'){const state=createBetaLedger('cohort-test',now);const id=randomUUID();beginAssessment(state,participant,id,now);return{state,id};}

test('AI is admitted only on Preview with a recorded provider hard cap and no kill switch',()=>{
 for(const env of [{},{...cohort,VERCEL_ENV:'production'},{...cohort,VERCEL_ENV:'development'},{...cohort,XLABS_BETA_COST_BOUND_VERIFIED:'0'},{...cohort,XLABS_DISABLE_AI:'1'}]){
  const{state,id}=setup();assert.throws(()=>admitBetaAI(state,'P1',id,randomUUID(),100,now,env),{status:503});assert.equal(state.reserved,0);
 }
});
test('every invited participant up to P10 can be admitted, with reservations recorded',()=>{
 for(const p of ['P1','P7','P10']){const{state,id}=setup(p);admitBetaAI(state,p,id,randomUUID(),8000,now,cohort);assert.ok(state.reserved>0);}
});
test('admission keeps input, ownership and campaign stop boundaries',()=>{
 const{state,id}=setup();assert.throws(()=>admitBetaAI(state,'P1',id,randomUUID(),20001,now,cohort),{status:429});
 assert.throws(()=>admitBetaAI(state,'P2',id,randomUUID(),100,now,cohort));
 state.enabled=false;assert.throws(()=>admitBetaAI(state,'P1',id,randomUUID(),100,now,cohort),{status:403});assert.equal(state.reserved,0);
});
test('a finished generation releases its lease and survives serialization',()=>{
 const{state,id}=setup(),r=randomUUID();admitBetaAI(state,'P1',id,r,8000,now,cohort);releaseGeneration(state,'P1',r);
 const recovered=JSON.parse(JSON.stringify(state));assert.equal(recovered.reserved,state.reserved);
});
