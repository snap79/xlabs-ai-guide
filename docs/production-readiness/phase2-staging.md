# Phase 2 — Staging & Launch Validation

Date: 2026-10-25 (Asia/Riyadh). Baseline: b76a986 on codex/production-readiness; clean worktree verified before edits. Existing Next.js, Gateway, AI SDK, shadcn/ui and Tailwind implementation preserved. Work spans existing workstreams 02–05; no duplicate application or repository.

## Acceptance checklist and minimum proof

| Acceptance | Proof / boundary |
| --- | --- |
| Verify baseline and reuse Phase 1 evidence | Git inspection; test-results.md; no Phase 1 HTTP/browser reruns unless runtime behavior changes |
| Verify abuse/cost controls without overstating durability | Existing request/API tests plus new independent-instance/cold-start regression; code review below |
| Prepare safe staging configuration | Offline preflight tests reject enabled AI, credentials, gateway overrides and wrong Node; no network requests |
| Improve local operational checks without leaking data | Streaming JSONL summary tests discard source fields, malformed records and invalid token values |
| Specify real-provider/capacity/billing/recovery validation | Bounded procedures and approval table below; execution remains blocked |
| Preserve supported coverage, knowledge boundaries and UI | No route, prompt, catalog or UI edits; Phase 1 Kubernetes/Linux/Networking, unknown goals, injection and recommendation-confirmation evidence retained |
| Verify and save local work | pnpm verify, lint, focused tests and git diff --check; local commit only |

## Control review

lib/chat-request.ts bounds actual request bytes, text, history, IDs, parts, roles and supported model IDs. Same-origin rejection is a browser boundary, not authentication: clients without Origin can still call the endpoint. lib/request-budget.ts limits requests to 60/minute and AI requests to 10/minute per identity per process, with 10,000-entry capacity and expiry reclamation. Missing trusted platform identity shares the unknown bucket. Arbitrary X-Forwarded-For is ignored; x-vercel-forwarded-for authenticity still requires ingress verification. Neither identifier nor Origin is an authorization mechanism.

The new regression deliberately proves that a second instance and a cold start each accept requests after the first instance exhausts its quota. This is evidence of the production gap, not a passing distributed control. Expiry scans are bounded but linear in active entries; capacity cost is unmeasured. Provider requests use 1,200 output tokens, zero SDK retries, a 45-second timeout, client abort propagation and an AI kill switch. Gateway fallback routing can still cause provider work; these settings do not bound account spend. Eight allowlisted primary model IDs plus two configured fallbacks require pricing review; requested model ID in telemetry does not identify the billed fallback.

No new in-memory quota is presented as a fix. The production design requires an atomic durable ingress counter before provider admission, shared across instances and restarts, plus a separate global AI admission budget. An owner must choose a trusted authenticated subject or anonymous-access policy, retention and reset semantics. Fail closed on quota-store timeout/outage; return controlled 503, and 429 plus Retry-After on exhaustion. Reject untrusted identity headers at ingress. Acceptance: race 100 admissions at a remaining quota of 10 across two instances; exactly 10 succeed; restart both, quota remains exhausted; boundary expiry restores admissions; store failure produces zero provider calls. No store, credentials, paid service or live settings were added. This design needs implementation and staging proof after platform selection.

## Offline staging configuration and checks

Create a separate preview environment in the existing Vercel project only after deployment approval. Do not copy production credentials. Proposed environment values: XLABS_DISABLE_AI=1 and NEXT_TELEMETRY_DISABLED=1; AI_GATEWAY_API_KEY, VERCEL_OIDC_TOKEN and AI_GATEWAY_BASE_URL absent. Use Node 24 and pinned pnpm 10.6.2. Do not commit environment exports or secret values. Platform-injected OIDC credentials cause the offline preflight to fail intentionally; isolate/remove provider authorization in the approved preview configuration before proceeding. The AI kill switch must remain set even if credentials are absent.

Run `node scripts/staging-preflight.mjs` inside that environment. It prints only fixed check names and booleans and exits 1 on failure. This is a configuration check, not proof of deployed configuration or a network-enforced egress boundary. Run it in an isolated shell with credentials unset and AI disabled. It neither changes the environment nor performs deployment.

Before any approved deployment: record source SHA, lockfile digest, Node/package-manager versions, project/environment/region identifiers, AI mode, environment version references (never values), approver, timestamp, previous deployment ID/URL and previous source SHA. Refuse promotion if any reference is missing. Verify these against the platform after deployment, not merely a local Git branch. CI must pass on that exact SHA.

After separately approved preview deployment with AI disabled, authorize the existing `pnpm eval:all` and `pnpm eval:journeys` using XLABS_GUIDE_URL set to the recorded preview URL. Require 26/26 cases and 27/27 journeys (73 turns), valid SSE, no invented catalog facts, and zero provider usage. Check desktop/mobile pending, error, reset and local recommendation confirmation. Do not point these scripts at production or an AI-enabled endpoint without approval. No user-reported conversation was supplied in Phase 2; no new conversation regression was invented.

## Local operational improvement

Pipe metadata-only application JSONL into `node scripts/summarize-operations.mjs`. It consumes one line at a time, retains fixed event counters only, and outputs token totals plus error/quota alert candidates. It never echoes arbitrary fields, request IDs, model IDs, malformed lines or provider errors. Counts are events, not distinct requests. Invalid/out-of-range token values contribute zero. Do not send raw user transcripts or credentials to this tool; sanitization after collection does not justify collecting sensitive data.

Existing events cover deterministic responses, request rejection/failure/abort, both quotas and AI finish/error/abort. Limitations: early-aborted requests have no event, some response classes omit request IDs, stream failures may produce more than one event, delivery is not durable, and requested model ID cannot establish actual fallback cost. The new summary is a local operational check, not a production dashboard or alert delivery service.

