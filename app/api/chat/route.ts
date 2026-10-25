import { convertToModelMessages, streamText } from "ai";
import { DEFAULT_MODEL, SUPPORTED_MODELS } from "@/lib/constants";
import { gateway } from "@/lib/gateway";
import { deterministicGuideReply } from "@/lib/xlabs-guide-engine";
import { XLABS_GUIDE_SYSTEM_PROMPT } from "@/lib/xlabs-guide-prompt";
import { acceptsOrigin, readChatBody, RequestError, validateChatBody } from "@/lib/chat-request";
import { aiBudget, clientKey, requestBudget } from "@/lib/request-budget";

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
  // Never log transcripts, headers, IPs, provider errors, prompts, or credentials.
  const log = (event: string, fields: Record<string, unknown> = {}) =>
    console.info(JSON.stringify({ requestId, event, durationMs: Date.now() - started, ...fields }));
  try {
    if (!acceptsOrigin(req)) throw new RequestError(403, "Cross-origin request rejected.");
    const budget = requestBudget(clientKey(req));
    if (!budget.allowed) { log("rate_limited"); return limited(budget.retryAfter); }
    const { messages, modelId } = validateChatBody(await readChatBody(req), DEFAULT_MODEL, SUPPORTED_MODELS);
    if (req.signal.aborted) return new Response(null, { status: 499 });
    const reply = deterministicGuideReply(messages);
    if (reply) { log("deterministic"); return textStreamResponse(reply); }
    const paidBudget = aiBudget(clientKey(req));
    if (!paidBudget.allowed) { log("ai_rate_limited"); return limited(paidBudget.retryAfter); }
    // Offline verification must never reach a provider, even for unexpected inputs.
    if (process.env.XLABS_DISABLE_AI === "1") throw new RequestError(503, "AI assistance is temporarily unavailable.");
    const result = streamText({
      model: gateway(modelId),
      system: XLABS_GUIDE_SYSTEM_PROMPT,
      messages: convertToModelMessages(messages),
      maxOutputTokens: 1200,
      maxRetries: 0,
      abortSignal: AbortSignal.any([req.signal, AbortSignal.timeout(45000)]),
      providerOptions: { gateway: { models: ["google/gemini-3-flash", "anthropic/claude-haiku-4.5"] } },
      onFinish: ({ usage, finishReason }) => log("ai_finished", { modelId, finishReason, inputTokens: usage.inputTokens, outputTokens: usage.outputTokens, totalTokens: usage.totalTokens }),
      onAbort: () => log("ai_aborted", { modelId }),
      onError: () => log("ai_error", { modelId }),
    });
    return result.toUIMessageStreamResponse({
      headers: { "Cache-Control": "no-cache, no-store", "X-Request-Id": requestId },
      onError: () => "The guide could not respond. Please try again.",
    });
  } catch (error) {
    if (error instanceof RequestError) { log("request_rejected", { status: error.status }); return Response.json({ error: error.message }, { status: error.status }); }
    log(req.signal.aborted ? "request_aborted" : "request_failed");
    return Response.json({ error: "The guide could not respond. Please try again." }, { status: req.signal.aborted ? 499 : 503 });
  }
}
