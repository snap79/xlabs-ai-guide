import { Tiktoken } from "js-tiktoken/lite";
import o200k from "js-tiktoken/ranks/o200k_base";
let encoder: Tiktoken | undefined;
// Integer nanodollars avoid floating-point budget rounding ($1 = 1e9).
export const BETA_POLICY = Object.freeze({
  model: "openai/gpt-5-nano", days: 7, testsPerDay: 3, startsPerMinute: 2,
  inputPerTest: 20000, outputPerTest: 4000, outputPerCall: 1200,
  budgetNano: 3000000000, testBudgetNano: 10000000,
  inputPriceNano: 50, outputPriceNano: 400, priceVersion: "nano-2026-10-27",
});

export class BetaError extends Error {
  status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}

export type BetaFeedback = { ease: number; accuracy: number; usefulness: number; problem: "none" | "slow" | "error" | "unclear" | "wrong-result"; at: number };
export type BetaCall = { started: number; outcome: "admitted" | "finished" | "error" | "aborted";
  firstTextMs: number | null; durationMs: number | null; inputTokens: number | null; outputTokens: number | null;
  providerResponseId: string | null; reportedModel: string | null };
export type BetaTrace = { started: number | null; highestStep: number; confirmedAt: number | null;
  deterministic: number; deterministicMs: number[]; rejections: Record<string, number>;
  calls: Record<string, BetaCall>; feedback?: BetaFeedback };
export const createBetaTrace = (started: number | null): BetaTrace => ({ started, highestStep: 1, confirmedAt: null,
  deterministic: 0, deterministicMs: [], rejections: {}, calls: {} });
function validTrace(trace: BetaTrace | undefined) {
  if (trace === undefined) return true; // Pre-telemetry ledgers remain readable; report marks gaps.
  const integer = (v: unknown) => Number.isSafeInteger(v) && Number(v) >= 0;
  const nullable = (v: unknown) => v === null || integer(v);
  const record = (v: unknown) => !!v && typeof v === "object" && !Array.isArray(v);
  if (!record(trace) || !nullable(trace.started) || !integer(trace.highestStep) || trace.highestStep < 1 || trace.highestStep > 5 ||
    !nullable(trace.confirmedAt) || !integer(trace.deterministic) || !Array.isArray(trace.deterministicMs) ||
    trace.deterministicMs.length > 40 || !trace.deterministicMs.every(integer) || !record(trace.rejections) ||
    !Object.values(trace.rejections).every(integer) || !record(trace.calls) || Object.keys(trace.calls).length > 20 ||
    !Object.values(trace.calls).every(c => c && integer(c.started) && ["admitted", "finished", "error", "aborted"].includes(c.outcome) &&
      [c.firstTextMs, c.durationMs, c.inputTokens, c.outputTokens].every(nullable) &&
      [c.providerResponseId, c.reportedModel].every(v => v === null || typeof v === "string" && v.length <= 128))) return false;
  const f = trace.feedback;
  return f === undefined || !!f && [f.ease, f.accuracy, f.usefulness].every(v => integer(v) && v >= 1 && v <= 5) &&
    ["none", "slow", "error", "unclear", "wrong-result"].includes(f.problem) && integer(f.at);
}
export type Assessment = { participant: string; input: number; output: number; reserved: number; trace?: BetaTrace };
export type BetaLedger = {
  version: 1; campaign: string; starts: number; ends: number; enabled: boolean;
  reserved: number; revoked: string[]; active: Record<string, { id: string; until: number }>;
  daily: Record<string, number>; minute: Record<string, number>;
  assessments: Record<string, Assessment>;
};
export function createBetaLedger(campaign: string, starts: number): BetaLedger {
  if (!/^[a-zA-Z0-9_-]{1,64}$/.test(campaign) || !Number.isSafeInteger(starts) || starts < 0) throw new BetaError(503, "Invalid pilot configuration.");
  return { version: 1, campaign, starts, ends: starts + BETA_POLICY.days * 86400000, enabled: true,
    reserved: 0, revoked: [], active: {}, daily: {}, minute: {}, assessments: {} };
}

