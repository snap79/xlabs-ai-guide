import { acceptsOrigin } from "@/lib/chat-request";
import { betaContext, betaEnabled, betaResponse, cookieFromRequest } from "@/lib/beta-access";
import { beginAssessment, BetaError } from "@/lib/beta-policy";
import { updateBeta } from "@/lib/beta-store";

export async function POST(req: Request) {
  try {
    if (!betaEnabled()) return new Response(null, { status: 404 });
    if (!req.headers.get("origin") || !acceptsOrigin(req)) throw new BetaError(403, "Request origin rejected.");
    const { config, participant, store } = betaContext(cookieFromRequest(req));
    const id = crypto.randomUUID();
    await updateBeta(store, config.campaign, state => beginAssessment(state, participant, id, Date.now()));
    return Response.json({ assessmentId: id }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) { return betaResponse(error); }
}
