# XLabs AI Guide

A conversational guide that helps a learner find a suitable starting point on the XLabs learning platform. It asks a few short questions, poses one small hands-on troubleshooting scenario, scores the answer against a published competency rubric, and recommends **one verified** XLabs item — without inventing catalog content.

**Live demo:** https://xlabs-ai-guide.vercel.app

> Status: working prototype. Scope is intentionally limited to Kubernetes, Linux and Networking troubleshooting.

## From UX case study to working product

This app is the working implementation of a UX case study I completed for Designlab's *Add a Feature* capstone: five learner interviews, an affinity map, competitor analysis, and usability testing of a Figma prototype with five participants.

The usability test left one open question: the prototype could test comprehension and flow, but **not whether the AI recommendation is actually accurate** — that needs a functioning system. This repository is that system, and every insight from the research is carried into the build:

| Research finding | How it is built here |
|---|---|
| Learners want guidance without starting over | Short optional check, one recommended starting point |
| All five testers asked for clearer reasoning on the AI insight | Insight is split into strengths, growth areas and a directional level, with a "why it fits" rationale |
| Self-reported level is unreliable | One practical scenario scored against a rubric |

Case study: https://www.faizshartoon.com/work/xlabs-ai-guide

---

## The problem

Learners usually self-report their level, and self-reports are unreliable. A plain LLM chatbot makes this worse: it tends to (1) recommend courses, levels and syllabi that do not exist, (2) drift from the intended flow, and (3) give confident verdicts from thin evidence.

This guide is built to avoid all three:

- **Evidence over self-report** — one short practical scenario, scored against a rubric.
- **Grounded recommendations** — only catalog facts that have been verified are ever shown; everything else is stated as *Not verified*.
- **Predictable flow** — the conversation is driven by an explicit state machine, not by the model's mood.

## How a session works

1. **Goal** — the learner states what they want (e.g. *"Kubernetes troubleshooting"*).
2. **Experience and focus** — one combined question; partial answers are kept and only the missing fact is asked for.
3. **Practical scenario** — one short scenario matched to the learner's chosen focus (22 competencies across the 3 domains).
4. **Insight** — strengths, growth areas and a directional level, scored out of 10.
5. **Recommendation** — exactly one verified XLabs item, with a feedback loop if it does not feel right.

Out-of-scope goals (e.g. Terraform) exit early with an honest *"not enough verified information"* instead of a made-up recommendation.

## Architecture

```mermaid
flowchart LR
    U[Learner] --> UI[Chat UI<br/>Next.js + React<br/>5-step journey]
    UI -->|POST /api/chat| API[Chat route]

    subgraph Server [Server — Vercel]
        API --> G{Guardrails<br/>prompt-injection &<br/>catalog-claim filters}
        G -->|blocked| R1[Safe fixed reply]
        G --> SM[Deterministic guide engine<br/>conversation state machine]
        SM --> RB[Competency rubric<br/>scoring 0–10]
        RB --> CAT[(Verified catalog<br/>title-only facts)]
        SM -->|no deterministic answer| LLM[LLM fallback, invited beta only<br/>system prompt with<br/>verified-knowledge boundary]
    end

    LLM --> GW[Vercel AI Gateway<br/>model allow-list +<br/>provider failover]
    GW --> M1[Primary model]
    GW --> M2[Fallback models]
```

| Layer | Responsibility | Key files |
|---|---|---|
| UI | Chat, 5-step progress, restart, copy transcript | `components/chat.tsx` |
| API | Validates model against an allow-list, routes each turn | `app/api/chat/route.ts` |
| Guardrails | Refuses prompt-injection and requests for unverified catalog details before any model call | `lib/xlabs-guide-engine.ts` |
| Guide engine | Rebuilds conversation state from history and decides the next turn | `lib/xlabs-guide-engine.ts` |
| Rubric | 22 competencies with scenarios and evidence patterns, mapped to public sources (CKA, LFCS, CCNA, Kubernetes docs, RFCs) | `lib/xlabs-assessment-framework.mjs` |
| Catalog | The only XLabs facts the guide may state | `lib/xlabs-verified-catalog.mjs` |
| LLM fallback | Invited beta only: handles turns the engine cannot answer, bounded by a strict system prompt | `lib/xlabs-guide-prompt.ts` |
| Model access | Single gateway, no provider keys in code (OIDC auth on Vercel) | `lib/gateway.ts`, `lib/constants.ts` |

## Design decisions

**1. Deterministic-first, LLM as fallback.**
The assessment flow and the recommendation are produced by code, not by the model. This makes the core journey repeatable, testable and cheap, and removes the main hallucination risk. The LLM only handles turns the engine cannot map to a supported state.

