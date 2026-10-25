export default async function teardown() {
  try { await fetch("http://127.0.0.1:4010/shutdown", { signal: AbortSignal.timeout(3000) }); } catch { /* Startup failures have no server to stop. */ }
}
