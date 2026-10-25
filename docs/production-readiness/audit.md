# Security, cost and production-readiness audit

Date: 2026-10-25, Asia/Riyadh. Scope: existing snap79/vercel-ai-gateway-demo and local branch codex/production-readiness. Production URL: https://vercel-ai-gateway-demo-six-eta.vercel.app/. No push, merge, deployment, production setting change, production load or paid generation was performed.

Decision: **NO-GO for unrestricted launch until the open release gates are satisfied.** Local engineering progress is not proof of 200–300 DAU readiness.

## Verified findings and disposition

| Priority | Finding / code evidence | Local action / remaining risk |
| --- | --- | --- |
| P0 | Baseline production dependency audit: 82 findings (3 critical, 24 high, 44 moderate, 11 low), including Next 15.3.8 and Sharp advisories | Same-major Next 15.5.28 + matching ESLint config, Sharp 0.35.5 through Next, Zod 4.6.6, targeted compatible transitive overrides, unused streamdown and its Tailwind source removed. Resumed locked runtime and full development-tree audits both report 0; rerun before release |
| P1 | POST /api/chat originally destructured req.json without validating history shape, byte count, role, parts or lengths | Incremental byte limit, bounded text-only sanitized messages, model allowlist and controlled 4xx |
| P1 | Public paid endpoint had no authentication, quotas or spend controls | Per-process request 60/min and AI 10/min backstops implemented. Distributed quotas, bot control, identity/anonymous policy and provider spend caps remain open |
| P1 | streamText had no explicit output cap, timeout or request abort and default SDK retries | 1,200 output tokens, 45-second deadline, request cancellation, maxRetries=0. Real provider validation and Gateway-internal retry accounting remain open |
| P1 | main and the existing fix branch report protected=false; no source CI workflow | Local quality workflow prepared. Push/review/enforcement require approval; rulesets endpoint returned plan restriction |
| P1 | No dashboard, alerts, named operations owner, measured provider spend or capacity evidence | Metadata-only request/rejection/deterministic/AI-finish/error/abort events added; dashboard, alert drill and actual billing reconciliation still required |
| P2 | Raw provider error logging and uncontrolled /api/models failure path | Generic client errors and sanitized events; model catalog outage returns controlled 503 |
| P2 | Comparison alone incorrectly awarded two safety points | Reused exact fix already present on fix/scenario-safety-compare-signal; behavioral regression distinguishes Independent from Advanced |
| P2 | Profile selections during first response could be dropped; partial results could appear during streaming; clipboard failure had no visible/audible status | Controls disabled while pending, completed-response gating, original scenario retained during streaming, accessible clipboard feedback and reset timer cleanup |
| P2 | Client-supplied assistant history can fabricate assessed evidence | Documented trust boundary. No server-authoritative certification/identity claims; signed state would be a separately designed feature |
| P2 | Native TypeScript tests fail on system Node 20; original lint script used next lint | Node 24 requirement documented and CI configured; lint uses ESLint directly |
| P2 | Next build depends on fetching Google fonts | Build confirms compatibility in this environment; release environment egress remains a configuration check |

Audit findings reflect registry-reported vulnerable versions, not an exploit demonstration. The application has no next/image import, custom rewrite or authentication middleware in source, so some Next advisory preconditions are absent; framework upgrades still remove affected dependencies. No attempt was made to exploit production.

The interrupted development refresh was completed on resume: ESLint 9.39.5 and compatible transitive security overrides are installed. Both audit commands exited 0. ESLint 9 is deprecated upstream; a future ESLint major migration belongs in the maintenance backlog, not an untested launch rewrite.

## Abuse and authentication

The current journey is anonymous. Adding login would change the product and has not been done speculatively. Before public launch, the owner must approve anonymous usage with durable abuse/spend protection or define an identity policy.

