// Honor server backoff once; evaluations must not defeat production quotas.
export async function fetchForEval(url, options) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const response = await fetch(url, { ...options, signal: AbortSignal.timeout(60000) });
    if (response.status !== 429 || attempt === 1) return response;
    const seconds = Number(response.headers.get("retry-after"));
    await response.body?.cancel();
    const wait = Number.isFinite(seconds) ? Math.max(1, Math.min(60, seconds)) : 60;
    await new Promise(resolve => setTimeout(resolve, wait * 1000));
  }
}