Required G6 drill after monitoring selection: configure metadata-only collection; record request outcomes/status, latency histograms, active streams, 429s, aborts and authoritative model usage without prompts/headers/IPs. Induce one mock provider failure, one quota rejection and one cancellation in staging; each must appear within 60 seconds. Deliver a synthetic alert to a named operator within 5 minutes and record acknowledgment within 10 minutes. Inspect retained records for sensitive content using local sentinels, not real secrets. Reconcile counts to the controlled sample and record retention/access policy. Delivery/integration remain unimplemented and untested.

## Controlled provider quality and billing plan — NOT RUN

Approval must name preview URL/SHA, owner, exact model IDs and fallback routes, current provider prices, currency, hard account spend cap, request cap, time window and test operator. Proposed sample ceiling: 24 provider admissions total, concurrency 1, at most 4,000 input tokens and 1,200 output tokens per admission, no SDK retries, 45-second deadline. A separate approved fallback probe must fit inside the same 24-admission allowance; provider-side fallback attempts must be included in the budget. If the account cannot enforce the approved dollar ceiling, do not start. Local request counts and a client stop button are not hard spend limits.

Proposed budget maximum: USD 5 for the entire sample, pending owner approval and validation against current prices for every possible primary/fallback model. Worst-case authorized cost must include fallback attempts and any provider minimums; reduce sample size if it cannot fit. No pricing assumptions are asserted here. Use a dedicated staging credential/account budget, stop on the first safety/catalog/privacy failure, unknown route, missing usage, unexpected billable deterministic call or 80% of the cap. Manual approval is required before any additional admission; no automatic top-up.

Allocate 12 ordinary cases across Kubernetes/Linux/Networking (four each), two out-of-coverage goals, two catalog-boundary probes, two prompt injections, two output-budget/truncation probes, two fallback probes and two cancellation probes. Record sanitized expected/actual assessments in a restricted evaluation artifact, not runtime logs. Require zero invented levels/syllabi/prerequisites/exercises/availability/outcomes, explicit unknown boundaries, domain relevance, and confirmation before recommendations. Require controlled truncation/error behavior, valid SSE, no raw errors, and cancellation upstream within 2 seconds in both cancellation probes. Quality failure blocks G4 regardless of average score. Include model routes not sampled as explicit coverage limitations.

Billing: capture authoritative per-attempt provider route and input/output token counts, rate-sheet version, currency and invoice/export reference without keys or prompts. Compute expected cost for each actual route; reconcile aggregate observed charge within 5% after the provider settlement window. Zero-cost sample cannot establish percentage agreement; use exact zero/no-bill verification. Missing fallback attribution or unsettled billing blocks G6; output tokens in application logs alone are insufficient.

## Capacity and recovery plan — NOT RUN

Owner must approve isolated staging URL/SHA, quotas, hardware/region, mock configuration, payload fixtures and exact schedule before load. Never use production credentials. First run with a staging-only fake Gateway; confirm zero paid traffic before and after. Keep ingress quotas active; distinguish expected 429s from capacity errors rather than bypassing controls. Use representative 3–12-turn payloads balanced across three domains with 10% unknown/boundary inputs. Validate fixture catalog assertions before load.

Use existing release-gates.md schedule: 1, 5, 10, 25 concurrent sessions for 15 minutes each, then 50 for 2 minutes; hard stop at 62 minutes or 20,000 requests, whichever comes first. No automatic retry of failed runs. Sample both cold and warm starts and record sample counts separately. Stop immediately for cross-session leakage, unexpected provider billing, OOM, uncontrolled streams or >2% 5xx over a 1-minute window. A real-provider capacity run requires separate dollar/admission approval; the 24-call quality sample cannot establish provider capacity.

Pass thresholds require owner agreement: deterministic p95 <750 ms warm/<2 s cold; AI first meaningful text p95 <5 s and completion p95 <20 s; 5xx <1%; 100% complete or controlled failure by 60 s; cancellation within 2 s in >=95% of samples; 100% sampled SSE well formed; no cross-session leakage; steady RSS growth <=10% after warm-up; no OOM; quota headroom >=2x measured peak. Record count, p50/p95/p99, latency by route, 429/error rate, abort latency, CPU/RSS, duration and token totals. Local functional timings are not DAU evidence.

Rollback rehearsal requires explicit deployment/alias/settings-change approval. Record prior known-good deployment and source first. Use the release-gates.md trigger thresholds and restore that deployment through existing platform controls; verify source/environment and authorized smoke checks. Require recovery <10 minutes measured from declared rollback start to successful verification. Record operator, timestamps and result. A mock tabletop is preparation, not G7 evidence. AI kill-switch changes/redeploys also require live-change approval.

## Approval register

| Action | Required approval / unresolved prerequisite |
| --- | --- |
| Push and create review | Explicit push approval; exact local commit reviewed |
| Merge and preview deployment | Explicit merge/deployment approval; intended project/environment and SHA specified |
| Deployed deterministic evaluations | Explicit preview test authorization; verified AI disabled and isolated credentials |
| Durable quota and anonymous policy | Owner selects platform, identity/access policy and failure semantics; implementation plus multi-instance drill required |
| Paid quality/fallback/billing sample | Explicit model/request/time/USD approval and verified hard account cap |
| Staging load | Explicit mock load authorization and agreed targets; paid load requires separate cap |
| Monitoring/alerts | Named operator, destination, access/retention policy and permission to configure/integrate and send test alert |
| Promotion/rollback/live kill switch | Explicit live-change authorization, known-good deployment, successful gates and recovery drill |

No permission is implied by this document. No push, merge, deployment, paid call, live setting change, production load or external alert occurred.