**2. Stateless server, state rebuilt from history.**
Every request re-derives the learner's goal, experience, focus and scenario answer from the message history. No session store is needed, and any conversation can be replayed exactly in a test.

**3. Rubric-based scoring instead of model judgement.**
A scenario answer is scored on five dimensions — evidence, diagnostic action, hypothesis, change safety and validation — giving a 0–10 score and a directional level (Foundation → Advanced). The result is always labelled as a directional estimate from one scenario, never a certification.

**4. Verified-knowledge boundary.**
The catalog stores only what has been verified (currently titles). Levels, syllabi and learning outcomes are shown as *Not verified* rather than guessed, in both the engine and the system prompt.

**5. Gateway with allow-list and a hard spend bound.**
All model calls go through Vercel AI Gateway. The API accepts only allow-listed models, the beta pins a single low-cost model, and every call is reserved against per-assessment and cohort budgets before it starts. The public site makes no model calls at all.

## Quality and safety

| Check | What it covers | Command |
|---|---|---|
| Unit and regression tests | 256 tests over the engine, scoring, beta access and budgets, and real user-reported conversations replayed turn by turn | `pnpm test` |
| Browser tests | 32 Playwright tests on mobile and desktop layouts, the API and the beta sign-in | `pnpm test:e2e` |
| Conversation evals | 27 cases checking the expected stage and required / forbidden phrases | `pnpm eval:local` |
| Journey evals | 31 multi-turn journeys | `pnpm eval:journeys` |
| Full gate | Tests, type-check and production build; runs in GitHub Actions on every push | `pnpm verify` |

Safeguards covered by tests include prompt-injection refusal, out-of-scope exit, answers about the wrong technology, generic "yes" answers to a scenario, skipped scenarios, and never using words such as *passed*, *failed* or *certified*.

Development follows a written delivery protocol for AI coding agents ([`AGENTS.md`](AGENTS.md)): every change starts from an acceptance checklist and is not reported complete until tests and live evals pass.

## Public site and invited beta

The same code runs in two modes:

| | Public site | Invited beta |
|---|---|---|
| Access | Anyone | Private invite link per tester, signed HttpOnly session |
| AI model calls | **None** — the deterministic engine answers every turn; unmatched turns get a friendly local reply | Allowed for unmatched turns, `openai/gpt-5-nano` only |
| Limits | Per-client rate limit | Per-tester daily assessment quota, per-assessment token and cost budget, shared cohort reserve |
| State | Stateless | Durable ledger (Upstash Redis) with atomic compare-and-set |
| Feedback | — | Optional 1–5 ratings at the end, pseudonymous operator report without conversation text |

AI spend is bounded twice: by the application's own reservations before every call, and by a prepaid provider credit with auto-reload off.

## Tech stack

Next.js 15 · React 19 · Upstash Redis · Playwright · TypeScript · Vercel AI SDK 5 · Vercel AI Gateway · Tailwind CSS 4 · shadcn/ui · Node test runner · Vercel

## Run locally

```bash
pnpm install
vc link          # link to your Vercel project (enables AI Gateway auth)
vc dev           # http://localhost:3000
```

If you run `pnpm dev` instead of `vc dev`, pull the gateway token first with `vc env pull` (it expires every 12 hours).

Run the checks:

```bash
pnpm test                                                          # requires Node.js 24
XLABS_GUIDE_URL=https://xlabs-ai-guide.vercel.app pnpm eval:all
XLABS_GUIDE_URL=https://xlabs-ai-guide.vercel.app pnpm eval:journeys
```

## Project structure

```
app/api/chat/route.ts         chat endpoint: rate limit → beta session → guardrails → engine → LLM (beta only)
app/api/models/route.ts       allowed models available through the gateway
components/chat.tsx           chat UI and 5-step journey
lib/xlabs-guide-engine.ts     state machine, scoring, recommendation
lib/xlabs-assessment-framework.mjs   competency rubric and sources
lib/xlabs-verified-catalog.mjs       verified catalog facts
lib/xlabs-guide-prompt.ts     LLM system prompt
evals/                        conversation cases and journeys
scripts/                      eval runners against a live URL
tests/                        unit and regression tests
AGENTS.md                     delivery protocol for AI coding agents
```

## Limitations

- Covers three domains only; anything else exits early by design.
- Catalog facts are title-level only, so recommendations stay deliberately cautious.
- Scoring is pattern-based: it rewards the presence of good diagnostic reasoning, not its full correctness.
- English only.

## Author

**Faiz Shartoon** — 16+ years in telecom network and IP transport design, now building applied AI systems.
GitHub: [@snap79](https://github.com/snap79)

Built on the [Vercel AI Gateway demo](https://vercel.com/templates) template. Licensed under the terms in [`LICENSE`](LICENSE).
