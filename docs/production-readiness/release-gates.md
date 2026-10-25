# Release gates and rollback

Decision at audit time: **NO-GO for an unqualified public production launch.** Daily active users alone do not prove capacity or bounded spend.

Phase 2 status (2026-10-25): see [staging validation plan](phase2-staging.md) and [readiness report](report.md). Baseline b76a986 verified locally. G1 has local evidence only; deployed acceptance/CI remain BLOCKED. G2 PASS is inherited from the baseline audit, not a new registry query. G3, G4, G5, G6, G7 and G8 remain BLOCKED by the evidence/approval requirements below. Offline tooling and plans do not satisfy those gates.

Pilot direction update: the product owner selected a limited invitation-only pilot. See [invited-pilot.md](invited-pilot.md) for acceptance and unresolved product/platform decisions. This does not close G3 or authorize deployment, live settings, paid calls, load, push or promotion. AI stays disabled and the allowed spend is zero until an enforceable approved hard cap is verified.

Local verification update: G1 passes locally (203 tests, 26 API/browser checks, 26 evaluation cases and 27 journeys); G2 passes the current full and production registry audits with zero findings. Deployed acceptance, CI execution and the remaining gates are still pending. See test-results.md for exact evidence.

## Required gates

| Gate | Measurable acceptance | Evidence / owner |
| --- | --- | --- |
| G1 Functional | pnpm verify and lint exit 0; API/browser suite has 0 failed; all 27 existing HTTP journeys pass | Engineering; test-results.md |
| G2 Dependency security | No untriaged high/critical runtime advisories; lower severity has documented disposition | Security owner; locked JSON audit |
| G3 Abuse/cost | Durable quota survives 2+ instances and a cold start; excess calls return 429; owner-approved provider hard spend cap; anonymous-access policy signed | Product + platform; staging drill and settings evidence |
| G4 AI quality | Approved real-provider sample across three domains, unknown goals, catalog boundaries, injection attempts, truncation, fallback and cancellation; no invented catalog facts | Product + QA; bounded paid run only after approval |
| G5 Capacity | Staging exercise meets below targets with representative payloads, cold/warm starts and mock/provider split | Platform; timestamped report |
| G6 Observability | Request/error/abort/429/usage dashboard works; test alert reaches named owner; logs have no transcripts/keys; actual fallback model cost reconciles | Operations; alert drill |
| G7 Deployment/recovery | Intended commit and environment verified; prior known-good deployment recorded; rollback drill under 10 minutes | Release owner |
| G8 Approval | Explicit permission to push, then merge/promote; no spending/service upgrades without approval | Application owner |

CI files alone do not enforce G1 until pushed and successfully run. main is currently reported unprotected; the rulesets endpoint returned a plan restriction. Do not purchase an upgrade automatically. Use a documented manual owner review if plan limitations prevent enforcement.

## Capacity requirements for 200–300 DAU

Planning envelope, not measured traffic: at 300 users/day × 1.5 sessions/user × 6 server requests/session = 2,700 requests/day (0.031 requests/second averaged over 24 hours). A 20× concentration is about 0.63 requests/second. A 45-second generation at 1 request/second can hold about 45 in-flight requests; even modest daily traffic can produce meaningful concurrency.

After explicit staging-test authorization, run 1, 5, 10 and 25 concurrent sessions for 15 minutes each, plus a 50-session burst for 2 minutes. Use the production build, representative 3–12-turn payloads and all supported domains, first with a mock Gateway; then a small separately approved provider sample with a hard spend cap. Isolate load-test credentials and quotas. Do not disable production controls for a test.

Proposed acceptance targets requiring owner agreement:
- Deterministic route p95 <750 ms warm and <2 s cold.
- AI time to first meaningful text p95 <5 s; completion p95 <20 s for the approved answer budget.
- Server 5xx <1%, 100% of requests complete or produce controlled failure by 60 s.
- Client cancellation observed upstream within 2 s in at least 95% of samples.
- No cross-session state leakage; 100% of sampled SSE streams are well formed.
- Stable RSS after soak (no >10% sustained growth after warm-up), no OOM; configured quotas cover measured peak with at least 2× headroom.
- No unexpected billable traffic from deterministic journeys; provider usage reconciles to logs and invoice within 5% over the sample.

Report actual hardware/region/runtime, request count, payload distribution, p50/p95/p99, error/429 rate, abort latency, CPU/RSS and provider tokens. Local dev-browser timings are not capacity evidence.

## Promotion and rollback runbook

1. Review the local diff, dependency lock and evidence. Resolve all blocking gates.
2. Obtain explicit approval to push this existing branch. Open a review in the existing repository only after that approval.
3. Verify CI on the exact head SHA, obtain approval to merge and deploy, and use the existing Vercel project.
4. Before promotion, record previous known-good deployment ID/URL, source SHA, environment version references (no secret values), approver and timestamp.
5. Promote the tested deployment using existing platform controls. Run a small authorized smoke test; do not run a load test.
6. Observe 5xx, latency, cancellation, 429 and spend for 30 minutes and again after 24 hours.
7. Roll back immediately for any credential/data leak, invented catalog result in a release-blocking case, >2% 5xx for 5 minutes, p95 latency >2× the target for 10 minutes, uncontrolled spend, or broken reset/stream behavior.
8. With explicit production-change authorization, restore the previously recorded Vercel deployment/alias; verify the source version and rerun the authorized smoke. Record elapsed recovery time and incident owner.
9. If abuse is the cause, owner can disable the AI branch with XLABS_DISABLE_AI=1 through an approved environment change/redeploy. Existing deterministic assessment journeys remain available. Setting this variable is a production change and was not performed.

No database migration is introduced here. This rollback procedure is documented, not executed. A rollback to a security-vulnerable deployment is not a safe long-term remedy; isolate traffic while preparing a corrected release.
