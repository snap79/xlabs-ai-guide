# XLabs Engineering Status

Last verified: 2026-10-26 (Asia/Riyadh)
Owner: `Prepare XLabs for production`  
Status vocabulary: `Completed`, `In Progress`, `Blocked`, `Not Verified`

## Engineering baseline

| Item | Status | Evidence / limitation |
| --- | --- | --- |
| Existing application and repository preserved | Completed | Official origin is `https://github.com/snap79/vercel-ai-gateway-demo.git`; current branch and commit are recorded in `docs/coordination/PROJECT_STATUS.md`. |
| Request validation, controlled errors, bounded output/time, cancellation, and process-local request budgets | Completed | See `docs/architecture.md`, `docs/production-readiness/report.md`, and test evidence below. Per-process budgets do not satisfy distributed enforcement. |
| Application functional regression, type-check, and production build | Completed | Recorded `pnpm verify`: 206 tests passed, type-check and build passed. Evidence: `docs/production-readiness/evidence/invited-pilot-verify.log`. The coordination setup did not rerun it. |
| Local lint, API/browser, evaluation, and journey suites | Completed | Historical evidence: `docs/production-readiness/evidence/phase2-lint.log`, `docs/production-readiness/evidence/resumed-e2e.log`, and `docs/production-readiness/evidence/resumed-eval-local.log` (26 browser/API checks; 26/26 cases; 27/27 journeys over 73 turns). These were not rerun for this documentation-only setup. |
| Invitation/authentication boundary | Blocked | No checks exist on `/`, `/api/chat`, or `/api/models`; identity/invitation policy and implementation remain outstanding. |
| Durable multi-instance quotas | Blocked | Existing limiter is per-process; Phase 2 regression demonstrates another process/cold start can admit requests after one process exhausts its budget. |
| AI spend hard limit | Blocked | No enforceable owner-approved account cap or verified billing/fallback route evidence. Keep AI disabled for the pilot until addressed. |
| Engineering of approved pilot controls | Not Verified | No identity, quota store, limit values, or provider policy has been approved for implementation yet. |

## Required task practice

At the beginning of an engineering task, read root `AGENTS.md` and all files in `docs/coordination/`, then verify the checkout state and inspect the relevant source. Treat previous conversation statements as leads; confirm them against source, logs, tests, or Git metadata.

Update this file when implementation starts, a material design/status changes, or work finishes or becomes blocked. Record the exact files changed, behavior, test commands and totals, evidence paths, current commit/branch, and limits. Use `Completed` only when evidence supports the item. Mark plans or inherited reports `Not Verified` until checked. Do not modify `PROJECT_STATUS.md` or `RELEASE_STATUS.md` except to flag a coordination conflict for the Hub owner.

This conversation currently shares the same local worktree as the other two XLabs conversations. Edits appear in this checkout immediately. If moved to a separate checkout/worktree, record it here and do not assume its edits reach the shared checkout until explicitly transferred and integrated.

## Update log

| Date | Update | Evidence |
| --- | --- | --- |
| 2026-10-25 | Initialized from current repository documentation and recorded test evidence; application code was not changed. | Evidence paths listed above; repository coordination setup inspection. |

## Six-participant engineering plan — 2026-10-25

This update supersedes earlier single-user or unspecified-cohort planning. Hub reports owner approval for exactly six participants including Syed Nadeem. Only the cohort is approved: 48 hours remains proposed; the former USD 1 budget was not approved and is not carried forward. The new USD 2 cumulative AI allocation is also a proposal, not spending authorization.

Local evidence: branch `codex/production-readiness`, HEAD `220716f3f74644fa34718b1a3907d8ebf0e0e20c`. `PROJECT_STATUS.md` and `RELEASE_STATUS.md` already had shared local changes; `docs/production-readiness/qa-release-assessment.md` was untracked. This task preserves them and the engineering baseline above, and changes only this file.

### Acceptance checklist and disposition

| Acceptance / decision | Status | Evidence / limitation |
| --- | --- | --- |
| Record six-person scope separately from proposals | Completed | Hub request in this conversation and current `docs/coordination/PROJECT_STATUS.md`, Six-person pilot section. No access controls were implemented. |
| Preserve inherited platform evidence boundaries | Completed | Account observations below are attributed to the Hub; this conversation did not independently inspect Vercel. |
| Select individual access and trusted identity | Blocked | Pro protected fixed preview with six individually invited users is recommended by Hub, pending upgrade/access approval. Alternative: six separately revocable app credentials needs implementation and commercial-plan eligibility review. Platform login does not automatically provide trusted app participant identity. |
| Durable quotas, concurrency and expiry | Blocked | Proposed 40 paid generations/person/48h plus 12 separately reserved QA admissions = 252 total; 2 starts/min/person and one in-flight/person. Duration, limits, QA identity, store and expiry policy need approval. |
| Strict cumulative AI cap | Blocked | Proposed USD 2 total needs approval. Gateway soft cap alone is insufficient; require reviewed atomic reserve-before-call accounting across provably bounded model routes and billable attempts, or verified authoritative account hard cap. BYOK must not bypass coverage. |
| Model route policy | Blocked | Proposed `openai/gpt-5-nano` only with expensive fallbacks disabled. Exact policy and price evidence need approval. Existing application runtime remains unchanged. |
| New required local verification | Completed | Directly read `docs/production-readiness/evidence/local-verify-2026-10-26.log`: Node 24.22.1 / pnpm 10.6.2, `pnpm verify`, AI disabled, 206 passed, 0 failed/skipped/cancelled, type-check and production build pass, `XLABS_VERIFY_EXIT=0`, HEAD `220716f3f74644fa34718b1a3907d8ebf0e0e20c`. Validation used existing `../bin/pnpm.cmd`; prior pnpm 11 / ENOTCACHED blocker is historical and resolved. Engineering did not repeat tests. Local evidence only. |