The local limiter is intentionally a backstop, not a global guarantee. Each warm serverless process has its own counters; cold starts reset them, NAT users share a bucket and direct clients can spoof headers outside trusted ingress. Map capacity is bounded and expired entries are reclaimed. Vercel documents x-vercel-forwarded-for as its forwarded client-IP header: https://vercel.com/docs/headers/request-headers. Validate actual ingress overwrite behavior and multi-instance enforcement in staging. Origin checks prevent explicit foreign browser origins but are not authentication or a defense against direct API callers.

## AI cost model

No actual paid token usage or costs were measured. Mock test usage is synthetic and must not be reported as real provider usage. Typical supported assessment paths can complete deterministically; unknown goals and unmatched transitions can reach AI. Client-supplied modelId may choose any of eight allowed models.

Planning example ONLY: 300 DAU × 1 session/day × 4 responses/session = 1,200 responses/day. Let f be the measured fraction routed to AI. Assume 6,000 input and 400 output tokens per AI call, excluding caching, reasoning variations, failed attempts and hosting.

| Model | Illustrative input/output per 1M tokens | Cost/call | All 1,200 daily responses AI / 30 days |
| --- | --- | --- | --- |
| openai/gpt-5-nano | $0.05 / $0.40 | $0.00046 | $16.56 |
| google/gemini-3-flash | from $0.50 / $3 | $0.0042 | $151.20 |
| anthropic/claude-haiku-4.5 | from $1 / $5 | $0.008 | $288.00 |

For f=0.1 multiply those monthly figures by 0.1; for deterministic f=0, provider generation cost is zero but hosting still costs resources. These are scenarios, not forecasts or spending ceilings.

Sources accessed 2026-10-25: Vercel [model catalog](https://vercel.com/ai-gateway/models?sortField=freeTier), [Gemini 3 Flash](https://vercel.com/ai-gateway/models/gemini-3-flash), [Claude Haiku 4.5](https://vercel.com/ai-gateway/models/claude-haiku-4.5). Prices can vary by routed provider and change over time; reconcile the actual route/rate with invoices. No model was changed to a newer family.

Actual cost = sum((uncached input × input rate + cached input × cache rate + billed output/reasoning × output rate)/1,000,000) over every billable attempt, plus hosting, storage, monitoring, tax and any Gateway/provider charges. Measure the complete repeated system prompt and transcript each turn. The 48,000-character history limit is not an exact token limit. SDK retries=0 does not prove the Gateway cannot attempt another provider. Cancellations may still incur charges.

Before launch:
- Approve maximum daily/monthly spend, alert thresholds and hard-stop action.
- Verify provider limits and model availability in the existing account.
- Record actual routed model/provider and aggregate usage/cost without transcripts.
- Measure fallback fraction and token distributions over an approved sample.
- Verify concurrency and token-rate capacity at the proposed staging peak.
- Review every client-allowlisted model, not only the browser default.
- Verify hosting plan, function memory/duration, bandwidth, telemetry retention and fees; these were unavailable and no zero-cost promise is made.

## Monitoring requirements

Current event logs contain request ID, event, elapsed time, requested model and successful token totals where supplied. They do not persist sessions, capture distributed traces, create dashboards, identify the actual billed fallback provider reliably or alert an operator.

Required dashboard: request rate, deterministic/AI ratio, p50/p95/p99 and first-token time, 4xx/5xx/429, disconnect/timeout rate, token counts by actual provider/model, hourly spend and quota utilization. Required alerts: 5xx >2% for 5 minutes, latency >2× target for 10 minutes, spend at owner-approved 50/80/100% limits, unusual fallback/429 spikes. Test one alert to a named owner and document retention/access controls.

## Release blockers

Durable abuse/cost enforcement, approved access policy, actual Vercel configuration/deployed SHA verification, real-provider quality/fallback/cancellation checks, staging capacity test, alert drill, branch/release enforcement and timed rollback remain open. See release-gates.md. The Codex UI project also remains a manual organization action, independent of local engineering checks.
