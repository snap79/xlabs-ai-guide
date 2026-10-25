# Production launch checklist

Use together with audit.md, test-results.md and release-gates.md. Unchecked items are not completed evidence.

## 01 — Architecture & Documentation

- [x] Preserve and inspect existing application, catalog, prompt, evaluation data and tests.
- [x] Record five-step journeys and deterministic/AI trust boundaries.
- [x] Record existing branches, exact baseline and useful earlier chat references.
- [ ] Create XLabs — Product Engineering in Codex UI and associate confirmed relevant chats.

## 02 — Functional Testing & QA

- [x] Original 145 tests pass on baseline.
- [x] Add request, quota, scoring and 27 actual-response offline journey regressions.
- [x] Final pnpm verify, lint, API and browser evidence reviewed in test-results.md.
- [x] Existing 26 HTTP evaluation cases and 27 HTTP journeys pass locally; deterministic evaluations made zero provider calls.
- [ ] Approved deployment passes existing live journey/case checks.
- [ ] Real-provider fallback, latency, cancellation and 1,200-token sufficiency verified.
- [ ] Manual accessibility and real Safari testing signed off.

## 03 — Security & AI Cost

- [x] Reject unbounded, malformed, role-injected and non-text requests.
- [x] Cap output, disable SDK retries, forward cancellation and set timeout.
- [x] Add bounded per-process request and AI budgets and sanitized error handling.
- [x] Final locked production and full dependency audits report zero vulnerabilities.
- [ ] Durable abuse protection works across instances and cold starts.
- [ ] Public anonymous vs authenticated access is explicitly approved.
- [x] Product direction set to a limited invitation-only pilot; implementation policy remains pending in invited-pilot.md.
- [ ] Select and implement invite verification, revocation and expiry for page, chat API and model API.
- [ ] Approve cohort, per-participant/global quotas, reset windows and distributed quota store; verify multi-instance and cold-start behavior.
- [ ] Approve and verify a hard daily/monthly spend cap across every enabled model and fallback; AI remains disabled until then.
- [ ] Every allowlisted model and fallback has an approved price/spend policy.
- [ ] Actual billing/usage and hard spend limits reconciled with owner.
- [ ] Data retention, provider processing and privacy copy reviewed.

## 04 — Production Readiness

- [ ] Deployment SHA, environment, Node runtime, region, plan and quotas verified.
- [ ] Approved staging capacity exercise meets documented latency/error/memory criteria.
- [ ] Production logs, metrics, alerts and on-call owner verified end to end.
- [ ] Existing deployment's environment variables inspected without exposing values.
- [ ] Build font egress or local asset strategy confirmed.
- [ ] Rollback target identified and drill timed.

## 05 — Release Management

- [ ] Local changes reviewed and explicit push approval received.
- [ ] GitHub CI executes successfully after authorized push.
- [ ] Branch/review enforcement verified within current GitHub plan.
- [ ] Separate merge and production promotion approval received.
- [ ] Release notes, known issues and rollback decision recorded.

## 06 — Features & Improvements

- [x] Keep optional features in a separate backlog.
- [x] Do not add speculative RAG, paid services, identity/storage products or new repositories.
