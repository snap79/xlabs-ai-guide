# XLabs AI Guide delivery protocol

Apply this protocol to every change in this repository.

## Start of every task

1. Read this file and `docs/STATUS.md` (the one-page project status). Confirm the current branch and working tree before relying on a recorded status. Chat history and summaries are context, not evidence; do not promote an unverified statement into a fact.
2. If you can reach Faiz's memory folder (`C:\\Users\\faizo\\Projects\\faiz-brain`), also read its `AGENTS.md`, `me.md`, `voice.md` and `projects/xlabs-ai-guide.md`. They say who the owner is, how he writes and what was decided. If you cannot reach it, continue without it.
3. For a beta tester's problem report, follow `docs/skills/tester-report-to-fix/SKILL.md`.

At the end of a task, update `docs/STATUS.md` with the exact result, evidence (commit, branch, path or URL) and remaining limitations. Use only these status values: `Completed`, `In Progress`, `Blocked`, `Not Verified`. Keep it to one page. Local commits do not publish anything to GitHub; push, merge, deployment, live setting changes, paid provider use and load testing still require the owner's explicit approval.

## Before implementation

1. Convert the user's requirements into a concrete acceptance checklist.
2. Include observable behavior, supported-domain coverage, verified-knowledge boundaries, and relevant UI states.
3. Identify the smallest set of tests that can prove each checklist item.
4. Preserve the existing Next.js, Vercel AI SDK, Gateway, shadcn/ui, and Tailwind architecture unless the request requires otherwise.

## Before completion

1. Implement every checklist item.
2. Run `pnpm verify` and fix every failure before reporting completion.
3. For conversation changes, run `pnpm eval:journeys` against the deployed URL and fix every failure.
4. Reproduce every user-reported conversation as a turn-by-turn regression test using actual assistant responses.
5. Check Kubernetes, Linux, Networking, out-of-coverage behavior, prompt-injection boundaries, recommendation confirmation, and mobile/desktop UI when affected.
6. Do not claim unverified XLabs levels, syllabi, prerequisites, exercises, availability, or learning outcomes.
7. Do not call work complete while a required check is failing. If a check cannot run, report that limitation explicitly.

## Final report

Map each acceptance item to verification evidence. Report the exact test totals, deployment status, live URL, and any remaining limitation. Never replace verification with an assumption.

## Product engineering launch controls

- Read docs/production-readiness/release-gates.md. Do not duplicate this application or repository.
- Use Node 24 and the packageManager-pinned pnpm; run pnpm lint and pnpm test:e2e as well as pnpm verify for boundary/UI changes.
- Test providers through scripts/test-server.mjs or XLABS_DISABLE_AI=1 by default. Never invoke paid models or load-test production without explicit approval.
- Never push, merge, deploy, alter Vercel production settings, purchase services or add paid dependencies without explicit authorization.
- Required deployed-URL evaluation is a release gate, not permission to override the user’s paid-call or production-test restrictions. Record blocked checks precisely.
- Preserve verified catalog boundaries. Directional scores are not certification results, verified catalog levels or authorization.
- Do not log transcripts, prompts, keys, headers, IPs or raw provider errors. Structured event metadata is acceptable.
- Per-process quotas are only a backstop; do not claim distributed abuse control or measured DAU capacity without evidence.