### Hub-reported platform observations — Not Verified independently here

Source: current `docs/coordination/PROJECT_STATUS.md`, account inspection dated 2026-10-25. Hub reports Hobby plan on `snap79s-projects`, AI balance USD 14.79, auto-reload off, no Gateway team budget, no usage in the selected month and no infrastructure team budget. These observations are not a dedicated budget, hard cap, lifetime-usage result or proof AI is disabled.

Hub reports production SHA `3d6627ee9554d051b9658259a4a34adc932f42eb`, deployment `5fuqbpQ4Ke2jsayckecrS2MGaMe1`, distinct from local HEAD. Standard Protection excludes production, with no active shareable links, automation bypass secrets or exceptions listed. Protection must cover every relevant alias and direct API path; a protected preview alone cannot close an existing public paid route. Actual production API behavior was not checked here.

Hub cites official sharing/pricing documentation: Hobby permits one external collaborator, Pro multiple, with USD 20/month base including one deploying seat; six testers do not require six paid deploying seats. No upgrade, purchase or settings change is authorized. These time-sensitive findings must be rechecked by the release owner before action; app credentials also require commercial-plan eligibility review.

### Smallest future engineering tasks after owner decisions

1. Pin one candidate SHA and implement only the selected access mechanism. Cover `/`, `/api/chat` and `/api/models`; verify anonymous, seventh/uninvited, revoked and expired denial, spoofed headers and valid participants. If app credentials are selected, use secure stored representations and independently revocable sessions. Prove trusted participant identity separately from platform login.
2. Introduce one approved durable atomic admission layer: per-person and global quotas, concurrency leases, expiry and a central kill switch. Minimum proof: 100 admissions racing across two instances with ten remaining admit exactly ten; restart preserves exhaustion; reset boundaries and abandoned leases recover correctly; store outage admits zero provider calls and returns controlled 503, exhaustion returns 429 with Retry-After.
3. Implement reviewed strict spend enforcement after budget approval: reserve worst-case billable cost atomically before routing; cover every enabled attempt; reconcile authoritative usage, retain uncertain reservations after timeout/cancellation and fail closed on missing price/accounting data. Test parallel exhaustion, cancellation, retry/fallback/BYOK bypass and hard-boundary arithmetic with local mocks. Request counts alone are not monetary caps.
4. Apply the approved nano-only routing and fallback policy, bounded input/output, expiry and stop behavior. Preserve Kubernetes/Linux/Networking, out-of-coverage and prompt-injection boundaries, five steps, recommendation confirmation, restart, transcript and streaming. Minimal regression proof: existing suites plus affected access/quota/budget tests, `pnpm verify`, lint and API/desktop/mobile checks. Deployed evaluations remain separately authorized release checks.
5. Prepare minimal feedback specification for P1-P6: domain/task, completion, accuracy/usability ratings, issue description and optional redacted screenshot. No automatic transcript export or secrets. Tool, collection timing, access, retention and support owner remain proposals; no form or external contact created.

### Remaining approvals and limits

Owner decisions: six private participant identities; access option and any Pro upgrade; 48h dates/duration; durable store/retention; per-person/global/concurrency and QA allowances; approved cumulative AI allocation; exact model route and verified cap enforcement; feedback/support/stop ownership. Implementation of these controls is future work, not authorized by this planning record. Push, merge, deployment, public-site protection/live settings, paid provider tests, load, promotion and rollback retain separate explicit approvals.

Only documentation was saved in this task. No app edits, tests, commit, push, deployment, live setting changes or paid calls. Hub and Release records were not edited. Release remains Blocked; no pilot URL or production readiness was verified.

Update log: 2026-10-25 — six-person engineering planning and unapproved proposal boundaries recorded at local HEAD `220716f3f74644fa34718b1a3907d8ebf0e0e20c`; evidence is the current Hub coordination record and direct Git inspection. New verification is Not Verified due to the Hub-reported pinned-pnpm blocker.

## Verification evidence review — 2026-10-26

Status: Completed for local evidence review and closure of the historical package-manager blocker. Acceptance: read saved evidence directly, verify its SHA against current Git, update only the engineering record, preserve pilot gates and run no tests. Evidence: `docs/production-readiness/evidence/local-verify-2026-10-26.log`, independently read from disk, records Node v24.22.1, pnpm 10.6.2, `pnpm verify`, `XLABS_DISABLE_AI=1`, 206 tests passed, zero failed/skipped/cancelled, type-check and production build successful, and `XLABS_VERIFY_EXIT=0`. Its SHA matches directly observed current HEAD `220716f3f74644fa34718b1a3907d8ebf0e0e20c` on `codex/production-readiness`. This is a saved sanitized command summary, not an engineering rerun or deployed acceptance.

The 2026-10-25 pnpm 11 mismatch and offline ENOTCACHED note above is historical: Validation resolved execution using existing `../bin/pnpm.cmd` with pinned pnpm 10.6.2. No dependency installation was required according to the evidence. All six-participant access/quota/cost controls, owner decisions and separate release approvals remain unchanged; pilot release remains Blocked. No live URL was tested, no deployment performed and no paid call authorized by this review.

Only `ENGINEERING_STATUS.md` was edited here. Other pending coordination changes, the verification log and pre-existing QA assessment were preserved. No tests, application edits, commit, push or live actions were performed. Historical log entries retain their original date and are superseded by this evidence review.
## Linked Beta preparation — 2026-10-26

