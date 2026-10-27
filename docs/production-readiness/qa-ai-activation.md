# Preview-only single in-app AI QA

Owner authorization2026-10-27: activate AI incrementally, QA first; acceptance of possible billing estimate overshoot carries into this supervised QA step. No verified invoice cap is asserted.

The default path still requires XLABS_BETA_COST_BOUND_VERIFIED=1. A separate operator configuration, XLABS_BETA_QA_AI=one-call-P5 AND VERCEL_ENV=preview, permits exactly one P5 provider admission with the cost-bound flag left0. XLABS_DISABLE_AI=1 always blocks it. All other participants remain denied. No production permission or public launch.

Single admission is counted from persisted P5 trace records in the same Redis CAS as reserveGeneration. Failure, abort, finish, lease expiry, restart or a new assessment never restore it. Existing campaign stop/revocation, ownership, three-start daily quota,20kinput/4koutput assessment allowances,1200output/call,$0.01assessment/$1shared reservation,onlyOpenAI nano,SDK retries0 and45stimeout remain. These reservation amounts are operational controls, not an invoice guarantee. Do not remove trace records, reset ledger or switch campaign to reuse QA.

QA P5 is synthetic and distinct from Syed P1. Prior P6 synthetic QA exhausted three starts onOct27UTC; no quota is reset to admit this test. No learner text is logged. Record stream outcome, requestID,token metadata, Gateway cost/route and report evidence; compare separately from Playground request gen_01M5Z5JK670YCSVBPDNPZW6KP6. If one attempt fails or truncates, stop and report; no automatic second paid attempt.

Local acceptance tests: tests/beta-ai-admission.test.mjs (default/production/development/identity/kill denial, permanent one-call count after state serialization and new assessment, retained token/window boundaries). Existing CAS/budget/report regression suite reused. Hosted acceptance pending: protected Preview exact SHA, P5 login and fallback-triggering synthetic input, persisted admitted/finished/usage report, second request denied before provider. Full deployed journeys, provider quality across domains and Syed access remain separate gates.

Vercel configuration task: QA flag saved as Secret Preview only. Editing existing XLABS_DISABLE_AI Config prompted Verify to reveal this value / Send Code to Email. Existing disable1 unchanged; account owner must complete this native verification before editing can continue. No app paid call executed yet. Do not weaken account protection or overwrite another scope to avoid verification.
