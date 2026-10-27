import { cookies } from "next/headers";
import { acceptsOrigin, readChatBody } from "@/lib/chat-request";
import { betaConfig, betaEnabled, betaResponse, BETA_COOKIE, participantForCode, signBetaSession } from "@/lib/beta-access";
import { BetaError, requirePilotOpen } from "@/lib/beta-policy";
import { redisBetaStore, updateBeta } from "@/lib/beta-store";
import { requestBudget, clientKey } from "@/lib/request-budget";

export async function POST(req: Request) {
  try {
    if (!betaEnabled()) return new Response(null, { status: 404 });
    if (!req.headers.get("origin") || !acceptsOrigin(req)) throw new BetaError(403, "Request origin rejected.");
    if (!requestBudget("login:" + clientKey(req)).allowed) throw new BetaError(429, "Please try again later.");
    const config = betaConfig();
    const body = await readChatBody(req) as { code?: unknown };
    const participant = participantForCode(body?.code, config);
    const store = redisBetaStore(config.url, config.token, config.campaign);
    const expires = await updateBeta(store, config.campaign, state => {
      requirePilotOpen(state, participant.id, Date.now());
      return Math.min(state.ends, Date.now() + 86400000);
    });
    (await cookies()).set(BETA_COOKIE, signBetaSession(participant, config, expires), {
      httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", expires: new Date(expires),
    });
    return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) { return betaResponse(error); }
}
