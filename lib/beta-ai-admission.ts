import { BetaError, reserveGeneration, type BetaLedger } from "./beta-policy.ts";

// Call inside the same durable CAS as the monetary reservation. QA approval is
// distinct from a verified invoice bound and never enables participant rollout.
export function admitBetaAI(state: BetaLedger, participant: string, assessment: string,
  request: string, input: number, now: number, env: NodeJS.ProcessEnv = process.env) {
  if (env.XLABS_DISABLE_AI === "1") throw new BetaError(503, "AI assistance is temporarily unavailable.");
  const invited = env.VERCEL_ENV === "preview" && env.XLABS_BETA_INVITED_AI === "syed-P1-reservation-v1" && participant === "P1";
  if (env.XLABS_BETA_COST_BOUND_VERIFIED !== "1" && !invited) {
    if (env.VERCEL_ENV !== "preview" || env.XLABS_BETA_QA_AI !== "one-call-P5" || participant !== "P5") {
      throw new BetaError(503, "Pilot AI cost verification is pending.");
    }
    const admissions = Object.values(state.assessments).filter(a => a.participant === "P5")
      .reduce((total, a) => total + Object.keys(a.trace?.calls ?? {}).length, 0);
    if (admissions !== 0) throw new BetaError(429, "The single QA AI request has been used.");
  }
  return reserveGeneration(state, participant, assessment, request, input, now);
}
