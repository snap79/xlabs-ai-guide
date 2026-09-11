import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const prompt = readFileSync("lib/xlabs-guide-prompt.ts", "utf8");
const chat = readFileSync("components/chat.tsx", "utf8");
const route = readFileSync("app/api/chat/route.ts", "utf8");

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

test("rejection requests focused feedback instead of inventing an alternative", () => {
  assert.match(prompt, /What feels off—the level, the connection to your goal, or the suggested starting point\?/);
  assert.match(prompt, /Never invent an alternative merely to satisfy the rejection/);
});

test("confirmation completes locally without another model request", () => {
  const handler = chat.match(/const handleConfirmRecommendation = \(\) => \{([\s\S]*?)\n  \};/)?.[1] ?? "";
  assert.match(handler, /setCompletedRecommendation\(recommendedItem\)/);
  assert.doesNotMatch(handler, /sendMessage|regenerate/);
  assert.match(chat, /\(completedRecommendation \|\| isOutOfCoverage\) && "hidden"/);
  assert.match(chat, /Recommendation confirmed/);
});

test("AI Gateway has two fallback models", () => {
  assert.match(route, /providerOptions:[\s\S]*gateway:[\s\S]*models:/);
  assert.match(route, /google\/gemini-3-flash/);
  assert.match(route, /anthropic\/claude-haiku-4\.5/);
});
