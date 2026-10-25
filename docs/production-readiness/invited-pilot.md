# XLabs Invited Pilot Plan

Status: The product decision to run a limited, invitation-only pilot is recorded. This document is local preparation and a decision record; authentication, invitations, distributed quotas and spend enforcement are not implemented. The sole official repository remains `snap79/vercel-ai-gateway-demo` in the existing `xlabs` checkout. Do not create a duplicate repository.

## Acceptance checklist

| Item | Required observable behavior | Required evidence | Status |
| --- | --- | --- | --- |
| Invitation access | Every authorized participant receives a session; anonymous and uninvited requests are denied before app content or API access | Browser and direct-request checks for `/`, `/api/chat`, and `/api/models` | Not implemented; identity and invitation mechanism not selected |
| Revocation and expiry | Revoking an invitation/account/session denies the next request; expired sessions return to sign-in | Checks before and after revocation and after expiry | Not implemented; policy and duration required |
| Quota enforcement | Per-participant and pilot-wide quotas are atomic, shared across at least two instances, and survive restart; exhausted quota returns 429 with `Retry-After` | Concurrent two-instance test, restart, reset boundary, and quota-store outage | Not available; store and failure policy required |
| Spend enforcement | An account/project hard cap stops all model and fallback routes before exceeding the cap; unavailable spend data blocks AI calls | Owner-visible limit, authoritative usage, and staging tests for cap and outage | Not available; budget and account enforcement capability required |
| Content safety | Cover Kubernetes, Linux, Networking, out-of-coverage goals and prompt injection; make no unsupported catalog claims; require confirmation before recommendations | Existing 26 evaluation cases and 27 journeys/73 turns against candidate deployment, followed by approved provider sample | Prior local evidence exists; pilot deployment and sample untested |
| UI protection | Desktop and mobile handle loading, errors, cancellation and reset safely | Prior 26 API/browser checks plus staging checks at candidate SHA | Prior local evidence only |
| Operations and recovery | Measure errors, latency, cancellation, 429s and usage without transcripts/secrets; alert a named operator; restore a known-good release in under 10 minutes | Alert drill and timed rollback record | Untested |
| Participant controls | Closed cohort, approved maximum, start/end date, invitation owner, stop mechanism, privacy and support information | Product/operations sign-off and participant-facing policy | Values and owner required |

## Decisions required before implementation

Do not assume an identity provider, quota store or spend budget. Product and platform owners must record these decisions in the Hub before choosing implementation:

| Decision | Approved value |
| --- | --- |
| Participant type and proof of invitation | Required: verified email, organizational identity, or another method; name the owner |
| Invitation issuance, revocation and reuse policy | Required |
| Maximum cohort and pilot start/end dates | Required |
| Atomic quota store shared by all instances | Required; name service owner and retention policy |
| Per-participant quota | Required: general requests, AI requests and reset window |
| Pilot-wide limit | Required: AI requests/day, AI requests/month and concurrency |
| Hard AI spend limit | Required: currency, daily/monthly cap, alert thresholds and stop action |
| Models/fallback routes enabled in the pilot | Required; price every route and include fallback attempts |
| Measurement/data retention and privacy text | Required |
| Operations owner, alert destination and participant support | Required |

Permitted AI spend remains **zero**, with `XLABS_DISABLE_AI=1`, until an enforceable monetary limit is approved and verified. This is a temporary operational guard because no budget is approved; it does not choose a pilot budget. Do not enable AI solely because invitees have been added. Counting application requests does not enforce spend: gateway retries, fallback routes or delayed billing data can exceed a request-based estimate.

## Quota and spend design after approval

Enforce two atomic controls before any billable request:

1. **Identity quota:** Use an internal subject from the selected identity layer after invitation verification, never an IP address or client-supplied identity header. Keep separate general-request and AI counters for the approved window. Invitation/account revocation must take effect within the owner-approved interval.
2. **Pilot quota:** Enforce a shared request/concurrency cap and an approved daily/monthly monetary cap using authoritative billing/usage data. Reserve worst-case AI spend before routing across all enabled models and fallback attempts, then reconcile with actual usage. If reservation or spend data is unavailable, fail closed with a controlled 503. Exhausted quotas return 429 with `Retry-After`.

The operations view should show only an internal participant identifier, request counts, quota use, pilot totals, approved budget, remaining budget and fallback rate. Never record conversation text, keys, headers, IP addresses or raw provider errors. Approve access to and retention of these measurements in the privacy decision above.

## Rollout stages

| Stage | Permitted activity | Exit criteria |
| --- | --- | --- |
| A — Local verification | Test access and quotas with a local fake store; AI disabled | `pnpm verify` and `pnpm lint` pass; code reviewed |
| B — Closed preview, AI disabled | Deploy a protected preview using test accounts and synthetic data | Separate deployment authorization; then 26/26 cases and 27/27 journeys pass on preview with zero provider calls |
| C — Invited AI pilot | Enable only the approved cohort, duration, quotas and hard budget | Separate provider-call approval; sample stays within approved limits; automatic stop verified |
| D — Continue or end | No automatic cohort expansion | Product owner reviews safety, incidents and actual cost and approves next stage |

Stop immediately on spend cap reached or unreadable, anonymous/uninvited access to app/API, data leak, unsupported catalog claim, server errors above 2% for five minutes, p95 latency over twice the agreed target for ten minutes, or broken cancellation/reset. Disabling AI or pilot access through live settings requires separate live-change authorization.

## Implementation and acceptance tests

After the identity, store and budget choices are approved, add an invitation check to every protected route and charge both quotas atomically before provider routing. Do not treat `Origin`, IP or `X-Forwarded-For` as identity. Do not return pilot content or catalog data before access validation. Fail closed when invitation verification, quota storage or spend enforcement is unavailable.

Required tests: anonymous, revoked and expired invitation on all three routes; valid participant; spoofed headers; per-person and pilot quotas; 100 concurrent admissions with 10 units remaining across two instances (exactly 10 succeed); restart both instances; outage of each enforcement dependency produces zero provider calls; fallback attempts count against the same reservation; budget reservation/reconciliation boundary; revocation during a session; and mobile/desktop behavior for 401, 429 and 503. Exercise provider fallbacks first with a local mock. Use a live provider only after explicit, bounded approval.

## Release gate mapping

- **G1:** Prior Phase 1/2 evidence remains valid only for the tested SHA. A new SHA requires `pnpm verify` and `pnpm lint`; remote CI and preview HTTP journeys require deployment authorization.
- **G2:** The prior locked dependency audit passed. Repeat if the lockfile changes and before release.
- **G3:** FAIL. No identity, invitations, distributed quotas or verified hard budget exists. The Phase 2 local design does not close this gate.
- **G4:** BLOCKED. No approved real-provider quality test exists.
- **G5:** BLOCKED. No preview capacity test exists.
- **G6:** BLOCKED. The local summary does not deliver alerts or prove actual billing.
- **G7:** BLOCKED. Deployed SHA and rollback drill are unverified.
- **G8:** Product approval of the invitation-only pilot concept is recorded. Separate approvals remain for pushing code, deploying, changing live Vercel settings, spend/provider use, load testing, merge and promotion.

Do not treat proposed or default values as approval of budget, capacity or access. Record every value, owner and date before starting Stage B or C.
