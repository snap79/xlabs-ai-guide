import { convertToModelMessages, streamText } from "ai";
import { DEFAULT_MODEL, SUPPORTED_MODELS } from "@/lib/constants";
import { gateway } from "@/lib/gateway";
import { deterministicGuideReply, PUBLIC_FALLBACK } from "@/lib/xlabs-guide-engine";
import { XLABS_GUIDE_SYSTEM_PROMPT } from "@/lib/xlabs-guide-prompt";
import { acceptsOrigin, readChatBody, RequestError, validateChatBody } from "@/lib/chat-request";
import { aiBudget, clientKey, requestBudget } from "@/lib/request-budget";
import { betaContext, betaEnabled, betaResponse, cookieFromRequest, localMockOnly } from "@/lib/beta-access";
import { BETA_POLICY, BetaError, conservativeInputAllowance, requireAssessment, releaseGeneration } from "@/lib/beta-policy";
import { updateBeta } from "@/lib/beta-store";
import { finishRecordedCall, recordDeterministic, recordRejection } from "@/lib/beta-report";
import { admitBetaAI } from "@/lib/beta-ai-admission";
import type { BetaCall } from "@/lib/beta-policy";

export const maxDuration = 60;

function textStreamResponse(text: string) {
  const id = `det-${crypto.randomUUID()}`;
  const events = [
    { type: "start" }, { type: "start-step" }, { type: "text-start", id },
    { type: "text-delta", id, delta: text }, { type: "text-end", id },
    { type: "finish-step" }, { type: "finish", finishReason: "stop" },
  ];
  const body = `${events.map((event) => `data: ${JSON.stringify(event)}\n\n`).join("")}data: [DONE]\n\n`;
  return new Response(body, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-store",
      "x-vercel-ai-ui-message-stream": "v1",
      "x-accel-buffering": "no",
    },
  });
}
function limited(retryAfter: number) {
  return Response.json({ error: "Too many requests. Please try again shortly." }, { status: 429, headers: { "Retry-After": String(retryAfter) } });
}
export async function POST(req: Request) {
  const requestId = crypto.randomUUID();
  const started = Date.now();
  let releasePilot: ((outcome: Exclude<BetaCall["outcome"], "admitted">, metrics?: { inputTokens?: unknown; outputTokens?: unknown; providerResponseId?: unknown; reportedModel?: unknown }) => Promise<void>) | undefined;
  let traceContext: { context: ReturnType<typeof betaContext>; assessmentId: string } | undefined;
  let firstTextMs: number | null = null;
  let admittedAt = 0;
  // Never log transcripts, headers, IPs, provider errors, prompts, or credentials.
  const log = (event: string, fields: Record<string, unknown> = {}) =>
    console.info(JSON.stringify({ requestId, event, durationMs: Date.now() - started, ...fields }));
  try {
    if (!acceptsOrigin(req)) throw new RequestError(403, "Cross-origin request rejected.");
    const budget = requestBudget(clientKey(req));
    if (!budget.allowed) { log("rate_limited"); return limited(budget.retryAfter); }
    const pilot = betaEnabled();
    // Authentication precedes payload processing, deterministic replies and provider admission.
    const context = pilot ? betaContext(cookieFromRequest(req)) : null;
    const body = await readChatBody(req);
    const { messages, modelId } = validateChatBody(body, DEFAULT_MODEL, pilot ? [BETA_POLICY.model] : SUPPORTED_MODELS);
    const assessmentId = (body as { assessmentId?: unknown })?.assessmentId;
    if (context) {
      if (typeof assessmentId !== "string" || !/^[a-f0-9-]{36}$/.test(assessmentId)) throw new BetaError(400, "Start a new assessment to continue.");
      await updateBeta(context.store, context.config.campaign, state => requireAssessment(state, context.participant, assessmentId, Date.now()));
      traceContext = { context, assessmentId };
    }
    if (req.signal.aborted) return new Response(null, { status: 499 });
    const reply = deterministicGuideReply(messages);
    if (reply) {
      if (traceContext) await updateBeta(context!.store, context!.config.campaign, state =>
        recordDeterministic(state, context!.participant, traceContext!.assessmentId, Date.now(), Date.now() - started));
      log("deterministic"); return textStreamResponse(reply);
    }
    // Public visitors never reach a paid model: unmatched turns get a friendly, local reply.
    if (!context && !localMockOnly()) { log("public_fallback"); return textStreamResponse(PUBLIC_FALLBACK); }
    const paidBudget = aiBudget(clientKey(req));
    if (!paidBudget.allowed) { log("ai_rate_limited"); return limited(paidBudget.retryAfter); }
    // Offline verification must never reach a provider, even for unexpected inputs.
    if (process.env.XLABS_DISABLE_AI === "1") throw new RequestError(503, "AI assistance is temporarily unavailable.");
    let outputLimit = 1200;
    if (context) {
      // Local text tokenization is not a provider billing guarantee. No paid rollout until reviewed.
      // A separate Preview-only, one-call QA approval is checked atomically below.
      const reservationId = requestId;
      admittedAt = Date.now();
      const input = conservativeInputAllowance({ system: XLABS_GUIDE_SYSTEM_PROMPT, messages: convertToModelMessages(messages) });
      const reservation = await updateBeta(context.store, context.config.campaign, state =>
        admitBetaAI(state, context.participant, assessmentId as string, reservationId, input, admittedAt));
      outputLimit = reservation.output;
      releasePilot = async (outcome, metrics = {}) => {
        try { await updateBeta(context.store, context.config.campaign, state => {
          finishRecordedCall(state, context.participant, assessmentId as string, reservationId, outcome, Date.now(), { ...metrics, firstTextMs });
          releaseGeneration(state, context.participant, reservationId);
        }); }
        catch { log("pilot_lease_release_failed"); } // Keep reservation; do not refund uncertain charges.
      };
    }
    const result = streamText({
      model: gateway(modelId),
      system: XLABS_GUIDE_SYSTEM_PROMPT,
      messages: convertToModelMessages(messages),
      maxOutputTokens: outputLimit,
      maxRetries: 0,
      abortSignal: AbortSignal.any([req.signal, AbortSignal.timeout(45000)]),
      // gpt-5-nano spends hidden reasoning tokens from the same output cap; keep reasoning minimal so the
      // capped allowance produces visible text instead of finishing empty.
      providerOptions: pilot ? { gateway: { models: [BETA_POLICY.model], only: ["openai"] }, openai: { reasoningEffort: "minimal" } } : { gateway: { models: ["google/gemini-3-flash", "anthropic/claude-haiku-4.5"] } },
      onChunk: ({ chunk }) => { if (admittedAt && firstTextMs === null && chunk.type === "text-delta") firstTextMs = Date.now() - admittedAt; },
      onFinish: async ({ usage, finishReason, response }) => { log("ai_finished", { modelId, finishReason, inputTokens: usage.inputTokens, outputTokens: usage.outputTokens, totalTokens: usage.totalTokens }); await releasePilot?.("finished", { inputTokens: usage.inputTokens, outputTokens: usage.outputTokens, providerResponseId: response.id, reportedModel: response.modelId }); },
      onAbort: async () => { log("ai_aborted", { modelId }); await releasePilot?.("aborted"); },
      onError: async () => { log("ai_error", { modelId }); await releasePilot?.("error"); },
    });
    return result.toUIMessageStreamResponse({
      sendReasoning: false,
      headers: { "Cache-Control": "no-cache, no-store", "X-Request-Id": requestId },
      onError: () => "The guide could not respond. Please try again.",
    });
  } catch (error) {
    await releasePilot?.(req.signal.aborted ? "aborted" : "error");
    if (traceContext) {
      const { context, assessmentId } = traceContext;
      try { await updateBeta(context.store, context.config.campaign, state => recordRejection(state, context.participant, assessmentId, Date.now(), error instanceof BetaError || error instanceof RequestError ? error.status : 503)); }
      catch { log("pilot_telemetry_write_failed"); }
    }
    if (error instanceof BetaError) { log("pilot_rejected", { status: error.status }); return betaResponse(error); }
    if (error instanceof RequestError) { log("request_rejected", { status: error.status }); return Response.json({ error: error.message }, { status: error.status }); }
    log(req.signal.aborted ? "request_aborted" : "request_failed");
    return Response.json({ error: "The guide could not respond. Please try again." }, { status: req.signal.aborted ? 499 : 503 });
  }
}