Status: In Progress. Source: Hub-owned `PROJECT_STATUS.md`, XLabs website integration / Beta preparation section and authorized local preparation request. Baseline inspected: `codex/production-readiness`, HEAD `220716f3f74644fa34718b1a3907d8ebf0e0e20c`, existing shared coordination changes and untracked evidence/QA files preserved. This is a local working-tree patch, not a new commit or release.

| Acceptance | Status | Change / minimum verification |
| --- | --- | --- |
| Existing name plus visible accessible Beta and short directional/not-certification notice | In Progress | `components/chat.tsx`: shared header retains XLabs AI Guide, adds text Beta and notice. Browser verification pending. |
| Fixed trusted Back to XLabs on all five screens, mobile and keyboard | In Progress | Shared non-scrolling header uses native HTTPS link `https://xlabs.sh/`, 44px minimum hit target and visible keyboard focus. No query/fragment/session/transcript/token parameters; `referrerPolicy=no-referrer` suppresses referrer. Tests pending. |
| Supported domains, knowledge boundaries, scoring and API preserved | Not Verified | Only shared header markup changed; no prompt/catalog/engine/API edit. Full existing regression suites required before acceptance. |
| Minimal UI regression | In Progress | `e2e/ui.spec.ts` checks Beta/notice/link viewport bounds, target and referrer policy across all five steps in existing Kubernetes/Linux/Networking journeys on desktop/mobile; adds keyboard activation with intercepted destination and sentinel input URL. External destination fulfilled locally, no website request required. |
| Main-site CTA handoff | Completed | Non-published snippet and dependencies below. No website source inspected or changed. |
| New verification | Not Verified | Hub to initiate existing Validation conversation after edits settle: Node24 and pinned pnpm via `../bin/pnpm.cmd`; `pnpm verify`, `pnpm lint`, `XLABS_TEST_CHROME=1 pnpm test:e2e` using existing local mock harness. Do not build concurrently. Prior 206-pass verification predates these edits and does not validate this patch. |

Changed files owned by this task: `components/chat.tsx`, `e2e/ui.spec.ts`, `docs/coordination/ENGINEERING_STATUS.md`. No other status record edited. Expected browser suite adds one test per desktop/mobile project (two executions); exact resulting totals must be recorded by Validation, not assumed. No learner-conversation logic changed and no user-reported conversation was supplied. Deployed acceptance remains untested and unauthorized; existing release gates still apply.

### Main-site owner handoff (not published)

Suggested placement: near the current Start with skill entry, subject to website-owner review. Use ordinary top-level navigation to the approved, access-protected fixed assessment candidate; do not embed an iframe. The example is deliberately a template: replace `APPROVED_ASSESSMENT_URL` only after candidate/access/release approval. Do not ship the literal placeholder or substitute the old public app URL as if it were approved Beta.

```html
<a href="APPROVED_ASSESSMENT_URL" referrerpolicy="no-referrer">
  Find your starting point <span>Beta</span>
</a>
```

Website owner should apply its existing visible focus and touch-target styling, keeping both label and Beta readable to assistive technology. No participant identity, session data, transcript, credential, model token or result in the URL. Removal rollback: remove this CTA from the main site through its approved release process; this removes entry promotion only and does not revoke assessment access or stop billable requests. Actual access revocation, kill switch and deployment rollback require separately approved controls.

Dependencies: website owner/source access and its deployment process; final CTA placement/style approval; approved assessment URL and exact SHA; six-person access policy, durable quotas and cost-stop implementation; authorized candidate verification and publication. No deep course links invented: dynamic main-site catalog/source and specific mappings remain unverified. No SSO, shared cookies, database, result persistence, new services, paid dependencies or duplicate repository added.

Test handoff: implementation edits are ready for Validation to inspect and run the above local suites; do not report this patch complete until required checks pass. No tests were run by Engineering in this edit task, to avoid concurrent build ownership. No commit, push, merge, deployment, DNS/Vercel settings, main-site edits, live tests or paid calls. The six-person closed pilot remains Blocked; Beta wording does not authorize a public launch.

## Shutdown resume and Beta verification — 2026-10-27

Status: In Progress. Owner resumed work after shutting down the computer. Read AGENTS and all three coordination records; branch remains `codex/production-readiness` at base HEAD `220716f3f74644fa34718b1a3907d8ebf0e0e20c` with uncommitted Beta UI/test changes. Existing source and evidence preserved. Acceptance: finish interrupted local mock E2E, fix relevant failures, retain successful verify/lint unless source changes justify repeating them; no concurrent build/test owner.

Saved `beta-verify-2026-10-26.log` ends `XLABS_VERIFY_EXIT=0` and `beta-lint-2026-10-26.log` ends `XLABS_LINT_EXIT=0`; 206 tests passed plus type-check/build. The first verify attempt selected nested pnpm11 because PATH priority was wrong; corrected by placing existing `../bin` before Node bin, then pinned pnpm10.6.2 succeeded. No explicit dependency install was performed; initial wrong-pnpm attempt tried its automatic dependency check/install and failed EPERM before tests. Prior E2E log lacks an exit/result marker and is interrupted evidence, not a failure count or pass.

Resumed command: `XLABS_TEST_CHROME=1 pnpm test:e2e` via `../bin/pnpm.cmd`, Node24.22.1, pnpm10.6.2, CI/telemetry disabled, parent AI disabled; existing test-server overrides provider authorization/base URL to loopback fake provider only. Evidence: `docs/production-readiness/evidence/beta-e2e-2026-10-27.log` (in progress). No paid or deployed tests. Global `git diff --check` reports trailing whitespace in Release-owned `RELEASE_STATUS.md:3`; left untouched under ownership rule. Engineering-owned source must pass its scoped whitespace check. No stage/commit/push/deploy performed.

