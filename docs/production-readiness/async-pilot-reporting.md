# Asynchronous Beta evaluation: no appointment for Syed

Owner direction,2026-10-27: Syed should enter whenever convenient during the pilot, numbers should be recorded automatically, and evaluation happens afterwards. This changes the earlier suggestion of an owner-scheduled first session. It does not expand the six-person cohort, authorize a new service/purchase, or bypass paid-access/budget/deployment gates.

## Acceptance and evidence map

| Requirement | Implementation / minimum proof |
| --- | --- |
| Separate participants and sessions independent of wall-clock overlap | Pseudonymous participant from signed cookie; server-issued assessment IDs; unit test P1/P2 at different times |
| Count provider admissions separately from fixed replies | Deterministic counter versus atomically persisted per-request reservation record; finish/error/abort lifecycle tests |
| Persist metadata before billable admission | Call record is saved within the same CAS as the budget reservation; crash leaves unresolved status, never an invented successful/zero-cost result |
| SDK usage/timing is not an invoice | Missing tokens/model are null; unknown model prevents nano pricing estimate; billedUSD=null until actual reconciliation; late/idempotent callback tests |
| Optional structured feedback after result | Three1-5 ratings and one fixed issue category; no free text/prompts, ownership/schema/extra-field tests; feedback endpoint denies anonymous/cross-origin writes |
| Preserve all domains, reset/transcript, recommendation confirmation and stream cancellation | Existing verify/lint/API/browser checks; confirmation telemetry does not invoke another model |
| Privacy-safe owner-only report | CLI reads same private ledger using server credentials; fixed export allowlist ignores arbitrary fields; no new public report endpoint |

## Participant experience

Syed uses P1's individual code at any time in the approved seven-day campaign. There is no test appointment or requirement that the owner be online. The seven-day campaign start/end still requires initialization at activation; this is not a rolling seven-day window per login. Expired sessions may require re-entering his code. Restart consumes a new daily assessment only on the next submitted message, within the existing3/day UTC limit.

The report automatically records numeric usage and progress metadata. A short optional form appears on the last screen: ease of use, how well the result reflects answers, recommendation usefulness (each1-5), and issue category none/slow/error/unclear/wrong-result. Ratings may be updated during the active pilot. No free-text response, screenshot, contact detail, prompt, transcript or credential is collected in this report. Provider data processing/retention is separate; this does not claim the model provider never receives or retains input.

Client step and confirmation events are self-reported. They can indicate progress but cannot prove correctness, course level, certification or completion of a lab. Failure to submit optional feedback is not a failed assessment or a positive rating. Closing the browser without confirmation is not proof of abandonment: report the highest reported step and no confirmation, with that limitation. Tracking failure shows a warning without discarding the assessment. Server reservation persists independently of client tracking.

## Report contents and interpretation

Run locally after approved store binding, with Node24 and the private environment:

`node --env-file=.beta-secrets/beta.env.local scripts/beta-operator.mjs report P1`

The owner can export this JSON privately and request analysis afterwards. The command is implemented, not run against a real store in this task. No automated follow-up alert, scheduler or message to Syed was created. The reporter does not require him to attend a scheduled session.

- Started assessments, highest client-reported step, client confirmation and optional ratings.
- Deterministic prepared responses versus provider admissions, finished/error/abort outcomes, and unresolved admissions after interruption.
- SDK-reported input/output tokens, requests missing usage, reported model and response IDs, and server request IDs for correlation. Admission is not proof of a successful/billable attempt; Gateway internal attempts are not automatically enumerated by this data.
- Conservative reservationUSD is an allowance, never actual spend. estimatedModelUSDFromReportedTokens is null if usage is missing or model metadata is unknown/unexpected. billedUSD remains null and billingStatus=not_reconciled; no made-up invoice total.
- Server-side admission-to-first-text and admission-to-terminal p50/p95, with sample counts. These exclude some client/network time and are not measured browser-perceived latency or a capacity benchmark. Deterministic timing samples are bounded40/assessment; sample counts remain visible.
- Authenticated assessment rejections by fixed status category. Anonymous errors and telemetry-write failures are not perfectly attributable; fixed metadata failure events may appear in runtime logs and unresolved records can remain. Do not claim100% capture.

Afterward, evaluate the evidence: did he reach results/confirm; did he rate ease, accuracy and usefulness at least4/5; were there reported errors/wrong results; were responses slow; did quota/stop behavior match policy; does actual provider usage reconcile? Small samples are exploratory, not statistically representative. Self-ratings cannot independently verify technical correctness or catalog claims. If a suspected wrong answer needs review, ask for an owner-approved, manually redacted example separately; do not turn on automatic transcript collection.

## Current limits

Local implementation is not the published Preview. No shared Redis store is bound, no live participant report exists yet, and no paid AI was enabled. Actual Redis access/durability, valid authenticated feedback persistence/UI, callback persistence during real failure, deployed telemetry and provider billing attribution remain unverified until the store/candidate are deployed under the existing approval gates. No dependency/service, cohort or budget expansion is introduced here. Earlier219/31 budget-patch results predate this reporting change; final reporting-patch counts belong in the engineering/test records.
