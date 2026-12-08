import { BETA_POLICY, BetaError, createBetaTrace, requireAssessment, type BetaLedger, type BetaCall, type BetaFeedback } from "./beta-policy.ts";

const safeInteger = (value: unknown, max = 10000000): number | null =>
  Number.isSafeInteger(value) && Number(value) >= 0 && Number(value) <= max ? Number(value) : null;
const safeId = (value: unknown): string | null => typeof value === "string" && /^[A-Za-z0-9_./-]{1,128}$/.test(value) ? value : null;

export function recordDeterministic(state: BetaLedger, participant: string, id: string, now: number, duration: number) {
  const trace = requireAssessment(state, participant, id, now).trace ??= createBetaTrace(null);
  trace.deterministic++;
  const sample = safeInteger(duration, 3600000);
  if (trace.deterministicMs.length < 40 && sample !== null) trace.deterministicMs.push(sample);
}
export function recordRejection(state: BetaLedger, participant: string, id: string, now: number, status: number) {
  const trace = requireAssessment(state, participant, id, now).trace ??= createBetaTrace(null);
  const category = [400, 401, 403, 413, 415, 429, 499, 503].includes(status) ? String(status) : "other";
  trace.rejections[category] = (trace.rejections[category] ?? 0) + 1;
}
export function finishRecordedCall(state: BetaLedger, participant: string, assessment: string, request: string,
  outcome: Exclude<BetaCall["outcome"], "admitted">, now: number,
  metrics: { firstTextMs?: unknown; inputTokens?: unknown; outputTokens?: unknown; providerResponseId?: unknown; reportedModel?: unknown } = {}) {
  // A finish may arrive after expiry/stop. Record it without admitting any new work.
  const item = state.assessments[assessment];
  if (!item || item.participant !== participant) throw new BetaError(403, "Assessment access denied.");
  const call = item.trace?.calls[request];
  if (!call || call.outcome !== "admitted") return; // idempotent; late callbacks cannot double-count.
  call.outcome = outcome;
  call.durationMs = safeInteger(now - call.started, 3600000);
  call.firstTextMs = safeInteger(metrics.firstTextMs, call.durationMs ?? 3600000);
  call.inputTokens = safeInteger(metrics.inputTokens);
  call.outputTokens = safeInteger(metrics.outputTokens);
  call.providerResponseId = safeId(metrics.providerResponseId);
  call.reportedModel = safeId(metrics.reportedModel);
}

export function parseBetaFeedback(value: unknown) {
  const body = value as Record<string, unknown>;
  if (!body || typeof body !== "object" || Array.isArray(body) ||
    Object.keys(body).some(key => !["assessmentId", "step", "confirmed", "feedback"].includes(key)) ||
    typeof body.assessmentId !== "string" || !/^[a-f0-9-]{36}$/.test(body.assessmentId)) throw new BetaError(400, "Invalid pilot feedback.");
  const step = body.step;
  if (!Number.isInteger(step) || Number(step) < 1 || Number(step) > 5 ||
    (body.confirmed !== undefined && typeof body.confirmed !== "boolean") || (body.confirmed === true && step !== 5)) throw new BetaError(400, "Invalid pilot feedback.");
  let feedback: { ease: number; accuracy: number; usefulness: number; problem: "none" | "slow" | "error" | "unclear" | "wrong-result" } | undefined;
  if (body.feedback !== undefined) {
    const f = body.feedback as Record<string, unknown>;
    if (!f || typeof f !== "object" || Array.isArray(f) || Object.keys(f).some(key => !["ease", "accuracy", "usefulness", "problem"].includes(key)) ||
      ![f.ease, f.accuracy, f.usefulness].every(n => Number.isInteger(n) && Number(n) >= 1 && Number(n) <= 5) ||
      typeof f.problem !== "string" || !["none", "slow", "error", "unclear", "wrong-result"].includes(f.problem) || step !== 5) throw new BetaError(400, "Invalid pilot feedback.");
    feedback = { ease: Number(f.ease), accuracy: Number(f.accuracy), usefulness: Number(f.usefulness), problem: f.problem as BetaFeedback["problem"] };
  }
  return { assessmentId: body.assessmentId, step: Number(step), confirmed: body.confirmed === true, feedback };
}
export function saveBetaFeedback(state: BetaLedger, participant: string, value: unknown, now: number) {
  const body = parseBetaFeedback(value);
  const trace = requireAssessment(state, participant, body.assessmentId, now).trace ??= createBetaTrace(null);
  trace.highestStep = Math.max(trace.highestStep, body.step);
  if (body.confirmed && trace.confirmedAt === null) trace.confirmedAt = now;
  if (body.feedback) trace.feedback = { ...body.feedback, at: now };
}