## Beta local acceptance evidence — 2026-10-27

Status: Completed for local Beta UI regression and required application checks; release remains Blocked. Base HEAD is still `220716f3f74644fa34718b1a3907d8ebf0e0e20c` on `codex/production-readiness`; Beta is an uncommitted working-tree patch, not a deployed SHA. This section supersedes pending local-test entries above. Owner resumed work after computer shutdown; no source correction was needed.

| Acceptance | Status | Verification evidence |
| --- | --- | --- |
| Beta text and non-certification notice; name retained | Completed | `beta-e2e-2026-10-27.log`: existing three-domain, five-screen UI journeys on desktop and mobile assert visible Beta/notice; 28 total API/browser checks passed. |
| Always-visible fixed return destination and mobile/keyboard access | Completed | Same suite checks link viewport bounds and 44px target on each of five screens, exact HTTPS home URL and no-referrer policy; desktop/mobile keyboard activation succeeds with destination fulfilled locally, sentinel input URL is not forwarded. No live main-site request. |
| Existing domains, UI states and server boundaries retained | Completed | 206 tests, type-check/build passed in `beta-verify-2026-10-26.log`; lint exit0 in `beta-lint-2026-10-26.log`. New 28/28 API/browser result covers all three journeys, local confirmation, unsupported goal, cross-domain answer, retry/error, reset/cancel, transcript/clipboard, validation, limits and SDK mock streaming. `git diff --name-only -- app lib package.json pnpm-lock.yaml` empty: no prompt/catalog/scoring/API/dependency edits. |
| Interrupted E2E resolved | Completed | Sandbox retry stalled before cases, interrupted without claiming a failed-test count. Identical `XLABS_TEST_CHROME=1 pnpm test:e2e` approved outside sandbox completed: 28 passed in 43.2s, `XLABS_E2E_EXIT=0`. Existing local fake Gateway only, no install/paid provider/live test. Log retains attempt boundary. |
| Engineering patch whitespace | Completed | `git diff --check -- components/chat.tsx e2e/ui.spec.ts docs/coordination/ENGINEERING_STATUS.md` exit0. Global check is separately Blocked by Release-owned line3 whitespace; not changed under ownership rule. |
| Main-site handoff | Completed | Accessible placeholder CTA and removal rollback remain above. Actual website edit, source access and approved destination are not verified. |
| Published acceptance and six-person release | Blocked | No new preview URL or deployed acceptance verified here. Six-person identity, durable quotas, hard cost control and remaining owner decisions/gates still open. |

Exact commands: `../bin/pnpm.cmd verify` (2026-10-26, retry after PATH correction, exit0), `../bin/pnpm.cmd lint` (2026-10-26, exit0), `XLABS_TEST_CHROME=1 ../bin/pnpm.cmd test:e2e` (2026-10-27 outside sandbox, exit0). PATH places existing `../bin` first, then Node24 runtime; package manager 10.6.2. CI=true and NEXT_TELEMETRY_DISABLED=1; parent XLABS_DISABLE_AI=1. E2E harness intentionally enables only loopback mock requests with overridden base/key and empty OIDC; this is not real-AI quality evidence. Desktop Chrome plus iPhone13 viewport/touch emulation are not real Safari/iOS testing. Retained HTTP evaluation evidence is historical; no new eval:journeys/deployed checks were run for this non-conversation header change.

Evidence files under `docs/production-readiness/evidence/`: beta-verify-2026-10-26.log, beta-lint-2026-10-26.log, beta-e2e-2026-10-27.log. Earlier beta-e2e-2026-10-26.log remains interrupted historical evidence. Source changes remain only `components/chat.tsx` and `e2e/ui.spec.ts`. Optional screenshots were not captured; passing assertions do not claim visual screenshot review. No stage/commit/push/merge/deploy/settings/main-site edit performed. Hub can proceed with its separately authorized protected, AI-disabled Preview workflow after global whitespace review and exact candidate publication; this is not approval to enable paid AI or launch publicly.

Tested working-tree source SHA256 (byte hashes):
components/chat.tsx: 9CDA53A621ECAB942D3BFA592A88570D8CA344A282752DD2C242747F51024518
e2e/ui.spec.ts: BEBE3692560DA1257136CE26CCB29A152A4C4651C335BEA0BB831A8C11CDA414

## Local owner preview — 2026-10-27

Status: In Progress for owner manual evaluation. Started `pnpm start --hostname 127.0.0.1 --port 3000` with Node24/pinned pnpm, `XLABS_DISABLE_AI=1`, telemetry disabled, using existing tested production build. Server session 80665 is intentionally left running for the user at `http://127.0.0.1:3000/`; loopback only, not reachable by external testers. Sandbox instance was stopped and replaced by an approved host-local instance because sandbox socket access was denied. No model/mock provider was started; deterministic journey available, unmatched AI fallback returns controlled unavailable response. No code change/build/test/commit/push/deploy performed. Stop this server before future E2E runs on port3000. Existing six-person release blockers unchanged.

## Syed preview preparation — 2026-10-27

Status: In Progress. User requested an externally usable link for Syed after local review; Hub authorization already records necessary branch publication and a tested protected Preview, no main merge/production promotion/paid AI. Direct authenticated Vercel UI confirmed `XLABS_DISABLE_AI=1` saved as Config for Preview ONLY, success notice requiring a new deployment. Production environment was not selected at save. Existing project is snap79s-projects/vercel-ai-gateway-demo, Hobby. No provider request or purchase.

