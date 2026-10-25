// Keep the server and HTTP clients in one process tree so local tests also work
// in sandbox environments with isolated loopback networking. Never uses paid AI.
import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
const baseUrl = "http://127.0.0.1:3000";
const statsUrl = "http://127.0.0.1:4010";
let serverOutput = "";
const server = spawn(process.execPath, ["scripts/test-server.mjs"], {
  env: { ...process.env, CI: "true" },
  stdio: ["ignore", "pipe", "pipe"],
});
server.stdout.on("data", chunk => { serverOutput += chunk; });
server.stderr.on("data", chunk => { serverOutput += chunk; });
let serverExit;
server.on("exit", code => { serverExit = code; });
async function run(command) {
  return new Promise((resolve, reject) => {
    // Commands are fixed repository scripts, never supplied by input.
    const child = spawn(command, { shell: true, stdio: "inherit", env: { ...process.env, CI: "true", XLABS_GUIDE_URL: baseUrl } });
    child.on("error", reject);
    child.on("exit", code => { console.log(command + " exit=" + code); resolve(code ?? 1); });
  });
}
try {
  let ready = false;
  for (let attempt = 0; attempt < 120; attempt++) {
    if (serverExit !== undefined) throw new Error("Local test server exited during startup.");
    try { ready = (await fetch(baseUrl, { signal: AbortSignal.timeout(1000) })).ok; } catch {}
    if (ready) break;
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  if (!ready) throw new Error("Local mock test server did not become ready.");
  const cases = await run("pnpm eval:all");
  const journeys = await run("pnpm eval:journeys");
  const stats = await (await fetch(statsUrl + "/stats")).json();
  console.log("Local mock provider calls during deterministic evaluations: " + stats.calls);
  if (cases || journeys || stats.calls !== 0) process.exitCode = 1;
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
} finally {
  try { await fetch(statsUrl + "/shutdown", { signal: AbortSignal.timeout(3000) }); } catch { server.kill(); }
  writeFileSync("docs/production-readiness/evidence/resumed-http-server.log", serverOutput);
}
