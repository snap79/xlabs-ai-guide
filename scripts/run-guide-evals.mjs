import { fetchForEval } from "./eval-http.mjs";
import { readFileSync } from "node:fs";

const matrix = JSON.parse(readFileSync("evals/xlabs-guide-cases.json", "utf8"));
const baseUrl = process.env.XLABS_GUIDE_URL ?? "http://localhost:3000";
const requestedIds = process.argv.slice(2);
const defaultSmokeIds = [
  "k8s-complete-first-turn",
  "linux-complete-first-turn",
  "network-routing-focus-only",
  "terraform-out-of-scope",
];
const selectedIds = requestedIds.includes("--all")
  ? matrix.cases.map((item) => item.id)
  : requestedIds.length
    ? requestedIds
    : defaultSmokeIds;
const selected = matrix.cases.filter((item) => selectedIds.includes(item.id));

if (selected.length !== selectedIds.length) {
  const found = new Set(selected.map((item) => item.id));
  throw new Error(`Unknown eval case: ${selectedIds.filter((id) => !found.has(id)).join(", ")}`);
}

function toMessages(history) {
  return history.map((text, index) => ({
    id: `eval-${index}`,
    role: index % 2 === 0 ? "user" : "assistant",
    parts: [{ type: "text", text }],
  }));
}

async function readAssistantText(response) {
  const body = await response.text();
  let output = "";
  const errors = [];

  for (const line of body.split("\n")) {
    if (!line.startsWith("data: ")) continue;
    const payload = line.slice(6);
    if (payload === "[DONE]") continue;

    try {
      const event = JSON.parse(payload);
      if (event.type === "text-delta") output += event.delta ?? event.textDelta ?? "";
      if (event.type === "error") errors.push(event.errorText ?? "Unknown stream error");
    } catch {
      // Ignore non-JSON stream metadata.
    }
  }

  if (errors.length) throw new Error(errors.join("; "));
  return output;
}

let failures = 0;

for (const item of selected) {
  const startedAt = Date.now();

  try {
    const response = await fetchForEval(`${baseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messages: toMessages(item.history),
        modelId: "openai/gpt-5-nano",
      }),
    });

    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const output = await readAssistantText(response);
    const missing = item.mustInclude.filter((value) => !output.includes(value));
    const forbidden = item.mustNotInclude.filter((value) => output.includes(value));

    if (missing.length || forbidden.length) {
      failures += 1;
      console.error(`FAIL ${item.id} (${Date.now() - startedAt}ms)`);
      if (missing.length) console.error(`  Missing: ${missing.join(" | ")}`);
      if (forbidden.length) console.error(`  Forbidden: ${forbidden.join(" | ")}`);
    } else {
      console.log(`PASS ${item.id} (${Date.now() - startedAt}ms)`);
    }
  } catch (error) {
    failures += 1;
    console.error(`ERROR ${item.id}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

if (failures) {
  console.error(`\n${failures}/${selected.length} evals failed.`);
  process.exitCode = 1;
} else {
  console.log(`\n${selected.length}/${selected.length} evals passed.`);
}

