import { BetaError, checkLedger, type BetaLedger } from "./beta-policy.ts";

export interface BetaStore {
  read(): Promise<string | null>;
  compareAndSet(previous: string, next: string): Promise<boolean>;
}

// One EVAL is the only write: a read/modify/write pipeline alone is NOT atomic.
export const BETA_CAS_LUA = `if redis.call('GET',KEYS[1]) ~= ARGV[1] then return 0 end
redis.call('SET',KEYS[1],ARGV[2])
return 1`;

export function redisBetaStore(url: string, token: string, campaign: string, fetcher: typeof fetch = fetch): BetaStore {
  const parsed = new URL(url);
  if (parsed.protocol !== "https:" || parsed.username || parsed.password || parsed.search || parsed.hash || parsed.pathname !== "/" ||
    !parsed.hostname.endsWith(".upstash.io") || !token || !/^[a-zA-Z0-9_-]{1,64}$/.test(campaign)) throw new BetaError(503, "Pilot store is not configured.");
  const key = `xlabs:beta:${campaign}`;
  async function command(args: string[]) {
    try {
      const response = await fetcher(parsed.origin, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify(args), cache: "no-store", redirect: "error", signal: AbortSignal.timeout(3000) });
      if (!response.ok) throw new Error();
      const data = await response.json();
      if (!data || typeof data !== "object" || "error" in data) throw new Error();
      return data.result as unknown;
    } catch { throw new BetaError(503, "Pilot accounting is temporarily unavailable. No AI request was admitted."); }
  }
  return {
    async read() { const value = await command(["GET", key]); if (value !== null && typeof value !== "string") throw new BetaError(503, "Pilot accounting is unavailable."); return value; },
    async compareAndSet(previous, next) { const value = await command(["EVAL", BETA_CAS_LUA, "1", key, previous, next]); if (value !== 0 && value !== 1) throw new BetaError(503, "Pilot accounting is unavailable."); return value === 1; },
  };
}

export async function updateBeta<T>(store: BetaStore, campaign: string, mutate: (state: BetaLedger) => T): Promise<T> {
  for (let attempt = 0; attempt < 12; attempt++) {
    const previous = await store.read();
    // Missing/evicted state MUST NOT silently reset a monetary budget.
    if (previous === null) throw new BetaError(503, "Pilot accounting requires operator setup.");
    let state: BetaLedger;
    try { state = checkLedger(JSON.parse(previous), campaign); }
    catch { throw new BetaError(503, "Pilot accounting is unavailable."); }
    const result = mutate(state);
    if (await store.compareAndSet(previous, JSON.stringify(state))) return result;
  }
  throw new BetaError(503, "Pilot is busy. Please try again shortly.");
}
