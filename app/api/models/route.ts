import { gateway } from "@/lib/gateway";
import { NextResponse } from "next/server";
import { SUPPORTED_MODELS } from "@/lib/constants";
import { betaContext, betaEnabled, betaResponse, cookieFromRequest } from "@/lib/beta-access";
import { BETA_POLICY, requirePilotOpen } from "@/lib/beta-policy";
import { updateBeta } from "@/lib/beta-store";

export async function GET(req: Request) {
  if (betaEnabled()) {
    try {
      const { config, participant, store } = betaContext(cookieFromRequest(req));
      await updateBeta(store, config.campaign, state => requirePilotOpen(state, participant, Date.now()));
      return Response.json({ models: [{ id: BETA_POLICY.model, name: "GPT-5 nano" }] }, { headers: { "Cache-Control": "no-store" } });
    } catch (error) { return betaResponse(error); }
  }
  try {
    const allModels = await gateway.getAvailableModels();
    return NextResponse.json({
      models: allModels.models.filter((model) => SUPPORTED_MODELS.includes(model.id)),
    }, { headers: { "Cache-Control": "private, max-age=60" } });
  } catch {
    console.info(JSON.stringify({ event: "model_catalog_unavailable" }));
    return NextResponse.json({ error: "Model catalog is temporarily unavailable." }, { status: 503 });
  }
}
