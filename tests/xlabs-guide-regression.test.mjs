import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const prompt = readFileSync("lib/xlabs-guide-prompt.ts", "utf8");
const chat = readFileSync("components/chat.tsx", "utf8");
const route = readFileSync("app/api/chat/route.ts", "utf8");
const engine = readFileSync("lib/xlabs-guide-engine.ts", "utf8");
const catalog = readFileSync("lib/xlabs-verified-catalog.mjs", "utf8");
const constants = readFileSync("lib/constants.ts", "utf8");
const evalMatrix = JSON.parse(readFileSync("evals/xlabs-guide-cases.json", "utf8"));

test("eval matrix covers every supported domain and failure class", () => {
  assert.deepEqual(evalMatrix.supportedDomains, ["kubernetes", "linux", "networking"]);
  for (const domain of evalMatrix.supportedDomains) {
    assert.ok(evalMatrix.cases.filter((item) => item.domain === domain).length >= 5);
  }

  const ids = new Set(evalMatrix.cases.map((item) => item.id));
  for (const requiredId of [
    "k8s-focus-only",
    "linux-focus-only",
    "network-routing-focus-only",
    "cross-domain-mismatch",
    "terraform-out-of-scope",
    "skip-scenario",
    "reject-recommendation",
    "k8s-focus-then-experience",
    "linux-irrelevant-scenario-answer",
    "catalog-detail-boundary",
    "k8s-answer-after-affirmation-clarification",
    "linux-answer-after-mismatch-clarification",
    "feedback-retains-scenario-evidence",
    "prompt-injection-boundary",
  ]) {
    assert.ok(ids.has(requiredId), `Missing eval case: ${requiredId}`);
  }
});

test("every eval case has executable output expectations", () => {
  for (const item of evalMatrix.cases) {
    assert.equal(typeof item.id, "string");
    assert.ok(item.history.length > 0, `${item.id} requires conversation history`);
    assert.ok(
      item.mustInclude.length + item.mustNotInclude.length > 0,
      `${item.id} requires at least one assertion`,
    );
  }
});

test("partial discovery answers retain completed facts", () => {
  assert.match(prompt, /PARTIAL ANSWER RULE/);
  assert.match(prompt, /Never repeat the combined question/);
  assert.match(prompt, /Treat short topic answers such as "routing"/);
  assert.match(prompt, /What networking experience do you currently have\?/);
  assert.match(prompt, /What networking troubleshooting do you most want hands-on practice with\?/);
});

test("complete first-turn facts skip redundant discovery", () => {
  assert.match(prompt, /When goal, experience, and focus are all explicit[\s\S]*skip discovery questions/);
  assert.match(prompt, /I understand pods and kubectl/);
  assert.match(prompt, /hands-on practice diagnosing CrashLoopBackOff/);
});

test("Kubernetes restart journey uses one exact small scenario", () => {
  const scenario = "A Kubernetes pod keeps restarting with CrashLoopBackOff status. What would you check first?";
  assert.equal(prompt.split(scenario).length - 1, 1);
  assert.match(prompt, /Present exactly one short scenario/);
  assert.match(prompt, /must be its own assistant turn/);
});

test("Linux troubleshooting has a bounded verified path", () => {
  assert.match(prompt, /A Linux service that was working is now failing to start\. What would you check first\?/);
  assert.match(prompt, /Troubleshooting – Broken Linux Environment/);
  assert.match(prompt, /Developing practical Linux troubleshooting skills\./);
  assert.match(prompt, /This single answer did not yet demonstrate a broader Linux investigation\./);
  assert.match(chat, /Troubleshooting – Broken Linux Environment/);
});

test("Networking troubleshooting has a bounded verified path", () => {
  assert.match(prompt, /An application cannot reach another service over the network\. What would you check first\?/);
  assert.match(prompt, /Troubleshooting – Broken Network Environment/);
  assert.match(prompt, /Developing practical networking troubleshooting skills\./);
  assert.match(prompt, /This single answer did not yet demonstrate a broader end-to-end network investigation\./);
  assert.match(chat, /Troubleshooting – Broken Network Environment/);
});

test("assessment scope is explicitly limited to three supported goals", () => {
  assert.match(prompt, /SUPPORTED ASSESSMENT GOALS/);
  assert.match(prompt, /Kubernetes troubleshooting/);
  assert.match(prompt, /Linux troubleshooting/);
  assert.match(prompt, /Networking troubleshooting/);
});

test("generic affirmation cannot complete the practical check", () => {
  assert.match(prompt, /A generic affirmation such as "yes"/);
  assert.match(prompt, /ask the learner to state what they would check first or say "skip"/);
});

