// Per-process backstop only: Vercel instances do not share this state.
// A durable ingress limiter and provider spend limit remain launch gates.
export function createRequestBudget(limit = 60, windowMs = 60000, capacity = 10000) {
  const entries = new Map<string, { count: number; expires: number }>();
  return (key: string, now = Date.now()) => {
    for (const [id, entry] of entries) if (entry.expires <= now) entries.delete(id);
    let entry = entries.get(key);
    if (!entry) {
      if (entries.size >= capacity) return { allowed: false, retryAfter: Math.ceil(windowMs / 1000) };
      entry = { count: 0, expires: now + windowMs };
      entries.set(key, entry);
    }
    entry.count += 1;
    return { allowed: entry.count <= limit, retryAfter: Math.max(1, Math.ceil((entry.expires - now) / 1000)) };
  };
}
export const requestBudget = createRequestBudget();
export const aiBudget = createRequestBudget(10);
// Trust the deployment platform's header only, never arbitrary X-Forwarded-For.
// Verify Vercel ingress header handling before launch; unknown shares one bucket.
export function clientKey(req: Request) {
  return req.headers.get("x-vercel-forwarded-for")?.split(",")[0].trim().slice(0, 128) || "unknown";
}
