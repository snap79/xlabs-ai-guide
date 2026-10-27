import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createBetaLedger, beginAssessment, reserveGeneration, checkLedger} from '../lib/beta-policy.ts';
import {recordDeterministic,recordRejection,finishRecordedCall,parseBetaFeedback,saveBetaFeedback,betaParticipantReport} from '../lib/beta-report.ts';
const time=1793059200000;
function setup(){const state=createBetaLedger('async-pilot',time),id=randomUUID();beginAssessment(state,'P1',id,time);return {state,id};}

test('asynchronous participant reports separate people and sessions without a scheduled time window',()=>{
  const {state,id}=setup(),other=randomUUID();beginAssessment(state,'P2',other,time+3600000);
  recordDeterministic(state,'P1',id,time+7200000,25);
  recordDeterministic(state,'P2',other,time+7200001,50);
  saveBetaFeedback(state,'P1',{assessmentId:id,step:5,confirmed:true,feedback:{ease:4,accuracy:5,usefulness:4,problem:'none'}},time+8000000);
  const p1=betaParticipantReport(state,'P1',time+9000000),p2=betaParticipantReport(state,'P2');
  assert.equal(p1.assessmentsStarted,1);assert.equal(p1.clientConfirmed,1);assert.equal(p1.deterministicResponses,1);
  assert.equal(p1.assessments[0].feedback.accuracy,5);assert.equal(p2.assessments[0].feedback,null);
  assert.equal(p2.clientConfirmed,0);assert.equal(p1.providerAdmissions,0);assert.equal(p1.billedUSD,null);
});
test('server reservations are recorded before inference and callbacks are idempotent',()=>{
  const {state,id}=setup(),request=randomUUID();reserveGeneration(state,'P1',id,request,100,time);
  assert.equal(betaParticipantReport(state,'P1').unresolvedAdmissions,1);
  finishRecordedCall(state,'P1',id,request,'finished',time+1000,{firstTextMs:100,inputTokens:90,outputTokens:10,providerResponseId:'resp_test',reportedModel:'gpt-5-nano-2025-08-07'});
  finishRecordedCall(state,'P1',id,request,'error',time+2000);
  const report=betaParticipantReport(state,'P1');
  assert.equal(report.finished,1);assert.equal(report.errors,0);assert.equal(report.reportedInputTokens,90);
  assert.equal(report.firstTextMs.p95,100);assert.equal(report.providerDurationMs.p50,1000);
  assert.equal(report.estimatedModelUSDFromReportedTokens,0.0000085);assert.ok(report.reservationUSD>report.estimatedModelUSDFromReportedTokens);
  assert.equal(report.billingStatus,'not_reconciled');assert.equal(report.billedUSD,null);
});
test('abort, interruption and absent usage remain unknown, never a fabricated zero bill',()=>{
  const {state,id}=setup(),request=randomUUID();reserveGeneration(state,'P1',id,request,100,time);
  assert.equal(betaParticipantReport(state,'P1').estimatedModelUSDFromReportedTokens,null);
  finishRecordedCall(state,'P1',id,request,'aborted',time+200);
  const report=betaParticipantReport(state,'P1');assert.equal(report.aborted,1);assert.equal(report.requestsMissingUsage,1);
  assert.equal(report.estimatedModelUSDFromReportedTokens,null);assert.equal(report.firstTextMs.p95,null);
  assert.ok(report.reservationUSD>0);
});
test('unexpected model or invalid token metadata cannot manufacture a cheap cost estimate',()=>{
  const {state,id}=setup(),request=randomUUID();reserveGeneration(state,'P1',id,request,100,time);
  finishRecordedCall(state,'P1',id,request,'finished',time+200,{inputTokens:NaN,outputTokens:-10,firstTextMs:-1,reportedModel:'other/expensive-model',providerResponseId:'raw secret with spaces'});
  const report=betaParticipantReport(state,'P1');assert.equal(report.requestsMissingUsage,1);
  assert.equal(report.requestsWithUnknownOrUnexpectedModel,1);assert.equal(report.estimatedModelUSDFromReportedTokens,null);
  assert.equal(report.providerRecords[0].providerResponseId,null);
});
test('feedback excludes text/prompts/extra fields, enforces ratings and participant ownership',()=>{
  const {state,id}=setup(),feedback={ease:4,accuracy:4,usefulness:5,problem:'none'};
  assert.throws(()=>saveBetaFeedback(state,'P2',{assessmentId:id,step:5,feedback},time),{status:403});
  for(const body of [{assessmentId:id,step:5,transcript:'PRIVATE_SENTINEL'},
    {assessmentId:id,step:5,feedback:{...feedback,comment:'PRIVATE_SENTINEL'}},
    {assessmentId:id,step:5,feedback:{...feedback,ease:0}}, {assessmentId:id,step:1,confirmed:true},
    {assessmentId:id,step:2,feedback}, {assessmentId:id,step:6},null])assert.throws(()=>parseBetaFeedback(body),{status:400});
  saveBetaFeedback(state,'P1',{assessmentId:id,step:5,feedback},time+1);
  saveBetaFeedback(state,'P1',{assessmentId:id,step:5,feedback:{...feedback,ease:5}},time+2);
  assert.equal(betaParticipantReport(state,'P1').assessments[0].feedback.ease,5);
});
test('reports never export arbitrary ledger fields and old telemetry gaps are explicit',()=>{
  const {state,id}=setup();state.assessments[id].trace.transcript='PRIVATE_SENTINEL';state.assessments[id].secret='PRIVATE_SENTINEL';
  recordRejection(state,'P1',id,time,429);recordRejection(state,'P1',id,time,503);
  const report=betaParticipantReport(state,'P1');assert.ok(!JSON.stringify(report).includes('PRIVATE_SENTINEL'));
  assert.equal(report.rejections['429'],1);assert.equal(report.rejections['503'],1);
  delete state.assessments[id].trace;
  assert.equal(betaParticipantReport(state,'P1').assessmentsWithoutTelemetry,1);
  assert.equal(betaParticipantReport(state,'P1').assessments[0].startedAt,null);
});
test('step reports cannot claim certification and late completion may be recorded after pilot closes',()=>{
  const {state,id}=setup(),request=randomUUID();reserveGeneration(state,'P1',id,request,100,time);
  saveBetaFeedback(state,'P1',{assessmentId:id,step:4},time+1);
  saveBetaFeedback(state,'P1',{assessmentId:id,step:2},time+2);
  assert.equal(betaParticipantReport(state,'P1').assessments[0].clientReportedHighestStep,4);
  state.enabled=false;finishRecordedCall(state,'P1',id,request,'error',time+500);
  assert.equal(betaParticipantReport(state,'P1').errors,1);
  assert.throws(()=>saveBetaFeedback(state,'P1',{assessmentId:id,step:5},time+1000),{status:403});
});
test('malformed durable telemetry is rejected, and diagnostic samples stay bounded',()=>{
  const {state,id}=setup();for(let i=0;i<100;i++)recordDeterministic(state,'P1',id,time,i);
  assert.equal(state.assessments[id].trace.deterministicMs.length,40);
  assert.equal(betaParticipantReport(state,'P1').deterministicResponses,100);
  state.assessments[id].trace.calls=[];assert.throws(()=>checkLedger(state,'async-pilot'),{status:503});
});