Publish allowlist: tested components/chat.tsx, e2e/ui.spec.ts, owned ENGINEERING_STATUS.md and named local evidence logs only. Other owners' pending coordination changes and untracked qa-release-assessment.md preserved/excluded. Local checks remain 206 passing + type/build/lint and 28 API/browser checks passing. External URL, deployed version, protection and Syed access still Not Verified; do not share as ready until verified.

## Protected Preview created for owner/Syed review — 2026-10-27

Status: Completed for candidate publication and basic access smoke; Syed access and full deployed acceptance remain Not Verified. User explicitly requested a link for Syed after local testing; existing Hub authorization covered necessary candidate commit/branch publication and protected AI-disabled Preview, not main merge or production promotion.

Committed/pushed candidate `1cc826c6da468d0578f261ca68af2edac07f40eb` on existing `codex/production-readiness`; `git ls-remote` confirmed exact matching remote SHA. Eight allowlisted files only: UI, E2E, engineering status and five named verification logs. Other owner status changes and untracked qa-release-assessment.md excluded/preserved. Saved log trailing whitespace normalized without changing test results. No source changes after passing 206 tests/type/build/lint and 28 API/browser tests.

Existing Vercel project auto-created Preview deployment `7CSD2Gxwed7nij3kD6hD1cHDfVfh` from that SHA, observed Ready in authenticated UI (build 1m20s). Fixed candidate URL: https://vercel-ai-gateway-demo-ls3fulbiv-snap79s-projects.vercel.app/ . Before push, saved XLABS_DISABLE_AI=1 as Config scoped to Preview ONLY; UI showed successful save and Preview label. Production settings were not changed. No purchases/upgrades, merge/main change, production promotion, provider call, external messages or load tests.

Direct authenticated Chrome visit displayed XLabs AI Guide, Beta, directional/not-certification notice and Back to XLabs. Screenshot: `docs/production-readiness/evidence/beta-preview-2026-10-27.png`. Share dialog showed Only people with access; no anyone-link or bypass created. Anonymous homepage GET returned302 to Vercel login without app content. Direct anonymous GET checks of /api/chat and /api/models are recorded in this task output; no POST/provider invoked. Syed has not been invited or contacted by this task, and his account access is not verified: he must sign into Vercel and request access if needed; owner approves only intended individual. No claim of completed six-person pilot or provider quality. Exact-head GitHub CI success and full deployed evaluations remain unverified; Vercel Ready is not equivalent to those gates.

Owned record updated locally after publication, not pushed again to avoid an unnecessary new candidate. Existing local owner server at127.0.0.1:3000 remains AI-disabled. Main xlabs.sh CTA publication and all real-AI six-person access/quota/spend/release gates remain open.

## Seven-day Beta budget implementation — 2026-10-27

Status: In Progress. Owner approved preparation of the recommended seven-day / six-person / $1-total plan and confirmed no existing Redis store: implement connector/setup instructions only, do not create/buy a service. This is local engineering, not activation or paid-call authorization. Branch codex/production-readiness, base HEAD1cc826c; other owners' dirty status files, screenshot and QA assessment preserved.

Acceptance: individual signed-cookie access; three starts/person/UTC day; 20k input/4k output allowances/test,1200 output/call; $0.01/test and $1 campaign integer reservation counters; nano/OpenAI-only; two starts/min/person and one lease; expiry, stop, revocation; shared CAS and fail-closed missing/outage; no raw content/secret logs; preserve five-step/catalog/domain/stream/reset behavior. Minimum tests: 13 focused policy/auth/atomic-store contract tests, full verify/lint and existing/new API/browser tests. Actual Redis/Vercel/invoice/token-bound proof remains external and blocked; real AI stays off until resolved.

Implemented core/new files: lib/beta-policy.ts, beta-store.ts (native fetch Redis CAS), beta-access.ts; login and assessment APIs; app/beta/page.tsx and components/beta-login.tsx; guarded homepage/chat/models; pilot assessment lifecycle in components/chat.tsx. Added tests/beta-budget.test.mjs and e2e/beta.spec.ts, allowImportingTsExtensions for native Node24 tests, ignored .beta-secrets, local setup/operator scripts, runbook and unsent WhatsApp draft. scripts/test-server.mjs restricts legacy escape to explicit exact-loopback mock mode; new deployed code cannot enable paid AI accidentally with pilot mode off.

First verify:218 tests passed, type-check exposed new E2E header union type; fixed. Second verify:218/type pass, sandbox build EPERM; identical outside-sandbox verify passed exit0. Subsequent tightening of non-pilot paid guard adds one regression; final required verify/lint/E2E pending for final source. Evidence log beta-budget-verify-2026-10-27.log retains failures/retries. No store/credential script executed, no paid provider, push/commit/deploy/settings changes.

Runbook docs/production-readiness/beta-budget.md explicitly distinguishes reservation allowances from proven invoice caps. Byte-based input allowance and provider attempt/billing bounds require verification: XLABS_BETA_COST_BOUND_VERIFIED defaults closed. Existing Preview at1cc826c remains AI-disabled and lacks these newly prepared controls. Draft docs/production-readiness/syed-whatsapp-beta.md states this clearly; not sent.

## Seven-day budget patch: final local result — 2026-10-27

Status: Completed for local implementation and verification; Blocked for store binding, paid activation and deployment. Final source uses pinned MIT js-tiktoken1.0.21/o200k_base on server only (one new direct dependency, base64-js transitive). No other locked package versions changed. Byte-based input counting would reject even the original system prompt (26244 allowance units), detected by explicit prompt-fit regression and corrected; final minimal request allowance8428 with4096 framing margin. Real invoice bounds remain unverified, not asserted by the local encoder.

