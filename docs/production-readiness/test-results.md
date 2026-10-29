# Production-readiness test results

## Invited pilot planning update — 2026-10-25

Product direction: invitation-only limited pilot. This update changes documentation only; application behavior, auth, API routes, quotas, dependencies and catalog are unchanged. Acceptance and unresolved access/quota/spend decisions are mapped in [invited-pilot.md](invited-pilot.md). No live URL was tested or approved. Existing Phase 1/2 browser and HTTP results are retained rather than rerun.

| Check | Exact result | Evidence |
| --- | --- | --- |
| pnpm verify | Exit 0; 206 tests pass, 0 failed/skipped/cancelled; type-check and production build pass | evidence/invited-pilot-verify.log |
| git diff --check | Exit 0 | Local review |

No e2e rerun was needed because no application boundary or UI changed. No live provider calls, deployed evaluations, external load, deployment, push, merge or live settings changes occurred. Node v24.22.1 and packageManager-pinned pnpm 10.6.2 were used.

## Phase 2 — 2026-10-25

Verified baseline: b76a98654ce7080ce43bc8d272e54761c24e80a5, clean codex/production-readiness checkout. Used existing Node v24.22.1 and pnpm 10.6.2 wrappers; default shell Node 20/pnpm 11 were not used for validation. No dependency install/update, provider call, network test, push, deployment or live setting change occurred.

| Check | Exact result | Evidence |
| --- | --- | --- |
| pnpm verify | Exit 0 on retry; 206/206 tests pass, 0 failed/skipped/cancelled; type-check and production build pass | evidence/phase2-verify-retry.log |
| pnpm lint | Exit 0 | evidence/phase2-lint.log |
| node --test tests/phase2-operations.test.mjs | Exit 0; 3/3 pass, 0 failed/skipped/cancelled (included in 206 total, not additive) | evidence/phase2-focused.log |
| git diff --check | Exit 0 | Local review |

Initial required verify ran 206 passing tests and passed type-check, but build failed with EPERM creating .next/types/app/api. Retried the same local check outside the sandbox through the escalation mechanism; it exited 0 without source/cache deletion. Both logs retained (initial: evidence/phase2-verify.log).

Evidence logs include observed exit markers; trailing whitespace in Next build progress lines was normalized for Git whitespace checks.

No route, conversation, catalog, dependency or UI changed. Per the Phase 2 instruction, prior 26 API/browser checks, 26 HTTP cases and 27 journeys/73 turns were retained rather than repeated. New tests verify offline preflight fail-closed behavior, summary privacy/usage handling and the multi-instance/cold-start quota limitation. Existing catalog/injection/domain/recommendation/mobile/desktop evidence remains Phase 1 evidence, not a new deployed check. Required deployed-URL evaluations remain BLOCKED: no deployment or live API testing was authorized. No user-reported conversation was supplied in this phase.

Acceptance-to-evidence mapping and exact unexecuted provider, capacity, billing, alert and rollback plans: [phase2-staging.md](phase2-staging.md). Current release-gate dispositions: [report.md](report.md). No newly approved live URL; the existing production URL below was not accessed in Phase 2.

Verified on 2026-10-25 (Asia/Riyadh), resuming checkpoint commit 273227af2fddc3c444044002946a16023f682c01 on codex/production-readiness. The checkpoint remains in history.

## Environment and safety

Windows x64; Node v24.22.1; pnpm 10.6.2; Next 15.5.28; Playwright 1.56.1. Browser checks used installed Chrome with desktop and iPhone 13 viewport/touch emulation; this is not a real Safari/iOS run. CI=true and NEXT_TELEMETRY_DISABLED=1 were set for final noninteractive checks.

The existing checkout and application were reused. No paid AI generation, production load test, push, merge, deployment or Vercel setting change occurred. One ordinary read-only GET of the existing production homepage returned HTTP 200 with XLabs title and popular-goals content. It does not verify the deployed commit, API behavior or production capacity.

## Final local results