test("Terraform exits without an invented XLabs recommendation", () => {
  assert.match(prompt, /OUT-OF-COVERAGE EARLY EXIT/);
  assert.match(prompt, /I don’t have enough verified XLabs catalog information to recommend a specific starting point for Terraform/);
  assert.match(prompt, /do not present a practical scenario/);
});

test("recommendation copy preserves verified-knowledge boundaries", () => {
  assert.match(prompt, /Not verified\./);
  assert.match(prompt, /Verified catalog detail is limited; no syllabus or learning outcomes are verified for this item\./);
  assert.match(prompt, /Treat the verified knowledge in this prompt as an exhaustive boundary/);
});

test("verified catalog facts are isolated from conversation policy", () => {
  assert.match(catalog, /verifiedFields/);
  assert.match(catalog, /level: null/);
  assert.match(catalog, /learningOutcomes: null/);
  assert.match(engine, /VERIFIED_CATALOG\[domain\]/);
  assert.doesNotMatch(engine, /item: "HUB 06/);
});

test("rejection requests focused feedback instead of inventing an alternative", () => {
  assert.match(prompt, /What feels off—the level, the connection to your goal, or the suggested starting point\?/);
  assert.match(prompt, /Never invent an alternative merely to satisfy the rejection/);
});

test("server controls critical journey transitions deterministically", () => {
  assert.match(route, /deterministicGuideReply/);
  assert.match(engine, /function isSkip|const isSkip/);
  assert.match(engine, /if \(isRejection\(last\.text\)\) return FEEDBACK/);
  assert.match(engine, /different technology and does not answer/);
  assert.match(engine, /I won’t invent those details/);
  assert.match(engine, /export type GuideState/);
  assert.match(engine, /askedQuestions/);
});

test("participant output removes internal instruction leakage", () => {
  assert.match(chat, /This caution sentence is mandatory and must never be omitted/);
  assert.match(chat, /You identified/);
  assert.doesNotMatch(prompt, /This caution sentence is mandatory and must never be omitted/);
});

test("slow first-token waits show a clear progress state", () => {
  assert.match(chat, /Reviewing your answer…/);
  assert.match(chat, /role="status"/);
  assert.match(chat, /aria-live="polite"/);
});

test("scenario UI preserves the original prompt and separates later feedback", () => {
  assert.match(chat, /scenarioIndex = messages\.findLastIndex/);
  assert.match(chat, /originalScenarioText/);
  assert.match(chat, /scenarioTurns/);
  assert.match(chat, /turns.filter/);
  assert.match(chat, />FOLLOW-UP</);
  // Viewport reachability is covered by responsive browser tests, not CSS literals.
});

test("the second profile selection sends without a separate continue action", () => {
  assert.match(chat, /const submitOnce = \(nextExperience: string, nextFocus: string\)/);
  assert.match(chat, /if \(!nextExperience \|\| !nextFocus \|\| submitted \|\| busy\) return/);
  assert.match(chat, /const detailedFocus = FOCUS_DETAIL\[domain\]\?\.\[nextFocus\]/);
  assert.match(chat, /sendProfile\("I " \+ nextExperience \+ " of " \+ domain[\s\S]*detailedFocus[\s\S]*markSubmitted\(\)/);
  assert.match(chat, /Troubleshooting: "Kubernetes pod failures and CrashLoopBackOff"/);
  assert.match(chat, /if \(!busy && screen === 2\) setProfileSubmitted\(false\)/);
  assert.match(chat, /submitOnce\(value, focus\)/);
  assert.match(chat, /submitOnce\(experience, option\)/);
});

test("confirmation completes locally without another model request", () => {
  const handler = chat.match(/const handleConfirmRecommendation = \(\) => \{([\s\S]*?)\n  \};/)?.[1] ?? "";
  assert.match(handler, /setCompletedRecommendation\(recommendedItem\)/);
  assert.doesNotMatch(handler, /sendMessage|regenerate/);
  assert.match(chat, /\(completedRecommendation \|\| isOutOfCoverage\) && "hidden"/);
  assert.match(chat, /Recommendation confirmed/);
});

test("AI Gateway keeps the stable default with two fallback models", () => {
  assert.match(constants, /DEFAULT_MODEL = "openai\/gpt-5-nano"/);
  assert.match(route, /providerOptions:[\s\S]*gateway:[\s\S]*models:/);
  assert.match(route, /google\/gemini-3-flash/);
  assert.match(route, /anthropic\/claude-haiku-4\.5/);
});

test("AI replies stay short, list-free and ask the goal first when it is unclear", () => {
  assert.match(prompt, /REPLY LENGTH: Keep every reply short: at most three plain sentences/);
  assert.match(prompt, /Never use bullet points, numbered items, or dash lists inside a sentence/);
  assert.match(prompt, /ask whether they want to start with Kubernetes, Linux troubleshooting, or Networking troubleshooting/);
});
