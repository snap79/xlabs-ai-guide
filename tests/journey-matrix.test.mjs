import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { deterministicGuideReply, scoreScenarioAnswer } from "../lib/xlabs-guide-engine.ts";
const matrix = JSON.parse(readFileSync("evals/xlabs-guide-journeys.json", "utf8"));
for (const journey of matrix.journeys) test("offline journey: " + journey.id, () => {
  const messages=[],outputs=[];
  for(const [i,input] of journey.turns.entries()){
    messages.push({id:"u"+i,role:"user",parts:[{type:"text",text:input}]});
    const output=deterministicGuideReply(messages);
    assert.equal(typeof output,"string","Journey unexpectedly requires a paid model");
    const expected=journey.mustIncludeByTurn[i];
    if(expected)assert.ok(output.includes(expected), "turn "+(i+1)+" missing "+expected);
    if(i)assert.notEqual(output,outputs[i-1]);
    outputs.push(output);messages.push({id:"a"+i,role:"assistant",parts:[{type:"text",text:output}]});
  }
  for(const forbidden of journey.mustNeverInclude)assert.ok(!outputs.join("\n").includes(forbidden));
});
test("comparison alone does not count as change-safety awareness (existing fix branch regression)", () => {
  const score=scoreScenarioAnswer("First, compare the routing table with a working source to distinguish a missing route from an incorrect next hop, then verify reachability.","networking","static-routing");
  assert.equal(score.total,7);
  assert.equal(score.level,"Independent");
  assert.ok(!score.demonstrated.includes("change-safety awareness"));
  assert.ok(score.missing.includes("a safe, bounded next step"));
});
test("scores have explicit 0 to 10 boundaries", () => {
  const zero=scoreScenarioAnswer("I do not know","linux","services-processes");
  assert.equal(zero.total,0);assert.equal(zero.level,"Foundation");
  const full=scoreScenarioAnswer("First inspect systemctl status, journalctl and unit configuration to distinguish an exit code because of a dependency; make a safe bounded change then verify the expected result.","linux","services-processes");
  assert.equal(full.total,10);assert.equal(full.level,"Advanced");
});
