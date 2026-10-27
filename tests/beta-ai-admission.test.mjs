import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {admitBetaAI} from '../lib/beta-ai-admission.ts';
import {createBetaLedger,beginAssessment,releaseGeneration} from '../lib/beta-policy.ts';
const now=1793090000000;
const qa={VERCEL_ENV:'preview',XLABS_BETA_QA_AI:'one-call-P5',XLABS_BETA_COST_BOUND_VERIFIED:'0'};
function setup(){const state=createBetaLedger('qa-test',now);const id=randomUUID();beginAssessment(state,'P5',id,now);return{state,id};}
test('QA is opt-in, Preview-only, P5-only and respects AI kill switch',()=>{
 for(const env of [{},{...qa,VERCEL_ENV:'production'},{...qa,VERCEL_ENV:'development'},{...qa,XLABS_DISABLE_AI:'1'},{...qa,XLABS_BETA_QA_AI:'P1'}]){const{state,id}=setup();assert.throws(()=>admitBetaAI(state,'P5',id,randomUUID(),100,now,env),{status:503});assert.equal(state.reserved,0);}
 const{state,id}=setup();assert.throws(()=>admitBetaAI(state,'P1',id,randomUUID(),100,now,qa),{status:503});
});
test('single QA admission survives finish, fresh assessment and serialization',()=>{
 const{state,id}=setup(),r=randomUUID();admitBetaAI(state,'P5',id,r,8000,now,qa);releaseGeneration(state,'P5',r);
 const recovered=JSON.parse(JSON.stringify(state)),next=randomUUID();beginAssessment(recovered,'P5',next,now+180000);
 assert.throws(()=>admitBetaAI(recovered,'P5',next,randomUUID(),100,now+180000,qa),{status:429});assert.equal(recovered.reserved,state.reserved);
});
test('QA retains input, cost, ownership and campaign stop boundaries',()=>{
 const{state,id}=setup();assert.throws(()=>admitBetaAI(state,'P5',id,randomUUID(),20001,now,qa),{status:429});
 state.enabled=false;assert.throws(()=>admitBetaAI(state,'P5',id,randomUUID(),100,now,qa),{status:403});assert.equal(state.reserved,0);
});

test('owner-approved reservation-risk mode permits only Syed P1 in Preview with all quotas retained',()=>{
 const env={VERCEL_ENV:'preview',XLABS_BETA_INVITED_AI:'syed-P1-reservation-v1',XLABS_BETA_COST_BOUND_VERIFIED:'0'};
 const state=createBetaLedger('syed-test',now),id=randomUUID();beginAssessment(state,'P1',id,now);
 assert.throws(()=>admitBetaAI(state,'P1',id,randomUUID(),100,now,{...env,VERCEL_ENV:'production'}),{status:503});
 assert.throws(()=>admitBetaAI(state,'P2',id,randomUUID(),100,now,env),{status:503});
 assert.throws(()=>admitBetaAI(state,'P1',id,randomUUID(),100,now,{...env,XLABS_DISABLE_AI:'1'}),{status:503});
 admitBetaAI(state,'P1',id,randomUUID(),8000,now,env);
 assert.ok(state.reserved>0);assert.throws(()=>admitBetaAI(state,'P1',id,randomUUID(),100,now,env),{status:429});
});
