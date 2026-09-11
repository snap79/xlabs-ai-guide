import { convertToModelMessages, streamText, type UIMessage } from "ai";
import { DEFAULT_MODEL, SUPPORTED_MODELS } from "@/lib/constants";
import { gateway } from "@/lib/gateway";
import { XLABS_GUIDE_SYSTEM_PROMPT } from "@/lib/xlabs-guide-prompt";

export const maxDuration = 60;

export async function POST(req: Request) {
  const {
    messages,
    modelId = DEFAULT_MODEL,
  }: { messages: UIMessage[]; modelId: string } = await req.json();

  if (!SUPPORTED_MODELS.includes(modelId)) {
    return new Response(
      JSON.stringify({ error: `Model ${modelId} is not supported` }),
      { status: 400, headers: { "Content-Type": "application/json" } },
    );
  }

  const result = streamText({
    model: gateway(modelId),
    system: XLABS_GUIDE_SYSTEM_PROMPT,
    messages: convertToModelMessages(messages),
    providerOptions: {
      gateway: {
        models: [
          "google/gemini-3-flash",
          "anthropic/claude-haiku-4.5",
        ],
      },
    },
    onError: (error) => {
      console.error("Error while streaming.", error);
    },
  });

  return result.toUIMessageStreamResponse();
}

