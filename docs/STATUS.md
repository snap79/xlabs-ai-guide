# XLabs AI Guide — project status (keep this to one page)

Last updated: 2026-12-09 (Asia/Riyadh). Status words: Completed, In Progress, Blocked, Not Verified.
Update this file at the end of any task that changes status. When it grows past a page, move old detail to docs/production-readiness/ and keep only what is current here.

## Now
| Item | Status | Evidence |
|---|---|---|
| Cohort-7 invited beta (release/beta-7) merged to main | Completed | PR #1 and #2, main at 6188014 |
| Beta window 2026-12-08 → 2026-12-15 (UTC), 3 assessments/day per tester, $3 shared AI allowance | In Progress | Beta tracker sheet (owner's Claude Sheet) |
| Testers P1–P7 started | Not Verified | Tracker showed 0 started on 2026-12-09 |
| Owner test (P8): 2 problems found and fixed | Completed | d5e2a85 (400 after AI reply), 79cd747 (scenario follow-up reasoning) |
| Live deployment matches main | Not Verified | Check Vercel before claiming |

## Next
- Get the first invited testers started; log every reported problem in the tracker's Problems tab.
- Turn each tester report into a regression test and a fix (docs/skills/tester-report-to-fix/SKILL.md).

## Hard limits (see AGENTS.md)
No push, merge, deploy, paid model calls, purchases or live-setting changes without the owner's explicit approval.
