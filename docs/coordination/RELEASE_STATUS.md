# XLabs Staging and Release Status

Last verified: 2026-10-25 (Asia/Riyadh)  
Owner: `Validate staging and launch`  
Status vocabulary: `Completed`, `In Progress`, `Blocked`, `Not Verified`

## Release gates

| Gate / item | Status | Evidence / limitation |
| --- | --- | --- |
| Local functional baseline | Completed | Historical local evidence: 206 tests, type-check/build, lint, 26 API/browser checks, 26/26 evaluation cases, and 27/27 journeys over 73 turns. See `docs/production-readiness/test-results.md`. Not a deployed acceptance run. |
| Dependency audit | Completed | Previously recorded 0 findings for production and full trees in `docs/production-readiness/evidence/resumed-audit-prod.json` and `resumed-audit-all.json`. Recheck if lockfile changes and before release. |
| Invitation-only access on a candidate | Blocked | No invitation/auth checks are implemented or verified on homepage/API routes. |
| Exact-head CI and preview acceptance | Not Verified | No current evidence that CI ran on the candidate SHA or that an approved preview deployment passed evaluation. |
| Durable quotas and hard spend limits | Blocked | Multi-instance enforcement and an owner-approved provider/account hard cap are absent or unverified. |
| Capacity for the pilot envelope | Not Verified | No approved staging load test or measured capacity result. Daily active user estimates do not prove concurrency capacity. |
| Real provider, fallback, usage and billing | Not Verified | No authorized bounded provider run or invoice reconciliation is recorded. |
| Monitoring, operator alert, rollback | Not Verified | No staging alert/acknowledgment drill or timed rollback evidence. |
| Launch authorization | Blocked | Invitation-only product direction is not deployment approval. Push, merge, deploy, live settings, paid calls, load tests, and promotion require separate explicit authorization. |

## Required task practice

At the start of a release/staging task, read root `AGENTS.md` and all files in `docs/coordination/`, then verify current Git branch/commit and the exact target environment. Recheck all inherited test and release claims against saved evidence. Record environment and revision identifiers, never secret values.

Update this file when a release check starts, passes/fails, is blocked, or changes status. Include exact URL/environment class, source SHA, command, result, counts, evidence artifact, and limitations as applicable. Use `Not Verified` where no direct evidence exists. Do not edit engineering or project-owner records; ask the Hub to summarize a cross-workstream change there.

The three current conversations use the same local project directory and worktree, so local edits are visible there immediately. A separate worktree/branch will isolate edits until explicitly transferred and integrated. A local commit does not push to GitHub. Never push, merge, deploy, alter live settings, perform paid provider calls, or run external load tests without separate explicit authorization.

## Update log

| Date | Update | Evidence |
| --- | --- | --- |
| 2026-10-25 | Initialized from the release gate and staging evidence currently present in the repository; no deployment or live check was run. | `docs/production-readiness/release-gates.md`, `test-results.md`, `report.md`; coordination setup inspection. |
