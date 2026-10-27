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
