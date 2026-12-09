import type { UIMessage } from "ai";

export const REQUEST_LIMITS = { bytes: 131072, messages: 80, parts: 16, text: 8000, totalText: 48000 } as const;
export class RequestError extends Error {
  status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}
const object = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

export function validateChatBody(value: unknown, defaultModel: string, supportedModels: readonly string[]) {
  if (!object(value)) throw new RequestError(400, "Invalid chat request.");
  const modelId = value.modelId === undefined ? defaultModel : value.modelId;
  if (typeof modelId !== "string" || !supportedModels.includes(modelId)) throw new RequestError(400, "Unsupported model.");
  if (!Array.isArray(value.messages) || !value.messages.length || value.messages.length > REQUEST_LIMITS.messages) throw new RequestError(400, "Invalid message history.");
  let total = 0;
  const ids = new Set<string>();
  const messages: UIMessage[] = value.messages.map((message: unknown) => {
    if (!object(message) || !["user", "assistant"].includes(String(message.role)) || typeof message.id !== "string" || !message.id || message.id.length > 128 || ids.has(message.id)) throw new RequestError(400, "Invalid message.");
    ids.add(message.id);
    if (!Array.isArray(message.parts) || !message.parts.length || message.parts.length > REQUEST_LIMITS.parts) throw new RequestError(400, "Invalid message parts.");
    const parts: { type: "text"; text: string }[] = [];
    for (const part of message.parts) {
      if (!object(part)) throw new RequestError(400, "Invalid message part.");
      // Assistant history may carry stream metadata parts (step boundaries, reasoning); only text is kept.
      if (message.role === "assistant" && (part.type === "step-start" || part.type === "reasoning")) continue;
      if (part.type !== "text" || typeof part.text !== "string" || part.text.length > REQUEST_LIMITS.text) throw new RequestError(400, "Only bounded text messages are supported.");
      total += part.text.length;
      parts.push({ type: "text", text: part.text });
    }
    if (!parts.some((part) => part.text.trim())) throw new RequestError(400, "Empty message.");
    return { id: message.id, role: message.role as "user" | "assistant", parts };
  });
  if (total > REQUEST_LIMITS.totalText) throw new RequestError(413, "Message history is too large.");
  if (messages[0].role !== "user" || messages.at(-1)?.role !== "user") throw new RequestError(400, "History must start and end with a learner message.");
  return { messages, modelId };
}

export async function readChatBody(req: Request) {
  if (req.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") throw new RequestError(415, "Use application/json.");
  const size = req.headers.get("content-length");
  if (size && (!/^\d+$/.test(size) || Number(size) > REQUEST_LIMITS.bytes)) throw new RequestError(413, "Request is too large.");
  if (!req.body) throw new RequestError(400, "Missing request body.");
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > REQUEST_LIMITS.bytes) {
        await reader.cancel();
        throw new RequestError(413, "Request is too large.");
      }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const buffer = new Uint8Array(bytes);
  let offset = 0;
  for (const chunk of chunks) { buffer.set(chunk, offset); offset += chunk.byteLength; }
  try { return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(buffer)) as unknown; }
  catch { throw new RequestError(400, "Invalid JSON."); }
}

// Next may normalize req.url to localhost in development; Host preserves the browser-facing authority.
export function acceptsOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  try {
    const parsed = new URL(origin);
    const host = req.headers.get("host") ?? new URL(req.url).host;
    return parsed.origin === origin && ["http:", "https:"].includes(parsed.protocol) && parsed.host === host;
  } catch { return false; }
}