function quantile(values: number[], proportion: number) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.max(0, Math.ceil(sorted.length * proportion) - 1)];
}
export function betaParticipantReport(state: BetaLedger, participant: string, now = Date.now()) {
  if (!/^P(?:[1-9]|10)$/.test(participant)) throw new BetaError(400, "Invalid participant.");
  const entries = Object.entries(state.assessments).filter(([, a]) => a.participant === participant);
  const calls = entries.flatMap(([, a]) => Object.values(a.trace?.calls ?? {}));
  const valid = (values: unknown[]) => values.map(n => safeInteger(n)).filter((n): n is number => n !== null);
  const first = valid(calls.map(c => c.firstTextMs)), duration = valid(calls.map(c => c.durationMs));
  const input = valid(calls.map(c => c.inputTokens)), output = valid(calls.map(c => c.outputTokens));
  const deterministicDuration = valid(entries.flatMap(([, a]) => a.trace?.deterministicMs ?? []));
  const missingUsage = calls.filter(c => safeInteger(c.inputTokens) === null || safeInteger(c.outputTokens) === null).length;
  const knownNano = (model: string | null) => typeof model === "string" && /^(openai\/)?gpt-5-nano(-\d{4}-\d{2}-\d{2})?$/.test(model);
  const unknownModel = calls.filter(c => !knownNano(c.reportedModel)).length;
  const rejected: Record<string, number> = {};
  for (const [, a] of entries) for (const [key, count] of Object.entries(a.trace?.rejections ?? {})) {
    if (/^(400|401|403|413|415|429|499|503|other)$/.test(key)) rejected[key] = (rejected[key] ?? 0) + (safeInteger(count) ?? 0);
  }
  const safeRating = (value: unknown) => { const n = safeInteger(value, 5); return n !== null && n >= 1 ? n : null; };
  return {
    participant, generatedAt: now, requestedModel: BETA_POLICY.model,
    assessmentsStarted: entries.length, clientConfirmed: entries.filter(([, a]) => a.trace?.confirmedAt != null).length,
    assessmentsWithoutTelemetry: entries.filter(([, a]) => !a.trace).length,
    deterministicResponses: entries.reduce((total, [, a]) => total + (safeInteger(a.trace?.deterministic) ?? 0), 0),
    providerAdmissions: calls.length, finished: calls.filter(c => c.outcome === "finished").length,
    observedProviderResponses: calls.filter(c => c.providerResponseId !== null || c.firstTextMs !== null).length,
    errors: calls.filter(c => c.outcome === "error").length, aborted: calls.filter(c => c.outcome === "aborted").length,
    unresolvedAdmissions: calls.filter(c => c.outcome === "admitted").length,
    requestsMissingUsage: missingUsage, requestsWithUnknownOrUnexpectedModel: unknownModel,
    reportedInputTokens: input.reduce((a, b) => a + b, 0), reportedOutputTokens: output.reduce((a, b) => a + b, 0),
    reservationUSD: entries.reduce((total, [, a]) => total + a.reserved, 0) / 1e9,
    estimatedModelUSDFromReportedTokens: missingUsage || unknownModel ? null : (input.reduce((a, b) => a + b, 0) * BETA_POLICY.inputPriceNano + output.reduce((a, b) => a + b, 0) * BETA_POLICY.outputPriceNano) / 1e9,
    billedUSD: null, billingStatus: "not_reconciled", // No invoice invented from a token estimate.
    firstTextMs: { samples: first.length, p50: quantile(first, .5), p95: quantile(first, .95) },
    providerDurationMs: { samples: duration.length, p50: quantile(duration, .5), p95: quantile(duration, .95) },
    deterministicDurationMs: { samples: deterministicDuration.length, p50: quantile(deterministicDuration, .5), p95: quantile(deterministicDuration, .95) },
    rejections: rejected,
    providerRecords: entries.flatMap(([assessmentId, a]) => Object.entries(a.trace?.calls ?? {}).map(([requestId, c]) => ({
      assessmentId, requestId: safeId(requestId), outcome: ["admitted", "finished", "error", "aborted"].includes(c.outcome) ? c.outcome : "unknown",
      providerResponseId: safeId(c.providerResponseId), reportedModel: safeId(c.reportedModel),
      inputTokens: safeInteger(c.inputTokens), outputTokens: safeInteger(c.outputTokens),
    }))),
    assessments: entries.map(([id, a]) => ({ id, startedAt: a.trace?.started ?? null,
      clientReportedHighestStep: a.trace?.highestStep ?? null, clientConfirmedAt: a.trace?.confirmedAt ?? null,
      feedback: a.trace?.feedback ? { ease: safeRating(a.trace.feedback.ease), accuracy: safeRating(a.trace.feedback.accuracy),
        usefulness: safeRating(a.trace.feedback.usefulness), problem: ["none", "slow", "error", "unclear", "wrong-result"].includes(a.trace.feedback.problem) ? a.trace.feedback.problem : "unknown" } : null,
    })),
    limitations: ["Client steps and ratings are self-reported, not independent quality verification.",
      "SDK token/model metadata is not a provider invoice or proof of billable attempts.",
      "Missing usage/unresolved admissions are unknown, never zero-cost claims.",
      "Telemetry storage failures can leave gaps; anonymous failures are not attributed to this participant."],
  };
}
