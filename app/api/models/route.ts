import { gateway } from "@/lib/gateway";
import { NextResponse } from "next/server";
import { SUPPORTED_MODELS } from "@/lib/constants";

export async function GET() {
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