Exact results: `pnpm verify`:219/219 pass,0 failed/skipped/cancelled, type-check and production build pass, XLABS_VERIFY_EXIT=0; `pnpm lint`:XLABS_LINT_EXIT=0; `XLABS_TEST_CHROME=1 pnpm test:e2e`:31/31 pass in26.2s, XLABS_E2E_EXIT=0; `pnpm audit --json`:exit0,0 vulnerabilities across455 entries. Existing Node24.22.1/pnpm10.6.2 wrapper; no paid calls. Evidence: docs/production-readiness/evidence/beta-budget-{verify,lint,e2e}-2026-10-27.log and beta-budget-audit-2026-10-27.json.13 new policy/access/atomic-store contract cases are included in219;3 new API/browser cases included in31. New login UI check is desktop Chrome; existing mobile journey suite still passes; real Safari not tested.

Tests cover proof mapped in docs/production-readiness/beta-budget.md;100 racing reservations through two independently connected local durable SQLite clients admit exactly10 at the prepared remaining budget and remain exhausted after reopen. Redis transport uses atomic Lua CAS, but actual remote Lua execution/multi-instance validation remains Not Verified. Docker daemon unavailable; no new service or image started. Missing store or invalid ledger returns503, no automatic reinitialization/refund. Source-level paid routes fail closed unless pilot controls apply; legacy bypass requires both explicit mock flag and exact loopback4010.

Setup script executed locally only after ignore rule: six random codes plus session key stored in .beta-secrets, not printed, committed, uploaded or issued. Git ignore verified for both private files. REST URL/token remain empty; no Redis service/account was created. Operator script is prepared but has made no external store writes. No app settings, published Preview, CI, production or main-site changes for this patch. No commit/push/deploy; base remains1cc826c. Other owners' pending files and unrelated QA assessment preserved.

Prepared unsent English WhatsApp draft: docs/production-readiness/syed-whatsapp-beta.md. It reserves P1 for Syed, explains linked integration, nano route,7days/3startsUTC/$0.01test/$1shared/20k+4k allowances, current old AIoff Preview and missing activation evidence. Expansion and current Pro-vs-AI cost boundaries documented in beta-budget.md. Official OpenAI model page marks nano deprecated; confirm Gateway support before paid activation, no unauthorized model migration performed.

Outstanding: owner-approved shared store binding, immutable initialized campaign window (not started yet), actual store/access and monetary-bound verification, candidate deployment/paid-provider approval. XLABS_DISABLE_AI=1 and XLABS_BETA_COST_BOUND_VERIFIED=0 remain the intended fail-closed settings. No claim of hard invoice cap, capacity or launch readiness. Local task acceptance is supported by logs; external gates remain Blocked.

## Syed English briefing PDF — 2026-10-27

Status: Completed for requested document preparation only. Created output/pdf/XLabs_Beta_Integration_Plan_for_Syed.pdf (2 pages): English linked-integration plan, nano route, Syed-first/six-person limits, explicit old Preview AIoff status, illustrative100/300-visitor costs and staged Pro/AI expansion. Existing local budget checks219/31 are cited as local evidence, not deployed acceptance. Arithmetic uses a hypothetical20k/4k envelope at checked nano rates, not measured usage.

PDF validated with pypdf for2pages, expected figures and link annotations; rendered both pages with Poppler and visually reviewed with no clipping/overlap. No application source changed or app tests rerun for this document-only task. No service created, credentials read/issued, external message, paid call, commit/push/deploy or settings change. Branch/baseSHA remain codex/production-readiness/1cc826c; existing unrelated pending changes preserved. Temporary author/render files are under tmp/pdfs, not a product feature.

## Asynchronous Syed evaluation — 2026-10-27

Status: In Progress. User requires self-paced access without an owner-arranged session, automatic numeric evidence and later analysis. Read current AGENTS/coordination/Git at base1cc826c; all prior budget changes remain local, old Preview unchanged. Acceptance/mapping in docs/production-readiness/async-pilot-reporting.md: server-side pseudonymous usage and timing per participant/assessment/request, admitted/finished/error/abort/unknown outcomes, fixed replies separated, optional ratings without free text, no appointment, owner-only report CLI, no invented invoice cost or objective quality claim. Minimum proof8 new policy/privacy/report tests, new protected feedback API case, full verify/lint/E2E. Paid/store/deployment gates unchanged.

Added lib/beta-report.ts, components/beta-feedback.tsx, app/api/beta/feedback/route.ts, tests/beta-report.test.mjs and reporting doc. Extended beta-policy trace schema/reservation atomic record, chat route metadata callbacks and rejection/fixed-response counters, UI step/confirmation tracking and privacy notice, beta-login no-appointment explanation, beta-operator report P1, e2e/beta.spec.ts and unsent WhatsApp draft. No new packages or services. Focused8/8 tests pass; final required checks pending. Actual bill billedUSD staysnull; SDK estimate only when metadata complete and nano route known. Valid-session/UI-feedback test against real store remains external until binding. Local owner server was stopped before shared build. No secrets printed or external invitation/live/paid/commit/push/deploy.

## Asynchronous reporting: final local verification — 2026-10-27

Status: Completed for local implementation/tests; Blocked for remote store binding and published activation. Final `pnpm verify`:227/227 pass,0 failed/skipped/cancelled; type-check/build pass,exit0. `pnpm lint`:exit0. `XLABS_TEST_CHROME=1 pnpm test:e2e`:32/32 pass in29.1s,exit0.8 new report/privacy/lifecycle tests are included in227,1 new feedback protection case in32. Node24.22.1/pnpm10.6.2. Evidence docs/production-readiness/evidence/async-report-verify-2026-10-27.log, async-report-lint-2026-10-27.log, async-report-e2e-2026-10-27.log. No new dependency, paid model/store call or remote test. Initial earlier budget-patch audit0 is inherited because lockfile unchanged by this reporting patch, not a new audit.

