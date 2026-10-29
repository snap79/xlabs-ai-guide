# Product journeys

## Five-step learner experience

| Step | View | Expected behavior |
| --- | --- | --- |
| 1 | Start Chat | Choose Kubernetes, Linux troubleshooting or Networking troubleshooting, or type a goal |
| 2 | Understand You | Capture experience and practice focus; selecting both sends one domain-specific profile message |
| 3 | Practical Check | Present one original competency scenario; retain original question, learner answer and later follow-up separately |
| 4 | AI Insight | Show strengths, growth areas and directional practical level after response completion |
| 5 | Your Recommended Start | Show a verified title, unverified catalog level, bounded rationale; confirm locally or request adjustment |

A completed recommendation hides the composer. Confirmation does not navigate to an external course, enroll anyone, save a server record or invoke a model. Restart stops the active request and clears browser conversation, profile, confirmation and copy status. Copy Transcript writes the introduction and conversation to the clipboard; success/failure is announced accessibly. Reloading the page loses this in-memory session.

## Domain and knowledge boundaries

Kubernetes supports pod failures, Services/networking, workloads/scheduling, probes/resources, storage and RBAC/cluster topics. Linux supports services/processes, performance, storage/filesystems, networking, permissions/users and packages/recovery. Networking supports application connectivity, ICMP, path tracing, static routing, OSPF, BGP, routing/forwarding, DNS, VLAN/switching and service/security controls. BGP/OSPF remain explicit opt-in focuses.

The verified catalog contains HUB 06 — Container & K8s Basics, HUB 07 — Kubernetes Interview, Troubleshooting – Broken Linux Environment and Troubleshooting – Broken Network Environment. The deterministic current recommendation map selects HUB 06, Broken Linux or Broken Network by domain. HUB 07 is a known title, not an automatic alternate recommendation. Levels, syllabi, prerequisites, exercises, duration, availability and learning outcomes are not verified and must not be invented.

Terraform has an explicit early exit without a fabricated recommendation. Other unknown goals may use the AI fallback; these were not validated against paid providers in this audit.

## Scenario and scoring rules

The first matching competency in the selected domain determines the scenario. Profile facts survive partial answers. An explicit domain switch resets discovery state. A generic affirmation cannot count as scenario evidence. A mismatched technology or irrelevant answer requests clarification. A tool-only answer receives one evidence-seeking follow-up, and relevant answers can accumulate across that follow-up. Skip produces a cautious recommendation with no demonstrated level.

The score sums five dimensions, each 0–2: evidence, action/sequence, hypothesis, change safety, validation. Evidence: 0 signals=0, 1–2=1, 3+=2. Action: sequence=2, otherwise action/evidence=1. Hypothesis: with 2+ evidence signals=2, otherwise hypothesis=1. Safety and validation are 0 or 2. Levels: 0–3 Foundation, 4–6 Developing, 7–8 Independent, 9–10 Advanced. Comparison alone does not establish safe change handling.

These matches can be gamed by wording and do not assess command execution. A high score is evidence in this scenario only, not a verified course level or certification. Negation and command context need further scoring research before high-stakes use.

## Errors and acceptance

Malformed, oversized or unsupported API input receives a controlled 4xx. A per-process quota rejection returns 429 and Retry-After. Gateway errors use generic copy and offer Retry. The first-token/progress state stays visible during scenario review, and incomplete assessment streaming must not enable confirmation. Cancellation reaches the provider where supported. Clipboard failure must not appear as success.

Existing matrices in evals/ remain the source of regression journeys. Tests must use actual preceding assistant replies, not invented ideal histories, when exercising a multi-turn journey.

## Short-answer recovery journey — 2026-10-29 local candidate

Within the practical-check step, a one-word related answer is a starting point, not a wrong answer or a complete assessment. The learner receives one focused question about the intended check; a repeated weak answer receives a simpler next question. After two clarifications, visible Continue with limited evidence and Skip scenario options prevent an endless loop. I’m not sure is also available and produces an explicit no-evidence explanation without treating it as demonstrated low skill. These clarification turns stay within step 3 of the existing five-step journey.

Results distinguish missing evidence from evidence of ability. Topic/tool names alone produce no 0/10 or Foundation judgment. Valid reasoning across multiple messages is retained, including when reviewing the fit of a recommendation. Review choices are Level, Connection to my goal and Suggested starting point; they preserve the verified-catalog boundary and do not fabricate an alternate item. Physical mobile keyboard acceptance and hosted candidate acceptance remain separate from local browser emulation.
