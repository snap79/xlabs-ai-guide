# XLabs AI Guide architecture

Audit date: 2026-10-25 (Asia/Riyadh). Baseline: snap79/vercel-ai-gateway-demo, main at 3d6627ee9554d051b9658259a4a34adc932f42eb. Working branch: codex/production-readiness.

## Existing system

Next.js App Router serves app/page.tsx, which renders components/chat.tsx. React state and AI SDK useChat hold the conversation in the browser; no database, identity service, retrieval index, documentation tools, or agent tool loop exists in this repository. Prior capstone chat descriptions of Streamlit, search_docs, read_doc and Logfire are separate context and are not evidence that these features exist here.

The UI sends UIMessage history and modelId to POST /api/chat. The server reconstructs GuideState from the transcript, chooses a deterministic response first, and otherwise calls AI Gateway through the AI SDK. Both branches return the AI SDK v1 UI message SSE protocol. Confirmation is local and incurs no extra model request.

## Responsibilities

| Module | Responsibility |
| --- | --- |
| components/chat.tsx | Five views, profile controls, result parsing, restart, copy, retry |
| lib/xlabs-guide-engine.ts | Domain detection, transcript-derived state, bounded scenario follow-up, scoring and recommendation copy |
| lib/xlabs-assessment-framework.mjs | 22 competencies: 6 Kubernetes, 6 Linux, 10 Networking; original scenarios, matching patterns and source references |
| lib/xlabs-verified-catalog.mjs | Exhaustive verified catalog boundary; titles known, levels/outcomes unverified |
| lib/xlabs-guide-prompt.ts | AI fallback behavior and catalog restrictions |
| lib/chat-request.ts | Incremental body byte limit, text-only message validation and sanitation |
| lib/request-budget.ts | Bounded per-process request and AI budgets; not a distributed quota |
| app/api/chat/route.ts | Request policy, deterministic response, AI streaming and metadata-only event logs |
| app/api/models/route.ts | Gateway catalog filtering with controlled outage response |
| lib/gateway.ts | Gateway provider and optional AI_GATEWAY_BASE_URL override |
| evals/, tests/, e2e/ | Existing evaluation data plus unit, integration and browser checks |

## Trust and data flow

1. Accept JSON only; reject explicit foreign Origin. Origin validation is browser defense, not authentication.
2. Apply a 60 requests/minute per-process bucket.
3. Enforce 128 KiB actual bytes, 80 messages, 16 parts/message, 8,000 characters/text part, 48,000 aggregate text characters, unique bounded IDs, user/assistant roles, and learner messages at each end.
4. Strip assistant step-start markers and discard unused metadata. Reject files, tools and system-role input.
5. Run deterministicGuideReply. Most supported journeys avoid AI entirely.
6. If AI is needed, apply a separate 10/minute per-process bucket. XLABS_DISABLE_AI=1 disables only this branch.
7. Call the original selected model (default openai/gpt-5-nano), preserving Gateway fallbacks google/gemini-3-flash and anthropic/claude-haiku-4.5. Bound output to 1,200 tokens, disable SDK retries, combine request abort with a 45-second timeout, keep maxDuration=60.
8. Send generic errors to clients and structured metadata-only events to the runtime logger.

There are still eight client-selectable supported models. The browser uses the default, but the API accepts other allowlisted IDs. Review each model's cost before launch. Do not assume the default alone determines cost.

The client controls historical assistant messages. They are not signed state and must never authorize access or certify competence. Deterministic scoring is regex-based evidence estimation from one scenario, not a validated examination or identity-linked credential. Prompt filtering does not prove prompt-injection resistance of an untested model.

## Deployment

The source has no vercel.json and uses Next.js defaults. Existing Vercel project settings, environment variables, region, concurrency limits, billing, deployment-to-commit mapping, logs and rollback history were not available through a Vercel connector. Do not infer them from the production URL. Fonts are fetched by next/font/google during build; build egress to Google must work or a separately approved local-font change is needed.

No Vercel setting, production alias, secret, or deployment was changed during this work. The local test harness replaces the entire Gateway base URL with loopback and uses placeholder authentication.

## Decisions

Preserve the Next.js / AI SDK / Gateway / Tailwind / shadcn architecture. Add controls at existing boundaries. Reuse the comparison-only safety correction already present on fix/scenario-safety-compare-signal. Do not add a database or authentication product without a product decision. Durable rate limiting, real model evaluation and production telemetry are explicit release gates.

## Bounded scenario clarification (local candidate, 2026-10-29)

The deterministic engine distinguishes answer relevance from sufficient reasoning evidence. Related short nouns/actions receive focused hypothetical clarification instead of a mismatch rejection. GuideState retains active scenario, latest answer, non-knowledge intent and clarification count; relevant evidence accumulates across turns, while repeated text adds no credit and cross-domain/injection detours are excluded. The current message/history protocol is retained for compatibility; this is not a server-persisted assessment record.

After two focused clarifications, the guide offers an explicit limited-evidence or skip exit. Another weak reply after that choice ends with insufficient evidence rather than repeating indefinitely. Numeric rubric calculation stays internal for weak evidence; an externally displayed numeric level requires scenario evidence and an explanatory hypothesis. The original rubric function is unchanged and remains heuristic, not certification or a general semantic correctness model.

No lab commands are executed. Scenario text explicitly frames hypothetical checks. Beginner self-report changes question complexity, never demonstrated skill. Recommendation adjustment reuses accumulated evidence and has dedicated feedback controls, rather than reopening experience collection. Provider prompts mirror the deterministic rule, but paid-model quality is a separate unverified gate.
