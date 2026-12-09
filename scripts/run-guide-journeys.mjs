import { fetchForEval } from "./eval-http.mjs";
import { readFileSync } from "node:fs";

const matrix = JSON.parse(readFileSync("evals/xlabs-guide-journeys.json", "utf8"));
const baseUrl = process.env.XLABS_GUIDE_URL ?? "http://localhost:3000";

async function assistantReply(messages) {
  const response = await fetchForEval(`${baseUrl}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages, modelId: "openai/gpt-5-nano" }),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}: ${await response.text()}`);
  const body = await response.text();
  let output = "";
  for (const line of body.split("\n")) {
    if (!line.startsWith("data: ") || line === "data: [DONE]") continue;
    const event = JSON.parse(line.slice(6));
    if (event.type === "text-delta") output += event.delta ?? event.textDelta ?? "";
    if (event.type === "error") throw new Error(event.errorText ?? "Stream error");
  }
  return output;
}

let failures = 0;
for (const journey of matrix.journeys) {
  const messages = [];
  const outputs = [];
  try {
    for (const [index, input] of journey.turns.entries()) {
      messages.push({ id: `${journey.id}-u-${index}`, role: "user", parts: [{ type: "text", text: input }] });
      const output = await assistantReply(messages);
      outputs.push(output);
      messages.push({ id: `${journey.id}-a-${index}`, role: "assistant", parts: [{ type: "text", text: output }] });
      const expected = journey.mustIncludeByTurn[index];
      if (expected && !output.includes(expected)) throw new Error(`turn ${index + 1} missing: ${expected}\nOutput: ${output}`);
      if (index && output === outputs[index - 1]) throw new Error(`turn ${index + 1} repeated the previous response exactly`);
    }
    const transcript = outputs.join("\n");
    for (const forbidden of journey.mustNeverInclude) if (transcript.includes(forbidden)) throw new Error(`forbidden output: ${forbidden}`);
    console.log(`PASS ${journey.id}`);
  } catch (error) {
    failures += 1;
    console.error(`FAIL ${journey.id}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

if (failures) {
  console.error(`\n${failures}/${matrix.journeys.length} journeys failed.`);
  process.exitCode = 1;
} else {
  console.log(`\n${matrix.journeys.length}/${matrix.journeys.length} journeys passed.`);
}
