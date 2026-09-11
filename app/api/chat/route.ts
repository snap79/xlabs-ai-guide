import { convertToModelMessages, streamText, type UIMessage } from "ai";
import { DEFAULT_MODEL, SUPPORTED_MODELS } from "@/lib/constants";
import { gateway } from "@/lib/gateway";
import { deterministicGuideReply } from "@/lib/xlabs-guide-engine";
import { XLABS_GUIDE_SYSTEM_PROMPT } from "@/lib/xlabs-guide-prompt";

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
      "Cache-Control": "no-cache",
      "x-vercel-ai-ui-message-stream": "v1",
      "x-accel-buffering": "no",
    },
  });
}

export async function POST(req: Request) {
  const { messages, modelId = DEFAULT_MODEL }: { messages: UIMessage[]; modelId: string } = await req.json();
  if (!SUPPORTED_MODELS.includes(modelId)) {
    return Response.json({ error: `Model ${modelId} is not supported` }, { status: 400 });
  }

  const reply = deterministicGuideReply(messages);
  if (reply) return textStreamResponse(reply);

  const result = streamText({
    model: gateway(modelId),
    system: XLABS_GUIDE_SYSTEM_PROMPT,
    messages: convertToModelMessages(messages),
    providerOptions: { gateway: { models: ["google/gemini-3-flash", "anthropic/claude-haiku-4.5"] } },
    onError: (error) => console.error("Error while streaming.", error),
  });
  return result.toUIMessageStreamResponse();
}
