import { test, expect } from "@playwright/test";
import { spawn, type ChildProcess } from "node:child_process";
import { createHash } from "node:crypto";

let server: ChildProcess;
const base = "http://127.0.0.1:3001";
test.beforeAll(async () => {
  // Separate local process exercises the opt-in boundary; no real credential/store/provider.
  server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", "3001"], {
    stdio: "ignore", env: { ...process.env, XLABS_DISABLE_AI: "1", XLABS_BETA_ENABLED: "1",
      XLABS_BETA_CAMPAIGN: "e2e-access", XLABS_BETA_SESSION_SECRET: "S".repeat(43),
      XLABS_BETA_PARTICIPANTS: JSON.stringify([{ id: "P1", codeHash: createHash("sha256").update("A".repeat(43)).digest("hex") }]),
      XLABS_BETA_REDIS_URL: "https://not-used.upstash.io", XLABS_BETA_REDIS_TOKEN: "local-test-placeholder",
      AI_GATEWAY_API_KEY: "", VERCEL_OIDC_TOKEN: "", AI_GATEWAY_BASE_URL: "http://127.0.0.1:4010",
    },
  });
  await expect.poll(async () => { try { return (await fetch(base + "/beta")).status; } catch { return 0; } }, { timeout: 30000 }).toBe(200);
});
test.afterAll(() => { server?.kill(); });

test("private Beta denies anonymous and forged identity before homepage/API content", async ({ request }) => {
  const home = await request.get(base, { maxRedirects: 0 });
  expect(home.status()).toBe(307); expect(home.headers().location).toBe("/beta");
  const attempts: Record<string, string>[] = [{}, { cookie: "xlabs_beta=forged", "x-beta-participant": "P1", "x-vercel-forwarded-for": "P1" }];
  for (const headers of attempts) {
    expect((await request.get(base + "/api/models", { headers })).status()).toBe(401);
    expect((await request.post(base + "/api/chat", { headers, data: { messages: [{ id: "u", role: "user", parts: [{ type: "text", text: "Linux" }] }] } })).status()).toBe(401);
    expect((await request.post(base + "/api/beta/assessment", { headers: { ...headers, origin: base } })).status()).toBe(401);
  }
});
test("private Beta login rejects cross-origin and wrong codes without contacting a store", async ({ request }) => {
  const response = await request.post(base + "/api/beta/login", { headers: { origin: "https://evil.invalid" }, data: { code: "B".repeat(43) } });
  expect(response.status()).toBe(403);
  const invalid = await request.post(base + "/api/beta/login", { headers: { origin: base }, data: { code: "B".repeat(43) } });
  expect(invalid.status()).toBe(401); expect(await invalid.text()).not.toContain("B".repeat(43));
});
test("private Beta feedback cannot be written anonymously or across origins", async ({ request }) => {
  const response = await request.post(base + "/api/beta/feedback", { headers: { origin: base }, data: { assessmentId: "not-authorized", step: 5 } });
  expect(response.status()).toBe(401);
  const cross = await request.post(base + "/api/beta/feedback", { headers: { origin: "https://evil.invalid" }, data: {} });
  expect(cross.status()).toBe(403);
});
test("private Beta login has a password field, pilot limits and controlled failure feedback", async ({ page }) => {
  await page.goto(base + "/beta");
  const code = page.getByLabel("Pilot access code");
  await expect(code).toHaveAttribute("type", "password");
  await expect(page.getByRole("button", { name: "Enter Beta" })).toBeDisabled();
  await code.fill("B".repeat(43));
  await page.getByRole("button", { name: "Enter Beta" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Invalid access code." })).toHaveText("Invalid access code.");
  await expect(page.getByText(/3 assessments per day \(UTC\)/)).toBeVisible();
});

test('private invitation fragment is cleared before a single login POST and never sent in the URL',async({page})=>{
 const code='A'.repeat(43);let calls=0;
 await page.route('**/api/beta/login',async route=>{
  calls++;expect(route.request().url()).not.toContain(code);expect(new URL(page.url()).hash).toBe('');
  expect(route.request().postDataJSON()).toEqual({code});
  await route.fulfill({status:401,contentType:'application/json',body:JSON.stringify({error:'Invalid pilot access code.'})});
 });
 await page.goto(base+'/beta#invite='+code);
 await expect(page.getByRole('alert').filter({hasText:'Invalid access code.'})).toBeVisible();
 expect(calls).toBe(1);expect(new URL(page.url()).hash).toBe('');
});
test('malformed invitation fragment is removed without an authentication request',async({page})=>{
 let calls=0;await page.route('**/api/beta/login',async route=>{calls++;await route.abort();});
 await page.goto(base+'/beta#invite=invalid');
 await expect(page.getByText('Invalid invitation link.',{exact:true})).toBeVisible();
 expect(calls).toBe(0);expect(new URL(page.url()).hash).toBe('');
});
