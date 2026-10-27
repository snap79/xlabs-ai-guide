import { acceptsOrigin, readChatBody } from "@/lib/chat-request";
import { betaContext, betaEnabled, betaResponse, cookieFromRequest } from "@/lib/beta-access";
import { BetaError } from "@/lib/beta-policy";
import { saveBetaFeedback } from "@/lib/beta-report";
import { updateBeta } from "@/lib/beta-store";
import { requestBudget, clientKey } from "@/lib/request-budget";

export async function POST(req: Request) {
  try {
    if (!betaEnabled()) return new Response(null, { status: 404 });
    if (!req.headers.get("origin") || !acceptsOrigin(req)) throw new BetaError(403, "Request origin rejected.");
    const { config, participant, store } = betaContext(cookieFromRequest(req));
    if (!requestBudget("feedback:" + participant + ":" + clientKey(req)).allowed) throw new BetaError(429, "Please try again later.");
    const body = await readChatBody(req);
    await updateBeta(store, config.campaign, state => saveBetaFeedback(state, participant, body, Date.now()));
    return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) { return betaResponse(error); }
}