P1's report can aggregate sessions independent of appointment/overlapping account use. Reservation record is saved before model admission; terminal callbacks record token metadata/first-text/duration and release lease atomically, preserving reserved allowance. Unresolved/aborted/unknown-model/absent usage does not manufacture zero cost: estimatedModelUSDFromReportedTokens and billedUSD remainnull where appropriate, billedUSD alwaysnull until outside reconciliation. Runtime request ID now matches reservation/report request ID. Deterministic responses, authenticated rejections, client-reported step/confirmation and optional structured ratings are separate evidence. Client steps and subjective ratings do not establish objective answer correctness or certification.

Privacy: no raw conversation/prompt/credential/header/IP/free-text feedback saved in the pilot report. Fixed rating schema rejects extra transcript/comment fields; owner-only CLI export uses a fixed field allowlist and no public report endpoint. Report callback metadata is SDK evidence, not proof of actual Gateway billable attempts. Later cost reconciliation is still required without requiring Syed to schedule a session.

Valid authenticated end-to-end feedback form/store persistence against an actual bound Redis and Vercel, real billing/latency, complete capture on outage and independent content quality remain Not Verified. New form is compiled/linted and schema/ownership tested; published form interaction awaits bound candidate. No pilot report for Syed exists yet. Existing old Preview and output PDF retain their prior snapshot, not updated publication evidence. No commit, push, deployment, production settings, invitation, service creation or spend. Other owners' files/QA preserved. Detailed report operation/limitations in docs/production-readiness/async-pilot-reporting.md. Unsent WhatsApp draft now explains self-paced participation and later reporting.

## Beta 0.1 freeze and store onboarding — 2026-10-27

Status: In Progress. User said start after review recommending no new features, one frozen candidate and finishing store/cost/published validation. Re-read Git/coordination and exact evidence; current source227/32 verified, no implementation changes or unnecessary test rerun. Explicit candidate checklist and byte fingerprints saved in docs/production-readiness/beta-0.1-candidate.md. Preparing local commit only, no push while store/candidate gates remain unresolved.

Read-only Upstash official pricing/eviction review: Free $0,250MB/500Kcommands/10GBmonth; eligibility/account state unverified. No card or paid tier authorized; no temporary72h store for7day pilot. Browser reached Upstash sign-in with explicit terms/privacy acceptance on continuing. Owner must complete legal/login/consent personally before binding a store; no OAuth grant, terms acceptance, account/service creation, credential entry or purchase performed by agent. AI remains disabled, no paid calls. Other owners' records and unrelated/generated/private files preserved.

## Frozen candidate and concrete account handoff — 2026-10-27

Status: Completed for local freeze; Blocked for account/store onboarding. Created local commit99afe0bc93199f18ee89c5304e08f4887680383f on codex/production-readiness containing37 explicit allowlisted files and existing passing227/32 evidence. Scoped staged whitespace check passed. No source changes or unnecessary tests rerun. Branch is ahead of origin by1; no push/merge/deploy. Other owners' status files, unrelated QA, screenshot and generated output/tmp remain outside this commit. Private .beta-secrets excluded and untouched.

Authenticated account/store is not available: Upstash console reached sign-in and states continuing accepts terms/privacy. Agent did not accept terms or click OAuth; user must personally complete login/consent before a durable store can be configured. Browser tab left at https://console.upstash.com/auth/sign-in for handoff; evidence screenshot docs/production-readiness/evidence/upstash-login-step-2026-10-27.png. Official free plan read as $0/250MB/500Kcommands/10GBmonth, account eligibility not yet verified. No card, paid plan, new account/store, provider call or production settings. This is a concrete external prerequisite, not a repeated failed test or missing local feature. No declaration of invoice cap or readiness. Source frozen at99afe0b; this follow-up status update is local/uncommitted.

## Free shared store provisioned — 2026-10-27

Status: Completed for empty free-store creation; Blocked for credential binding and remote validation. User completed Upstash sign-in. Authenticated console confirmed no existing databases; created xlabs-beta, database ID0475d9f5-5cc6-41ac-8a24-7533fbbf4de0, AWS us-east-1, Free Tier, monthly $0,500Kcommands,250MB,10GB bandwidth. Creation review lists persistence, REST API and TLS; live details confirm TLS enabled; settings show Eviction off. No card, paid tier, read region, Prod Pack or upgrade added. Evidence: docs/production-readiness/evidence/upstash-free-created-2026-10-27.png and authenticated console /redis/0475d9f5-5cc6-41ac-8a24-7533fbbf4de0/settings.

REST token remains masked and was not copied, saved or transmitted. Binding requires granting the local XLabs application and existing Vercel Preview read/write access to this store; action-time confirmation will identify that scope. No ledger initialized, campaign started, remote CAS test, provider call, push, merge, deployment or production setting change. Source remains99afe0b on codex/production-readiness, ahead1. No app source changes or tests rerun for account provisioning. Existing227/32 evidence is local only; actual store, published candidate, cost-bound and participant access gates remain unverified.

## Actual Redis binding and credential follow-up — 2026-10-27

