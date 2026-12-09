# XLabs AI Guide delivery protocol

Apply this protocol to every change in this repository.

## Cross-conversation coordination

The shared coordination records live in `docs/coordination/`. They are the repository-backed source of project status across the three XLabs Product Engineering conversations; chat history and summaries are context, not evidence.

At the start of every task, read `AGENTS.md` and all three coordination records: `PROJECT_STATUS.md`, `ENGINEERING_STATUS.md`, and `RELEASE_STATUS.md`. Confirm the current branch, working tree, and relevant evidence before relying on a recorded status. Do not promote an unverified statement from another conversation into a fact.

Ownership and update rule:
- `00 — XLabs Hub` owns `PROJECT_STATUS.md`: product decisions, priorities, cross-workstream status, and links to supporting evidence.
- `Prepare XLabs for production` owns `ENGINEERING_STATUS.md`: implementation, architecture, local verification, and engineering blockers.
- `Validate staging and launch` owns `RELEASE_STATUS.md`: CI, preview/deployed validation, capacity, operations, release gates, and rollback evidence.

Each owner updates its record when material work starts, changes status, reaches a decision, finishes, or becomes blocked. At completion, record the exact result, evidence path or URL, Git commit/branch when available, and remaining limitations. Use only these status values: `Completed`, `In Progress`, `Blocked`, and `Not Verified`. “Completed” requires linked evidence; unverified inherited context stays `Not Verified` until checked.

The three current conversations use the same local project folder and Git worktree. File edits in that checkout are visible to all three immediately, including uncommitted changes. A commit in the shared checkout is also visible locally; it does not publish changes to GitHub. If a conversation is ever moved to a separate worktree, branch, or checkout, its edits are isolated until explicitly transferred and integrated. Record that condition and the required transfer in the owning status file; never imply automatic synchronization across isolated checkouts.

Do not overwrite another conversation's owned status file. The Hub may summarize owner files in `PROJECT_STATUS.md` but should preserve their detailed evidence and limitations. Local file visibility does not authorize push, merge, deployment, live setting changes, paid provider use, or load testing; those still require the user's explicit approval under this guide.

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

- Read docs/project-organization.md and docs/production-readiness/release-gates.md. Use the six workstreams; do not duplicate this application or repository.
- Use Node 24 and the packageManager-pinned pnpm; run pnpm lint and pnpm test:e2e as well as pnpm verify for boundary/UI changes.
- Test providers through scripts/test-server.mjs or XLABS_DISABLE_AI=1 by default. Never invoke paid models or load-test production without explicit approval.
- Never push, merge, deploy, alter Vercel production settings, purchase services or add paid dependencies without explicit authorization.
- Required deployed-URL evaluation is a release gate, not permission to override the user’s paid-call or production-test restrictions. Record blocked checks precisely.
- Preserve verified catalog boundaries. Directional scores are not certification results, verified catalog levels or authorization.
- Do not log transcripts, prompts, keys, headers, IPs or raw provider errors. Structured event metadata is acceptable.
- Per-process quotas are only a backstop; do not claim distributed abuse control or measured DAU capacity without evidence.
