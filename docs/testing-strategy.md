# Testing strategy

Use Node 24 and the packageManager-pinned pnpm 10.6.2. Install with pnpm install --frozen-lockfile. The repository's original tests rely on native TypeScript stripping, so the system Node 20 runtime is insufficient.

## Test layers

| Layer | Command | What it proves |
| --- | --- | --- |
| Unit / behavioral regression | pnpm test | Existing engine tests, catalog/prompt invariants, request/budget boundaries, scoring and all 27 offline matrix journeys |
| Type safety | pnpm type-check | Application and test TypeScript contract compatibility |
| Static checks | pnpm lint | ESLint app/components/lib; original next lint command was invalid for this setup |
| Build | pnpm build | Next.js production compilation, route generation and build-time validation |
| Required aggregate | pnpm verify | Existing test + type-check + build sequence |
| API integration / browser | pnpm test:e2e | Actual Next production routes + real SDK + local Gateway mock; desktop and mobile Chromium journeys |
| Browser installation | pnpm test:e2e:install | Installs free Chromium test binary |
| Local HTTP evaluation aggregate | pnpm eval:local | Starts a loopback mock server and runs the existing eval:all and eval:journeys scripts in the same process tree |
| Existing HTTP journeys | pnpm eval:journeys | Multi-turn output expectations against XLABS_GUIDE_URL (defaults localhost:3000) |
| Existing case matrix | pnpm eval:all | All single-history evaluation cases against configured URL |
| Production dependency audit | pnpm audit --prod --json | Registry advisories for the locked runtime dependency tree |

Run pnpm build before pnpm test:e2e. e2e/ tests start the production build through scripts/test-server.mjs and Playwright. The harness overwrites Gateway base URL with http://127.0.0.1:4010 and clears real OIDC credentials. Provider output, failures and cancellation are simulated; assertions run through the installed AI SDK. No paid model is needed. Never point a load generator at production. Do not run the local mock harness against production credentials or make it reachable publicly.

## Assertions that matter

Cover all supported domains; partial profiles and duplicate-submit prevention; scenario focus mapping; irrelevant, cross-domain, affirmation and skip handling; score boundaries and explicit safety evidence; title/knowledge limits; streamed event ordering; generic failure behavior; provider retry count; abort propagation; five screens; local confirmation; restart; clipboard content; mobile horizontal overflow.

Source-pattern tests inherited from the project remain useful for copy invariants but do not prove UI behavior. Browser tests provide behavioral coverage. Mock Gateway success does not prove real provider compatibility, routing, prompt quality, token reasoning behavior or billing.

## Release evidence

Save exact commands, exit status, totals, environment and logs under docs/production-readiness/evidence/ or the delivered evidence bundle. Record failed initial runs and their resolutions. Skips must have a reason. A green local run is not a deployed production check or a capacity measurement.

The deployed-URL journey requirement in AGENTS.md remains a release gate. The user's prohibition on paid calls, production load, push and deploy takes precedence; mark live provider/deployment checks pending until explicitly authorized.

## Windows sandbox execution

Use CI=true and NEXT_TELEMETRY_DISABLED=1 for noninteractive verification. The production-build browser harness now shuts down explicitly and has passed with a confirmed exit 0. For HTTP evaluation, use pnpm eval:local: separate shell executions can have isolated loopback networking. This runner fixes the target to localhost, uses placeholder Gateway credentials and fails if any deterministic evaluation reaches even the mock provider. Existing evaluation scripts honor one bounded Retry-After response rather than bypassing the limiter.

If a resumed build hits EPERM in a generated .next directory, preserve that generated cache outside the checkout and rebuild in a fresh .next. Verify the absolute source and destination remain within the workspace before moving anything. Do not delete source files or change Windows security settings.

## Learner-experience quality regressions — 2026-10-29

`tests/learner-conversation.test.mjs` replays actual deterministic assistant replies and asserts quality properties: related short-answer acknowledgement, non-identical clarification, bounded exit, no numeric skill estimate without evidence, no duplicate evidence inflation, retained split-turn evidence, excluded cross-domain/injection text, beginner framing, unknown/skip distinction and stable evidence during recommendation adjustment. Keyword-stuffed irrelevant answers must not earn a result, and incidental substrings such as “also” must not count as causal reasoning.

`e2e/ui.spec.ts` checks these through the UI on desktop/mobile, including newest-turn viewport visibility, accessible exit controls and adjustment without returning to the experience form. The eval journey matrix now includes three dedicated bounded-short-answer journeys. Historical eval cases that required premature results were updated to require evidence-seeking turns; all original domains and boundary cases remain. Passing exact old prose is not itself a quality criterion.