Status: Completed for authorized local/Preview binding and8/8 actual Redis functional checks; Blocked for credential rotation and hosted acceptance. User explicitly approved saving Redis key in ignored local file and existing Vercel Preview. Saved REST URL/token privately to .beta-secrets/beta.env.local (git check-ignore confirmed), and as Secret variables in Preview only, Production/Development deselected. No publish/redeploy or AI setting change. Paid calls0; real campaign remains uninitialized. Actual Lua accepts current CAS, rejects stale CAS and persists across fresh adapter; missing ledger503. Sequential isolated test namespace only, expires3600s; not capacity or Vercel multi-instance evidence. Exact command/result/scope: docs/production-readiness/evidence/redis-binding-check-2026-10-27.md; UI proof redis-preview-binding-2026-10-27.png.

Security limitation: AX observation of Vercel save form unexpectedly returned secret value in tool history. No secret copied into repository evidence. Require owner to use Upstash Settings > Reset Credentials personally, then update local and Preview values and recheck; do not reuse exposed credential for pilot. Owner handoff required by computer-use policy for changing credentials. No evidence of malicious use claimed. Source99afe0b unchanged, no commit/push/merge/deploy/production change or provider spend. Other owners' records preserved.

## Credential rotation completed — 2026-10-27

Status: Completed for owner-performed rotation, local/Preview replacement and actual Redis recheck. Owner reported done after Reset Credentials handoff. New REST token differs; saved only in ignored local env and existing Secret Preview variable. Vercel confirms update; no redeploy. Node24 --env-file=.beta-secrets/beta.env.local tmp/check-redis-binding.mjs exit0:8/8 pass with new token; real campaign still absent, no start. Node24 tmp/check-redis-rotation.mjs exit0: prior token rejected401 by actual Redis. Temporary old-token file removed; no secret value printed in this task. Evidence: docs/production-readiness/evidence/redis-binding-check-2026-10-27.md and redis-rotated-preview-2026-10-27.png. Previous credential exposure remediated by verified invalidation. No app source change, full suite rerun, paid call, push/merge/deploy or production change. Frozen source99afe0b remains ahead1; hosted access/candidate acceptance, cost-bound and activation still Blocked. Existing AI kill switch unchanged; no pilot URL newly issued.

## Published AIoff candidate and one authorized provider check — 2026-10-27

Status: Completed for protected Preview99afe0b, targeted synthetic QA and one standalone nano request; Blocked for application paid activation and Syed release acceptance. Owner approved candidate push/Preview and later exactly one nano check accepting soft-cap overshoot risk. Source99afe0b pushed on codex/production-readiness; Vercel Ready EyjrKuPzgpcxkLrpFdTdWuQnUQyA, combined commit status Vercel success; main/production unchanged. Preview https://vercel-ai-gateway-demo-ftn0sbuet-snap79s-projects.vercel.app/ . Secret beta settings Preview only; AI disable1/cost verification0 unchanged. Campaign initialized once09:50:55Z Oct27, ends09:50:55Z Nov3. Synthetic QA P6 only: Linux full journey + feedback saved; three daily starts admitted, fourth visibly denied. Anonymous three-page/API reads302toVercellogin. Other domains profile screens only. Not full hosted eval/CI proof.

Browser/OS failures interrupted prior report writing; restored and completed one Playground check20:12:24Riyadh. Actual Gateway request gen_01M5Z5JK670YCSVBPDNPZW6KP6: OpenAI/nano,200,60input+1024reasoning+88visibleoutput,TTFT0.67s,total9.47s,Model cost$0.000448 (panel rounded$0.0004). No second generation; no API key creation, purchase, AI app activation or new deploy in this provider task. Single synthetic response suitable for read-only Linux diagnosis, not full quality acceptance, app streaming proof, invoice reconciliation or strict monetary bound. Paid check separate from participant ledger; P1 untouched. Evidence and exact scope: docs/production-readiness/evidence/nano-one-call-2026-10-27.md and three same-prefix screenshots. Prior227/32 local tests not rerun because application source unchanged. Next: isolated in-app paid-validation policy/implementation (do not falsely set COST_BOUND_VERIFIED), Syed Vercel access, exact deployed suite and route/billing/operational acceptance. One-call authorization consumed; further provider calls need approval.

## In-app QA AI activation — 2026-10-27

Status: In Progress. Owner explicitly requested AI activation, accepted staged QA-first recommendation and said start. Scope: one application request for synthetic QA P5 on protected Preview; do not label invoice cap verified, do not open P1/Syed or public/production. Acceptance: default fail closed; QA requires Preview + exact one-call-P5 flag; kill switch remains authoritative; admission count and monetary reservation in same durable CAS; one admission survives error/finish/restart/new assessment; existing ownership/window/token/price/cost/report controls preserved. Minimum proof: three boundary/regression tests plus pnpm verify,lint,E2E; hosted single P5 stream + report reconciliation when deployment ready. Existing P6 QA has exhausted today's starts, so P5 is synthetic QA for this test; P1 untouched. Existing six-person release policy not changed. No new dependency. Approval permits QA activation rather than falsifying COST_BOUND_VERIFIED. No paid request yet for this new in-app stage.

QA local verification: Completed. pnpm verify exit0,230/230 tests pass (3 new),0failed;typecheck/production build pass. pnpm lint exit0. Initial sandbox E2E startup did not progress; stopped and reran approved outside sandbox with AIoff+local mock:32/32pass26.6s. Evidence qa-ai-verify,qa-ai-lint,qa-ai-e2e-outside-2026-10-27.log (initial startup log retained). No real AI call in these tests. One-call P5 helper and chat route ready; see docs/production-readiness/qa-ai-activation.md for acceptance and limitations. Preview QA flag saved; editing disableAI stopped at Vercel email verification, unchanged1. Actual QA admission and deployed eval remain Blocked until owner verification. No new dependency or product journey/scoring/UI change.
