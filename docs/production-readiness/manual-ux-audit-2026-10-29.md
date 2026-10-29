# Manual learner-experience audit and proposed remediation — 2026-10-29

Scope: existing user Chrome tab http://127.0.0.1:3000/, operated through the visible UI. Local candidate over 7ded870 on codex/production-readiness. Paid AI disabled. No application source changed in this audit, no push/deploy/paid calls. Synthetic testing only; summaries below are not production conversation logs.

## Direct observations

1. Existing Kubernetes Service scenario: a bare pod reference was rejected as unconnected; repeating it produced identical clarification. Reproduced manually.
2. Following those clarifications, a short kubectl pod-list action immediately reached results: relevant-first-action wording alongside Foundation 0/10. Weak evidence is presented as a numeric low-level estimate rather than explicitly insufficient evidence.
3. A fresh self-declared beginner selecting Kubernetes Networking received the same compound selector/endpoints/network-isolation scenario as the prior basics journey. Scenario wording did not adapt to declared experience in this comparison.
4. Explicit non-knowledge progressed safely without a practical-level estimate, but results described it as skipped rather than distinguishing intent.
5. Linux Services: a short log reference received relevant-action acknowledgement, but requested result, cause and validation together without supplying observed lab output.
6. A short permission-error signal after that follow-up immediately finalized at Foundation 2/10. The user was not offered a further focused reasoning question.
7. Networking DNS: a bare topic name was rejected as unconnected even though it matched the scenario topic.
8. An unrelated Terraform action was correctly redirected as a different technology.
9. A subsequent short DNS-tool action immediately finalized at Foundation 2/10. No evidence of actual tool execution exists; wording asking what it showed risks encouraging invented results.
10. Kubernetes recommendation remained within the verified HUB 06 title and explicitly limited catalog knowledge; preserve this boundary.

These are focused manual observations, not a full acceptance pass or provider-quality evaluation. Prior 231 unit / 50 browser checks prove their assertions, not learner experience quality. No new automated suite was run for this analysis-only task.

## Verified implementation causes

- lib/xlabs-guide-engine.ts: isPlausibleScenarioAnswer uses regex evidence/tool/action matching; domain-related nouns can miss all matches.
- Any existing scenario-clarification in askedQuestions prevents another weak-answer follow-up, even if that clarification was rejection rather than useful evidence gathering. A later plausible answer can prematurely reach recommendation.
- scenarioFollowUp requests multiple missing dimensions and observed command output in one message; it does not distinguish a hypothetical exercise from a real environment.
- recommendation emits a level/score for any non-skipped plausible answer, including zero rubric evidence.
- app/api/chat/route.ts calls deterministicGuideReply before the disabled-AI/provider branch. Enabling paid AI does not replace these replies.

## Proposed bounded solution (not implemented or approved release policy)

A. Explicit typed scenario state: immutable scenario/competency; accumulated valid evidence; pending question kind; clarification attempts; assistance used; skip/non-knowledge/out-of-domain intents. Avoid deriving state from assistant prose. Preserve current five-screen framework and verified catalog boundaries.
B. Classify relevance separately from completeness and correctness: related noun, relevant action, evidence/hypothesis, unrelated, uncertainty, skip, injection. Short is not automatically wrong; long is not automatically good. Never award command names proof of execution.
C. One focused next question per turn. Related pod answer -> ask what about the Pod the learner would inspect; repeated answer -> simplify once, then offer visible continue-with-limited-evidence / skip choices. Proposed maximum two useful clarifications, not an endless loop; owner policy decision required.
D. Hypothetical framing: ask what the learner would look for and why. If using fixture output, clearly label it as supplied scenario data; do not pretend commands ran. Hints are tracked as assisted and do not increase independent-skill claims.
E. Results distinguish observed reasoning, missing evidence, confidence, non-knowledge/skip/assistance and topic-based catalog recommendation. Do not display zero as a demonstrated-skill judgment on insufficient evidence. Propose keeping numeric rubric internal until reviewed/calibrated; requires Hub decision before changing product presentation.
F. UX: explicit Skip and I am not sure controls; preserve chronological messages and visible new-turn scrolling; primary next action clear; accessibly announce changes without forcing scroll while reading history. Adapt initial wording to experience without treating self-report as demonstrated skill.
G. Keep deterministic admission, budgets and verified catalog as authority. Optional bounded provider paraphrasing may be considered later, under separate quality/cost evidence; it cannot authorize scores or invent catalog details.

## Implementation and verification sequence

1. Owner review of clarification limit, assisted-evidence rule and external numeric-score policy. No deployment implied.
2. Add exact observed journeys as regression fixtures and typed response/state contracts; change the smallest engine surface, preserving architecture.
3. Add local cases for short related nouns/actions, repeated answers, complete concise answers, unrelated domains, uncertainty, explicit skip, injected instructions, split-turn reasoning, unsupported catalog queries, reset, cancellation and streaming. Cover Kubernetes/Linux/Networking and desktop/mobile.
4. Independent answer-quality assertions, not equality to the existing bad responses: zero relevant-topic false rejection in approved fixtures; no identical clarification loop; no numeric skill claim without required evidence; same meaning under paraphrase; no invented executed command output; safe exit within approved clarification count.
5. pnpm verify, lint, test:e2e and local deterministic evaluations. Then separately approved Preview publication and pnpm eval:journeys against the exact deployed candidate; no paid provider call by default.
6. Private human acceptance before launch: beginner and experienced-user sessions, visible no-assistance/assisted distinction, no unresolved critical conversation issue. General public launch remains blocked; this audit does not establish DAU capacity or paid model quality.

Proof screenshot: manual-ux-audit-2026-10-29.png. Source was reviewed directly; user Chrome tab left at Networking result. No changes to owned Hub/release status files.