| Exact command / setup | Result | Evidence |
| --- | --- | --- |
| pnpm install --frozen-lockfile --offline --store-dir ../pnpm10-store --node-linker=hoisted --package-import-method=copy --ignore-scripts | Exit 0; lock matched manifest; interrupted development refresh completed from cache | Resumed install observation and current manifest/lock |
| pnpm verify | Exit 0 reported by command; 203 tests pass, 0 failed/skipped; type-check passes; clean production build succeeds | evidence/resumed-verify.log, marker XLABS_VERIFY_EXIT=0 |
| pnpm lint | Exit 0 | evidence/resumed-lint.log |
| XLABS_TEST_CHROME=1 pnpm test:e2e | Exit 0; 26 passed, 0 failed/skipped; 34.6 seconds | evidence/resumed-e2e.log |
| pnpm eval:local | Exit 0 reported by command; starts local server and invokes both existing evaluation scripts below | evidence/resumed-eval-local.log |
| pnpm eval:all (invoked by eval:local with XLABS_GUIDE_URL=http://127.0.0.1:3000) | Exit 0; 26/26 cases pass | evidence/resumed-eval-local.log |
| pnpm eval:journeys (same local harness) | Exit 0; 27/27 journeys pass across 73 user turns using actual preceding replies | evidence/resumed-eval-local.log |
| pnpm audit --prod --json | Exit 0; 0 vulnerabilities; 123 dependency entries in registry metadata | evidence/resumed-audit-prod.json |
| pnpm audit --json | Exit 0; 0 vulnerabilities across full tree; 453 entries in registry metadata | evidence/resumed-audit-all.json |
| git diff --check | Exit 0; no whitespace errors | Final local review |
| Parse .github/workflows/quality.yml with installed js-yaml | Exit 0; eval:local gate present | Local configuration review; not an actual GitHub Actions run |

The two HTTP evaluation commands exercised 99 successful deterministic responses (26 single cases + 73 journey turns). Server logs recorded one 429 and successful backoff/retry. The mock provider recorded exactly 0 calls. This verifies the backoff helper and absence of provider generation on these fixtures, not the fraction of future real traffic that may need AI.

Build output: static homepage, dynamic /api/chat and /api/models; homepage First Load JS 178 kB. Bundle size and functional response timings do not establish production capacity.

## What the suites demonstrate

- All three supported domains, competency mapping, partial discovery, explicit switches and retained facts.
- Scenario scoring, explicit safety evidence, irrelevant/cross-domain answers, skip, affirmation and knowledge/prompt boundaries.
- Text-only bounded request schema, actual byte and aggregate limits, IDs, roles and malformed input.
- Request and AI-specific quotas, Retry-After, deterministic SSE event order and no unnecessary provider call.
- Real installed AI SDK streaming through a loopback mock, output cap/fallback options, sanitized provider failure, zero SDK retries, model-catalog outage and client abort propagation.
- Five-screen desktop/mobile journeys, local confirmation without another request, transcript contents, restart/reset, clipboard success/failure announcements and restart during streaming.

## Failures encountered and resolved

1. A resumed pnpm verify run failed with EPERM creating .next/static/chunks/app/_not-found. Generated cache deletion was rejected by the sandbox. The old generated directory was preserved as ../build-cache-before-resume, then a new .next was built successfully. No source or Windows security setting was changed. Failed log: evidence/resumed-verify-cache-error.log.
2. Starting a server in one sandbox execution and HTTP clients in another produced 26 fetch failures. The same commands pass when scripts/run-local-evals.mjs starts server and clients in a single process tree. Failed log: evidence/resumed-eval-separate-sandbox-error.log. No application rewrite was needed.
3. Earlier successful compilation/audit outputs had unconfirmed terminal cleanup and were interrupted; final commands were run noninteractively with explicit exit markers. The browser runner now exits 0 with its production-build shutdown harness.
4. The shutdown checkpoint preserves earlier test-authoring failures, the corrected origin regression, initial browser-copy expectation mismatch and interrupted dependency work. They are historical evidence, not current failures.
5. The web-reading tool could not open the production URL; a direct ordinary read-only GET succeeded. No production API calls were made.

## Not run / release gates

- Deployed-URL eval:all/eval:journeys against a newly approved deployment: not run; local changes have not been deployed.
- Paid real-model output quality, Gateway actual fallback routing/billing, truncation and real-provider cancellation: not run; approval required.
- Staging/production load, measured 200–300 DAU capacity and runtime resource soak: not run; approval required.
- Actual Vercel environment/plan/runtime/region, deployed SHA, provider quota and hard spend settings: not verified.
- Durable multi-instance rate limiting, bot control and anonymous-access policy: unresolved product/platform gates.
- Monitoring dashboard, alert drill, cost reconciliation and timed rollback: not performed.
- GitHub Actions execution and branch enforcement: workflow prepared and parsed, not pushed or run remotely.
- Manual accessibility, assistive technology and real Safari/WebKit testing: pending.
- Codex project UI creation: still absent on resumed project listing; single manual flow is documented in project-organization.md.

Readiness decision: local functional/security checks are green. Public launch remains NO-GO until release-gates.md is satisfied.

## Seven-day budget/access implementation — 2026-10-27 (local, unpublished)

Base1cc826c plus uncommitted patch; Node24.22.1/pnpm10.6.2. Final `pnpm verify`:219 tests pass,0 failed/skipped/cancelled; type/build pass,exit0. `pnpm lint`:exit0. `XLABS_TEST_CHROME=1 pnpm test:e2e`:31 passed in26.2s,exit0. Full `pnpm audit --json`:0 vulnerabilities,455 entries,exit0.13 new unit/contract cases and3 new API/browser cases are included, not additive. Evidence: evidence/beta-budget-verify-2026-10-27.log, beta-budget-lint-2026-10-27.log, beta-budget-e2e-2026-10-27.log, beta-budget-audit-2026-10-27.json.

The logs retain corrected initial TypeScript test-header error, sandbox build EPERM, and new test's ambiguous alert locator (Next route announcer), followed by successful reruns. Final server-only tokenizer js-tiktoken1.0.21 is MIT, pinned; no other existing locked versions changed. No prompt/catalog/scoring changes. Local durable-store contract tests use SQLite, not a production Vercel store; Redis transport uses HTTP mocks. Real Redis/valid-session/live billing/token/capacity/deployed journey gates remain untested. Input counting includes local o200k encoding plus4096 allowance and is not authoritative invoice proof; paid gate remains closed. See beta-budget.md for acceptance mapping, external blockers, setup and prepared unsent Syed WhatsApp draft. No paid model/store calls, new service, commit, push, deployment or live settings change for this patch.

## Self-paced participant reporting — 2026-10-27 (unpublished)

Final `pnpm verify`:227 passed,0 failed/skipped/cancelled; type-check/build pass,exit0. `pnpm lint`:exit0. `XLABS_TEST_CHROME=1 pnpm test:e2e`:32 passed in29.1s,exit0. Node24.22.1/pnpm10.6.2, parentAIoff and loopback fake Gateway.8 new report/privacy/attribution tests included in227;1 new protected feedback API test included in32. Evidence: evidence/async-report-verify-2026-10-27.log, async-report-lint-2026-10-27.log, async-report-e2e-2026-10-27.log. No lock/dependency change since prior audit0.

Acceptance mapping and explicit limits: async-pilot-reporting.md. Reports separate fixed replies, provider admissions/observed outcomes, known token usage/unknown gaps, estimates/reservations/unreconciled billedUSD, numeric timing and optional self-ratings. No appointment needed once activated; no raw content recorded. Real authenticated feedback UI/storage, Redis/Vercel integration, provider billing reconciliation and actual participant evaluation NOT TESTED because store/candidate not bound/deployed. No live/paid calls, push/commit/deploy or service created. Prior PDF/Preview not updated by this local patch.

## Local conversation repair — 2026-10-29

Candidate: local uncommitted changes over 7ded870, codex/production-readiness. 252/252 unit tests, type-check/build/lint pass; 56/56 API/browser checks pass; 26/26 HTTP eval cases and 30/30 actual-response journeys pass with zero mock-provider calls. Commands, candidate hashes, browser review evidence and limitations are in [conversation repair acceptance](conversation-repair-2026-10-29.md). This supersedes earlier local test totals only for this candidate. It does not establish hosted acceptance or permission to publish.

## Expanded direct-tab acceptance — 2026-10-29

Later local candidate: 255/255 unit tests/types/build/lint pass; 68/68 API/browser checks pass plus 2/2 strengthened scroll rechecks; 27/27 HTTP eval cases and 31/31 journeys over 105 learner turns pass, zero deterministic-eval provider calls. Direct Chrome testing found and repaired five defect groups, all retested; all twelve focus choices checked. See [full browser acceptance](full-browser-acceptance-2026-10-29.md) for exact evidence and unresolved external gates. This supersedes earlier local candidate totals, not hosted acceptance.
