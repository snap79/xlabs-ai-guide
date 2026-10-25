import test from 'node:test';
import assert from 'node:assert/strict';
import { stagingPreflight } from '../scripts/staging-preflight.mjs';
import { createOperationsSummary } from '../scripts/summarize-operations.mjs';
import { createRequestBudget } from '../lib/request-budget.ts';

test('offline staging fails closed for credentials, custom gateway, AI enabled and wrong Node', () => {
  const safe = { XLABS_DISABLE_AI: '1' };
  assert.equal(stagingPreflight(safe, '24.22.1').pass, true);
  for (const env of [{}, {...safe, AI_GATEWAY_API_KEY:'secret'}, {...safe, VERCEL_OIDC_TOKEN:'secret'}, {...safe, AI_GATEWAY_BASE_URL:'http://localhost'}]) {
    assert.equal(stagingPreflight(env, '24.22.1').pass, false);
    assert.ok(!JSON.stringify(stagingPreflight(env, '24.22.1')).includes('secret'));
  }
  assert.equal(stagingPreflight(safe, '20.11.1').pass, false);
});
test('operation summaries discard private fields, malformed records and untrusted numeric usage', () => {
  const summary = createOperationsSummary();
  for (const event of ['ai_error','request_failed','rate_limited','ai_rate_limited','ai_aborted','request_aborted','request_rejected','deterministic']) {
    summary.add(JSON.stringify({event, prompt:'PRIVATE_SENTINEL', headers:'PRIVATE_SENTINEL'}));
  }
  summary.add(JSON.stringify({event:'ai_finished',inputTokens:50,outputTokens:15}));
  summary.add(JSON.stringify({event:'ai_finished',inputTokens:-1,outputTokens:'PRIVATE_SENTINEL'}));
  summary.add('{PRIVATE_SENTINEL'); summary.add('null'); summary.add('{"event":"PRIVATE_SENTINEL"}');
  const result = summary.result();
  assert.equal(result.ignored,3); assert.equal(result.inputTokens,50); assert.equal(result.outputTokens,15);
  assert.equal(result.counts.ai_finished,2);
  assert.deepEqual(result.alertCandidates,{providerFailure:true,quotaPressure:true});
  assert.ok(!JSON.stringify(result).includes('PRIVATE_SENTINEL'));
});
test('independent instances and cold starts demonstrate that process quotas are not durable', () => {
  const first = createRequestBudget(1), second = createRequestBudget(1);
  assert.equal(first('same-client',0).allowed,true);
  assert.equal(first('same-client',1).allowed,false);
  assert.equal(second('same-client',1).allowed,true);
  assert.equal(createRequestBudget(1)('same-client',2).allowed,true);
});
