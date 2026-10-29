# Conversation repair acceptance — 2026-10-29

Local candidate over 7ded870 on codex/production-readiness. Existing Next.js/Vercel SDK/provider/catalog architecture retained. No new dependency, paid invocation, push, merge or deployment.

## Implemented scope

- Short related nouns and domain tool names are acknowledged without being treated as sufficient diagnostic evidence. Relevance is evaluated separately from sufficiency.
- Scenario state records activity, last answer, clarification count and non-knowledge intent. Legacy assistant questions remain readable for existing histories; new clarification replies have a consistent identifiable form.
- Related answers accumulate across turns. Identical answers are deduplicated for scoring but remain separate visible conversation turns. Cross-domain detours and instruction-extraction attempts do not become evidence.
- Two focused hypothetical clarifications are followed by an explicit limited-evidence/skip choice. If another weak free-text answer follows that choice, finish with insufficient evidence instead of creating an endless loop.
- A bare noun/action, even after a previous clarification, cannot trigger a numerical low-skill result. Existing internal rubric remains unchanged. Substantive evidence plus reasoning can progress immediately; insufficient evidence receives no numerical skill estimate.
- Non-knowledge and deliberate skip have different result explanations. Topic-based recommendations stay inside the verified catalog; catalog levels remain unverified.
- Beginner self-report simplifies question wording without assigning demonstrated skill. All scenarios explicitly state that commands need not actually run.
- Scenario UI provides accessible Skip scenario, I’m not sure and (when relevant) Continue with limited evidence actions, retains chronological messages and uses the tested new-message viewport behavior.
- Provider prompt includes the same bounded clarification/evidence rule for consistency; deterministic behavior does not require paid model access.

## Verification design

The new learner-conversation unit tests replay actual engine responses, not hand-authored expected assistant histories. They cover all three domains, repeated related nouns, bounded exit, no false 0/10, unknown versus skip, split-turn evidence, cross-domain exclusion, injection exclusion, beginner wording, substantive concise reasoning, unknown-language variants and generic rubric-word stuffing.

The reported pod UI regression now expects three distinct helpful states, verifies viewport visibility, and exercises limited-evidence exit and reset. Added Linux/Networking browser journeys exercise the same limit plus non-knowledge controls under desktop/mobile profiles. Existing full journeys, confirmation, transcript, reset, cancellation, request boundaries and catalog constraints remain in the suite.

Historical evals that expected a recommendation immediately after a command were corrected to require clarification and an additional evidence/reasoning turn. No existing domains or difficult cases were removed. Numeric rubric unit tests remain unchanged. Initial failed logs are retained, including four mobile gap failures introduced by the new buttons; the UI spacing was reduced rather than weakening the 160px acceptance threshold.

## Limitations and release gate

This is a bounded deterministic heuristic, not a general semantic examiner or certification. Additional phrasing/language coverage needs evidence; these changes do not prove every possible answer is understood. English assessment content remains the supported tested interface. No answers to the diagnostic problem are supplied by clarification prompts; any future answer-revealing hint requires separate assistance tracking/calibration.

Full removal of scores, a different assessment rubric, new curriculum, public access and production release policy were not changed. Scores are suppressed only when evidence is insufficient.

Hosted candidate and required deployed-URL journey evaluation remain Blocked pending explicit publication approval. An older Preview cannot validate this local fix. Real mobile soft-keyboard behavior and paid-provider answer quality remain Not Verified. No general launch-readiness claim follows from local tests.

Additional verified repair: recommendation adjustment previously rescored only the last fragment (a synthetic split-turn case changed 9/10 to 8/10). It now uses the accumulated scenario evidence. A dedicated unit regression and desktop/mobile browser adjustment flow cover this. Feedback choices stay in recommendation review instead of reopening profile selection. New scenario controls have at least 44px height; empty log spacing is removed to preserve the 160px question-to-input criterion.

## Final local result

- pnpm verify: 252/252 unit tests, type-check and production build pass; exit 0. Log: evidence/conversation-verify-2026-10-29.log.
- pnpm lint: pass; exit 0. Log: evidence/conversation-lint-2026-10-29.log.
- pnpm test:e2e: 56/56 API/browser checks pass (2.1m); exit 0. Log: evidence/conversation-e2e-2026-10-29.log.
- pnpm eval:local: 26/26 HTTP eval cases and 30/30 actual-response journeys pass; local mock provider calls 0; exit 0. Log: evidence/conversation-eval-local-2026-10-29.log. Existing historical server log preserved byte-for-byte.
- Direct manual user-tab review: Kubernetes beginner prompt simplified; the pod twice produces different focused follow-ups; a subsequent kubectl action does not finalize at zero; limited-evidence action gives no numeric level. Linux logs receives hypothetical reasoning follow-up; I’m not sure gives distinct no-evidence explanation. DNS is acknowledged as related rather than rejected.
- Proof: evidence/repaired-short-answer-2026-10-29.png and repaired-dns-answer-2026-10-29.png. Source fingerprint and turn totals: evidence/conversation-candidate-2026-10-29.json.

The local app is running at http://127.0.0.1:3000/ with paid AI disabled. No commit, push, merge, Preview deployment or production setting change. Required deployed-URL evaluation remains Blocked pending explicit candidate-publication approval. English deterministic heuristic coverage is bounded by the cases exercised; no claim of universal natural-language understanding or production readiness.
