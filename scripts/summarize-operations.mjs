// Reads JSONL from stdin. Never emits source records, arbitrary fields or errors.
import { pathToFileURL } from 'node:url';
import { createInterface } from 'node:readline';

const events = new Set(['deterministic', 'rate_limited', 'ai_rate_limited', 'ai_finished', 'ai_aborted', 'ai_error', 'request_rejected', 'request_aborted', 'request_failed']);
export function createOperationsSummary() {
  const counts = Object.fromEntries([...events].map(event => [event, 0]));
  let ignored = 0, inputTokens = 0, outputTokens = 0;
  const tokenCount = value => Number.isSafeInteger(value) && value >= 0 && value <= 10000000 ? value : 0;
  return {
    add(line) {
      try {
        const record = JSON.parse(line);
        if (!record || !events.has(record.event)) { ignored++; return; }
        counts[record.event]++;
        if (record.event === 'ai_finished') {
          inputTokens += tokenCount(record.inputTokens);
          outputTokens += tokenCount(record.outputTokens);
        }
      } catch { ignored++; }
    },
    result() {
      return { counts: { ...counts }, ignored, inputTokens, outputTokens,
        alertCandidates: {
          providerFailure: counts.ai_error > 0 || counts.request_failed > 0,
          quotaPressure: counts.rate_limited > 0 || counts.ai_rate_limited > 0,
        },
        limitations: 'Event counts, not unique requests; no delivery guarantee, dashboard, billing attribution or alert delivery.' };
    },
  };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const summary = createOperationsSummary();
  const lines = createInterface({ input: process.stdin, crlfDelay: Infinity });
  for await (const line of lines) summary.add(line);
  console.log(JSON.stringify(summary.result()));
}
