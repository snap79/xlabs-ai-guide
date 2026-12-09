---
name: tester-report-to-fix
description: Turn a beta tester's problem report into a regression test and a verified fix. Use when Faiz says "a tester reported…", "fix this beta problem", or pastes a conversation that went wrong.
---
1. Read the report. Write down: tester ID (P1–P8, never a real name), the step where it broke, what happened, and what should have happened.
2. Reproduce it turn by turn as a regression test, using the actual assistant responses from the report, because a test built from imagined replies can pass while the real bug stays.
3. Confirm the test fails before you change anything. If it passes, the bug is not reproduced yet: ask Faiz for the full conversation.
4. Make the smallest change that fixes it, inside the existing architecture.
5. Run pnpm verify and pnpm lint. For conversation changes, also run the evals that don't call paid models. Fix every failure.
6. Commit on the current branch with a message that says what the learner will now experience.
7. Report to Faiz in Arabic: what was wrong, what changed, the commit, the test totals, and anything not verified.
8. Give Faiz the row to add to the tracker's Problems tab: date, tester, step, what happened, severity, status Fixed, commit. Update docs/STATUS.md.

Before you finish:
- The new test failed before the fix and passes after it.
- No paid model call, push, merge or deploy happened without Faiz's approval.
- No real tester name, transcript or secret was written anywhere.

Mistakes to avoid:
- (add a dated line each time Faiz corrects this skill)