export function checkLedger(value: unknown, campaign: string): BetaLedger {
  const state = value as BetaLedger;
  const integer = (n: unknown) => Number.isSafeInteger(n) && Number(n) >= 0;
  const record = (v: unknown) => typeof v === "object" && v !== null && !Array.isArray(v);
  if (!state || state.version !== 1 || state.campaign !== campaign || !integer(state.starts) ||
    state.ends !== state.starts + BETA_POLICY.days * 86400000 || typeof state.enabled !== "boolean" ||
    !integer(state.reserved) || state.reserved > BETA_POLICY.budgetNano || !Array.isArray(state.revoked) ||
    !state.revoked.every(id => typeof id === "string") ||
    !record(state.active) || !record(state.daily) || !record(state.minute) || !record(state.assessments) ||
    !Object.values(state.daily).every(integer) || !Object.values(state.minute).every(integer) ||
    !Object.values(state.assessments).every(a => a && /^P(?:[1-9]|10)$/.test(a.participant) && integer(a.input) &&
      a.input <= BETA_POLICY.inputPerTest && integer(a.output) && a.output <= BETA_POLICY.outputPerTest &&
      integer(a.reserved) && a.reserved <= BETA_POLICY.testBudgetNano && validTrace(a.trace)) ||
    !Object.values(state.active).every(a => a && typeof a.id === "string" && integer(a.until))) {
    throw new BetaError(503, "Pilot accounting is unavailable.");
  }
  return state;
}

export function requirePilotOpen(state: BetaLedger, participant: string, now: number) {
  if (!/^P(?:[1-9]|10)$/.test(participant) || state.revoked.includes(participant)) throw new BetaError(401, "Pilot access is unavailable.");
  if (!state.enabled || now < state.starts || now >= state.ends) throw new BetaError(403, "This pilot is closed.");
}

// Reservations are intentionally never refunded, including failures/cancellation/unknown usage.
// Counters represent conservative allowances, NOT an invoice or observed token usage.
export function beginAssessment(state: BetaLedger, participant: string, id: string, now: number) {
  requirePilotOpen(state, participant, now);
  if (!/^[a-f0-9-]{36}$/.test(id) || state.assessments[id]) throw new BetaError(400, "Invalid assessment.");
  const key = `${participant}:${Math.floor(now / 86400000)}`; // UTC day, documented in UI/runbook.
  if ((state.daily[key] ?? 0) >= BETA_POLICY.testsPerDay) throw new BetaError(429, "Daily assessment limit reached. Please return tomorrow (UTC).");
  state.daily[key] = (state.daily[key] ?? 0) + 1;
  state.assessments[id] = { participant, input: 0, output: 0, reserved: 0, trace: createBetaTrace(now) };
}

export function requireAssessment(state: BetaLedger, participant: string, id: string, now: number) {
  requirePilotOpen(state, participant, now);
  const assessment = state.assessments[id];
  if (!assessment || assessment.participant !== participant) throw new BetaError(403, "Start a new assessment to continue.");
  return assessment;
}

export function reserveGeneration(state: BetaLedger, participant: string, assessmentId: string, reservationId: string, input: number, now: number) {
  const assessment = requireAssessment(state, participant, assessmentId, now);
  if (!Number.isSafeInteger(input) || input <= 0 || input + assessment.input > BETA_POLICY.inputPerTest) throw new BetaError(429, "Assessment input allowance reached. Restart within your daily limit.");
  const active = state.active[participant];
  if (active && active.until > now) throw new BetaError(429, "One AI request at a time. Please wait.");
  const minute = `${participant}:${Math.floor(now / 60000)}`;
  if ((state.minute[minute] ?? 0) >= BETA_POLICY.startsPerMinute) throw new BetaError(429, "AI request limit reached. Please wait a minute.");
  const output = Math.min(BETA_POLICY.outputPerCall, BETA_POLICY.outputPerTest - assessment.output);
  const cost = input * BETA_POLICY.inputPriceNano + output * BETA_POLICY.outputPriceNano;
  if (output <= 0 || cost + assessment.reserved > BETA_POLICY.testBudgetNano || cost + state.reserved > BETA_POLICY.budgetNano) throw new BetaError(429, "Pilot AI allowance reached. No further paid requests will be started.");
  assessment.input += input; assessment.output += output; assessment.reserved += cost;
  state.reserved += cost; state.minute[minute] = (state.minute[minute] ?? 0) + 1;
  // 120s > server 60s / provider 45s deadline. Reservations survive even after lease expiry.
  state.active[participant] = { id: reservationId, until: now + 120000 };
  const trace = assessment.trace ??= createBetaTrace(null);
  trace.calls[reservationId] = { started: now, outcome: "admitted", firstTextMs: null, durationMs: null,
    inputTokens: null, outputTokens: null, providerResponseId: null, reportedModel: null };
  return { output, cost };
}

export function releaseGeneration(state: BetaLedger, participant: string, reservationId: string) {
  // A late finish cannot release a newer request's lease.
  if (state.active[participant]?.id === reservationId) delete state.active[participant];
}

export function conservativeInputAllowance(prompt: unknown) {
  // Local text encoding + a conservative template margin, NOT authoritative API billing.
  // Treat special-token-looking learner text as ordinary text; never interpret it as control.
  encoder ??= new Tiktoken(o200k);
  return encoder.encode(JSON.stringify(prompt), [], []).length + 4096;
}
