import { BetaError, reserveGeneration, type BetaLedger } from "./beta-policy.ts";

// Call inside the same durable CAS as the monetary reservation.
// AI is admitted only for the invited cohort on Preview, and only after the operator
// has recorded a provider hard cap (prepaid credit, auto-reload off) by setting
// XLABS_BETA_COST_BOUND_VERIFIED=1. Production never admits AI.
export function admitBetaAI(state: BetaLedger, participant: string, assessment: string,
  request: string, input: number, now: number, env: NodeJS.ProcessEnv = process.env) {
  if (env.XLABS_DISABLE_AI === "1") throw new BetaError(503, "AI assistance is temporarily unavailable.");
  if (env.VERCEL_ENV !== "preview" || env.XLABS_BETA_COST_BOUND_VERIFIED !== "1") {
    throw new BetaError(503, "Pilot AI cost verification is pending.");
  }
  return reserveGeneration(state, participant, assessment, request, input, now);
}
