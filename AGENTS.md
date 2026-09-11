# XLabs AI Guide delivery protocol

Apply this protocol to every change in this repository.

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
