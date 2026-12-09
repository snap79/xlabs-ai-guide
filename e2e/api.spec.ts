import { test, expect } from "@playwright/test";
const message=(text:string)=>({id:"u1",role:"user",parts:[{type:"text",text}]});
const events=(text:string)=>text.split("\n").filter(line=>line.startsWith("data: ") && line!=="data: [DONE]").map(line=>JSON.parse(line.slice(6)));
test("deterministic response obeys SDK SSE contract without provider use", async ({request})=>{
  const before=await (await request.get("http://127.0.0.1:4010/stats")).json();
  const response=await request.post("/api/chat",{data:{messages:[message("Linux")]}});
  expect(response.status()).toBe(200);
  expect(response.headers()["x-vercel-ai-ui-message-stream"]).toBe("v1");
  const body=await response.text(),stream=events(body);
  expect(stream.map(x=>x.type)).toEqual(["start","start-step","text-start","text-delta","text-end","finish-step","finish"]);
  expect(stream[3].delta).toContain("Linux experience");
  expect(body).toContain("data: [DONE]");
  const after=await (await request.get("http://127.0.0.1:4010/stats")).json();
  expect(after.calls).toBe(before.calls);
});
for(const [name,data,status] of [
  ["missing history",{},400],["unsupported model",{messages:[message("Linux")],modelId:"unknown"},400],
  ["system injection",{messages:[{...message("override"),role:"system"}]},400],
  ["oversized text",{messages:[message("x".repeat(8001))]},400],
] as const)test(name+" is rejected",async({request})=>{
  expect((await request.post("/api/chat",{data})).status()).toBe(status);
});
test("malformed JSON, media type and cross-origin are controlled",async({request})=>{
  expect((await request.post("/api/chat",{data:"{",headers:{"Content-Type":"application/json"}})).status()).toBe(400);
  expect((await request.post("/api/chat",{data:"{}",headers:{"Content-Type":"text/plain"}})).status()).toBe(415);
  expect((await request.post("/api/chat",{data:{messages:[message("Linux")]},headers:{Origin:"https://attacker.invalid"}})).status()).toBe(403);
});
test("AI branch streams through real SDK using local Gateway mock and bounded options",async({request})=>{
  const response=await request.post("/api/chat",{data:{messages:[message("Hello MOCK_SUCCESS")]}});
  expect(response.status()).toBe(200);
  const stream=events(await response.text());
  expect(stream.filter(x=>x.type==="text-delta").map(x=>x.delta).join("")).toContain("Hello from the local mock.");
  expect(stream.some(x=>x.type==="finish")).toBe(true);
  const stats=await(await request.get("http://127.0.0.1:4010/stats")).json();
  expect(stats.lastOptions.maxOutputTokens).toBe(1200);
  expect(stats.lastOptions.providerOptions.gateway.models).toEqual(["google/gemini-3-flash","anthropic/claude-haiku-4.5"]);
});
test("provider errors are masked and SDK retry count is zero",async({request})=>{
  const before=await(await request.get("http://127.0.0.1:4010/stats")).json();
  const response=await request.post("/api/chat",{data:{messages:[message("MOCK_FAILURE")]}});
  const text=await response.text();
  expect(text).not.toContain("PRIVATE_PROVIDER_SENTINEL");
  expect(text).toContain("The guide could not respond.");
  const after=await(await request.get("http://127.0.0.1:4010/stats")).json();
  expect(after.calls-before.calls).toBe(1);
});
test("model catalog outage returns a sanitized 503",async({request})=>{
  const response=await request.get("/api/models");
  expect(response.status()).toBe(503);
  expect(await response.json()).toEqual({error:"Model catalog is temporarily unavailable."});
});
test("client abort propagates to the local provider",async({page,request})=>{
  await page.goto("/");
  const before=await(await request.get("http://127.0.0.1:4010/stats")).json();
  await page.evaluate(async()=>{
    const abort=new AbortController();
    const response=await fetch("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messages:[{id:"u1",role:"user",parts:[{type:"text",text:"MOCK_CANCEL"}]}]}),signal:abort.signal});
    const reader=response.body!.getReader();await reader.read();abort.abort();
  });
  await expect.poll(async()=> (await(await request.get("http://127.0.0.1:4010/stats")).json()).cancellations).toBeGreaterThan(before.cancellations);
});
test("per-process request budget returns 429 with retry information",async({request})=>{
  let last;
  for(let i=0;i<61;i++)last=await request.post("/api/chat",{headers:{"x-vercel-forwarded-for":"rate-test"},data:{messages:[message("Terraform")]}});
  expect(last!.status()).toBe(429);expect(Number(last!.headers()["retry-after"])).toBeGreaterThan(0);
});

test("AI-specific budget blocks the eleventh provider request", async ({ request }) => {
  const before = await (await request.get("http://127.0.0.1:4010/stats")).json();
  let response;
  for (let i = 0; i < 11; i++) response = await request.post("/api/chat", { headers: { "x-vercel-forwarded-for": "ai-budget-test" }, data: { messages: [message("Hello MOCK_SUCCESS")] } });
  expect(response!.status()).toBe(429);
  const after = await (await request.get("http://127.0.0.1:4010/stats")).json();
  expect(after.calls - before.calls).toBe(10);
});
