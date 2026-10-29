# Full local browser acceptance — 2026-10-29

Environment: existing user Chrome tab, http://127.0.0.1:3000/. Branch codex/production-readiness, base 7ded870, local uncommitted candidate. Source/dependencies/repository preserved. Paid AI disabled; no production/Preview requests, deployment, Git publication or live account changes.

## Test scope

The user requested direct testing through the open tab. This is a finite acceptance matrix, not proof for every possible input or a substitute for real-device, paid-provider or deployed acceptance.

Initial direct observations are retained in evidence/manual-full-browser-before-2026-10-29.json. They include all twelve visible domain/focus choices with all three experience levels sampled (not every Cartesian combination), substantive and limited-evidence journeys, identical answers, Enter submission, confirmation, clipboard and reset, review choices, domain switching, unrelated/unsupported requests, injection refusal, skip and non-knowledge. Initial snapshots taken before asynchronous completion are labelled OBSERVATION_PENDING and excluded from product-failure totals.

## Defects found and addressed

1. Alternative starting-point refusal returned to the profile. It now remains at recommendation stage, displays the catalog limit and preserves the existing recommendation/confirmation action.
2. Injection refusal in a scenario returned to the profile. Screen selection now uses active guide state, retaining the scenario and refusal as a follow-up.
3. An ordinary greeting required provider access and failed with local AI disabled. Narrow ordinary greetings now receive a free deterministic supported-goal question. Unrecognized provider-dependent input still has controlled offline failure.
4. Reset at response completion could revive old messages, reproduced more than once through the user tab. Reset now changes the SDK chat instance identity as well as aborting/clearing the old session. Installed SDK implementation was inspected to verify identity recreation support.
5. Explicit domain switching retained old scenario/profile choices. Latest scenario and domain-matched streaming state are used; profile selections clear on domain change. Shared domain terms such as DNS remain valid contextual evidence inside a Kubernetes networking scenario.

Dedicated desktop/mobile regressions cover all five defect groups. Original tests remain, including streaming via the local Gateway mock, sanitized failures, quotas, API request boundaries, reset/clipboard/privacy, five-screen journeys and catalog restrictions. A new greeting HTTP case/journey verifies the no-provider path. A selector ambiguity with Next.js's route announcer was corrected by scoping the test to the actual catalog alert; the failed run log is retained.

## Unavailable or separate acceptance

- Mobile viewport emulation does not test a physical touch device or its soft keyboard.
- Paid model quality/cost and real provider cancellation were not exercised; SDK streaming/cancellation/error behavior is tested with the local mock.
- Production load/capacity, real monitoring/alerts, billed provider cost and invoice reconciliation are outside this local audit.
- Current hosted Preview serves an older candidate. Required deployed journey evaluation is Blocked until explicit publication approval; local tests do not close the launch gate.
- No external main-site navigation or messages to Syed were performed. Return-link URL/privacy and keyboard behavior are covered by existing automated browser tests.

## Follow-latest and reset recheck

The initial native-browser restart observation was not fully explained by SDK identity alone: it recurred in a rapid direct-tab loop even though the earlier automated reset stress passed. Forced scrolling at reply completion can displace a header interaction. The UI now follows new messages only while the reader remains in follow-latest mode; upward scrolling pauses it, the scheduled animation rechecks intent, and a fresh send opts back in. A held-response test scrolls to the header before releasing the reply, waits for completion/render and verifies that the header remains visible and reset works. Native retest is required in addition to that regression.

This supersedes attributing every initial missed reset solely to late SDK callbacks. Both independent SDK session isolation and reader-controlled scroll behavior are retained. No claim of physical touch/keyboard validation is implied.

## Final evidence and disposition

- `pnpm verify`: 255/255 unit tests pass; type-check and production build pass, exit 0. `full-tab-verify-2026-10-29.log`.
- `pnpm lint`: pass, exit 0. `full-tab-lint-2026-10-29.log`.
- `pnpm test:e2e`: 68/68 API/browser checks pass (1.1m), exit 0. `full-tab-e2e-2026-10-29.log`.
- Strengthened held-response/header test rechecked with final render-frame assertions: 2/2 pass, exit 0. `full-tab-scroll-recheck-2026-10-29.log`.
- `pnpm type-check` after final test-only assertion change: exit 0. `full-tab-type-check-2026-10-29.log`.
- `pnpm eval:local`: 27/27 HTTP cases and 31/31 actual-response journeys (105 learner turns) pass; deterministic eval mock-provider calls 0; exit 0. `full-tab-eval-local-2026-10-29.log`.
- Direct final user Chrome tab: every visible focus choice (12) matched the intended question topic; all three experience choices sampled; greeting, domain switch, refusal, alternate recommendation, copy, blank input, retry/error, reset and mobile flow checked. The rapid original native reset sequence passed four consecutive cycles after the follow-latest guard.
- The final direct-observation record contains 118 observations, 107 unique completed checkpoints, zero unresolved failures after retest. These checkpoints overlap and are not 107 independent scenarios. Two asynchronous early observations remain labelled pending rather than misreported product failures.
- Manual responsive override requests 390/320 measured 433/355 CSS pixels under the existing Chrome configuration; no horizontal overflow observed. Exact 390/320 viewports were exercised by Playwright. The browser override was reset to the user's original configuration. No physical mobile keyboard claim.

Evidence under `evidence/`: `manual-full-browser-before-2026-10-29.json`, `manual-full-browser-final-2026-10-29.json`, `full-tab-mobile-390-2026-10-29.png`, `full-tab-final-desktop-2026-10-29.png`, and `full-tab-candidate-2026-10-29.json` with source hashes.

All observed defect groups passed local automated and direct retests. The user tab is left on a fresh initial screen and the local server remains at http://127.0.0.1:3000/ with paid AI disabled. No commit, push, merge, deploy, paid call or production setting change. Deployed candidate evaluation remains Blocked by publication approval; real-device keyboard and paid-provider quality remain Not Verified. General public launch is not approved by this report.
