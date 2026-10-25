# XLabs — Product Engineering

## Codex Projects status

The available Codex tools can list projects, move chats into an existing project and organize sidebar sections, but do not expose project creation or naming. The requested dedicated project has NOT been created. No existing project was renamed or repurposed.

Single manual UI action: use Codex **Add project / New local project**, select the existing local checkout at C:\Users\faizo\Documents\Codex\2026-10-25\you-are-the-original-developer-of\work\xlabs, and name it **XLabs — Product Engineering**. The folder's Git origin is already https://github.com/snap79/vercel-ai-gateway-demo.git. The official projects guide describes adding local folders: https://learn.chatgpt.com/docs/projects.

Once the project exists, supported move_thread_to_project calls can associate the current engineering chat and confirmed relevant chats. Do not move broadly related Buildcamp learning chats wholesale.

## Existing context found

| Existing project/chat | Relevance / treatment |
| --- | --- |
| AI Engineering Buildcamp — XLabs | Existing learning project; preserve |
| XLabs AI Guide — Private Prototype | Existing product context; preserve and review selectively |
| XLabs AI Guide — User Test Template | Existing testing context; preserve |
| 02 — XLabs Capstone | Read recent context. Describes a possibly separate Streamlit/tool-agent capstone; do not mistake it for this Next.js repository |
| هيكل مشروع XLabs | Recent organization discussion found; no repository evidence in the latest turns |
| Prepare XLabs for production | Current engineering execution chat |

The available 50-chat listing is not an exhaustive search of all historical XLabs conversations. No chats were moved because the target project does not yet exist.

## Workstream board

| Workstream | Scope / durable home | Exit criteria |
| --- | --- | --- |
| 01 — Architecture & Documentation | architecture.md, product-journeys.md, AGENTS.md | Actual code described, ownership and boundaries explicit |
| 02 — Functional Testing & QA | testing-strategy.md, tests/, e2e/, test-results.md | Local suites green; live checks explicitly dispositioned |
| 03 — Security & AI Cost | production-readiness/audit.md | Request bounds, dependency findings, abuse and spend gates reviewed |
| 04 — Production Readiness | checklist.md, performance plan | Evidence meets capacity/operability targets |
| 05 — Release Management | release-gates.md, .github/workflows/quality.yml | Review, approved promotion, monitoring and rollback drill |
| 06 — Features & Improvements | Backlog below | Prioritized separately from launch blockers |

These are repository workstreams, not falsely claimed Codex UI subprojects. Do not create duplicate GitHub repositories or replace existing implementation.

## Post-launch backlog

1. Research context-aware scoring, negation and rubric calibration using labeled learner answers.
2. Centralize client/server transcript parsing and explicit UI state transitions after regression coverage.
3. Decide whether transcript export should include local confirmation and whether sessions need durable storage.
4. Verify additional catalog facts with a named product owner before expanding recommendations.
5. Add real Safari/WebKit and assistive-technology checks.
6. Evaluate unused legacy model selector and theme controls for intentional removal; do not expand product scope automatically.

## Repository discovery evidence

main is 3d6627ee9554d051b9658259a4a34adc932f42eb, authored 2026-09-14. Its latest work covers UI focus-to-competency mappings, retained scenarios and follow-up layout, and partial networking journeys. Another remote branch, fix/scenario-safety-compare-signal at d13aa7a9f58fe3c71cf2403e4cd47f902f9a030b, already removes comparison as independent safety evidence. That exact line change is reused here with behavioral coverage.

Both listed branches reported protected=false. Rulesets read returned a GitHub plan restriction (403); no upgrade was purchased and no settings changed. Workflow and deployment collection reads were rejected by the connector, so their remote execution/deployment history is unverified. The baseline source tree contained no .github workflow, docs/ or Vercel configuration file.

Windows Git credential-helper execution prevented a standard private clone. The GitHub connector retrieved 45 files; every blob, all reconstructed trees and the exact original commit were hash-verified. The resulting local checkout is shallow at the real remote main commit, not a synthetic replacement project or new GitHub repository. Historical commits and the other branch were inspected through GitHub. Fetch full history using an authenticated Git client when needed.
