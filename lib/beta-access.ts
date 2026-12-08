import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { BetaError } from "./beta-policy.ts";
import { redisBetaStore } from "./beta-store.ts";

export const BETA_COOKIE = "xlabs_beta";
type Participant = { id: string; codeHash: string };
export type BetaConfig = { campaign: string; secret: string; participants: Participant[]; url: string; token: string };
export const betaEnabled = () => process.env.XLABS_BETA_ENABLED === "1";
export const localMockOnly = (env: NodeJS.ProcessEnv = process.env) =>
  env.XLABS_LOCAL_MOCK === "1" && env.AI_GATEWAY_BASE_URL === "http://127.0.0.1:4010";

export function betaConfig(env: NodeJS.ProcessEnv = process.env): BetaConfig {
  try {
    const campaign = env.XLABS_BETA_CAMPAIGN ?? "";
    const secret = env.XLABS_BETA_SESSION_SECRET ?? "";
    const participants: Participant[] = JSON.parse(env.XLABS_BETA_PARTICIPANTS ?? "null");
    if (!/^[a-zA-Z0-9_-]{1,64}$/.test(campaign) || secret.length < 43 || !Array.isArray(participants) ||
      participants.length < 1 || participants.length > 10 || !participants.every(p => p && /^P(?:[1-9]|10)$/.test(p.id) && /^[a-f0-9]{64}$/.test(p.codeHash)) ||
      new Set(participants.map(p => p.id)).size !== participants.length || new Set(participants.map(p => p.codeHash)).size !== participants.length ||
      !env.XLABS_BETA_REDIS_URL || !env.XLABS_BETA_REDIS_TOKEN) throw new Error();
    return { campaign, secret, participants, url: env.XLABS_BETA_REDIS_URL, token: env.XLABS_BETA_REDIS_TOKEN };
  } catch { throw new BetaError(503, "Pilot access requires operator setup."); }
}
const digest = (value: string) => createHash("sha256").update(value).digest("hex");
export function participantForCode(code: unknown, config: BetaConfig) {
  if (typeof code !== "string" || !/^[a-zA-Z0-9_-]{43}$/.test(code)) throw new BetaError(401, "Invalid pilot access code.");
  const hash = Buffer.from(digest(code), "hex");
  const participant = config.participants.find(p => timingSafeEqual(Buffer.from(p.codeHash, "hex"), hash));
  if (!participant) throw new BetaError(401, "Invalid pilot access code.");
  return participant;
}
export function signBetaSession(participant: Participant, config: BetaConfig, expires: number) {
  const body = Buffer.from(JSON.stringify({ id: participant.id, hash: participant.codeHash, campaign: config.campaign, expires })).toString("base64url");
  return body + "." + createHmac("sha256", config.secret).update(body).digest("base64url");
}
export function verifyBetaSession(cookie: string | undefined, config: BetaConfig, now = Date.now()) {
  try {
    if (!cookie || cookie.length > 1024) throw new Error();
    const pieces = cookie.split(".");
    if (pieces.length !== 2) throw new Error();
    const signature = createHmac("sha256", config.secret).update(pieces[0]).digest();
    const provided = Buffer.from(pieces[1], "base64url");
    if (signature.length !== provided.length || !timingSafeEqual(signature, provided)) throw new Error();
    const value = JSON.parse(Buffer.from(pieces[0], "base64url").toString("utf8"));
    if (value.campaign !== config.campaign || !Number.isSafeInteger(value.expires) || value.expires <= now ||
      !config.participants.some(p => p.id === value.id && p.codeHash === value.hash)) throw new Error();
    return value.id as string;
  } catch { throw new BetaError(401, "Sign in with your pilot access code."); }
}
export function cookieFromRequest(req: Request) {
  return req.headers.get("cookie")?.split(";").map(part => part.trim()).find(part => part.startsWith(BETA_COOKIE + "="))?.slice(BETA_COOKIE.length + 1);
}
export function betaContext(cookie: string | undefined) {
  const config = betaConfig();
  return { config, participant: verifyBetaSession(cookie, config), store: redisBetaStore(config.url, config.token, config.campaign) };
}
export function betaResponse(error: unknown) {
  const known = error instanceof BetaError;
  const status = known ? error.status : 503;
  return Response.json({ error: known ? error.message : "Pilot is temporarily unavailable." }, {
    status, headers: { "Cache-Control": "no-store", ...(status === 429 ? { "Retry-After": "60" } : {}) },
  });
}
