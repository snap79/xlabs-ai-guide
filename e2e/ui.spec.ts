import { test, expect, type Page } from "@playwright/test";

async function expectBetaNavigation(page: Page) {
  await expect(page.getByText("Beta", { exact: true })).toBeVisible();
  await expect(page.getByText("Beta: results provide directional guidance, not certification.", { exact: true })).toBeVisible();
  const back = page.getByRole("link", { name: "Back to XLabs", exact: true });
  await expect(back).toBeVisible();
  await expect(back).toHaveAttribute("href", "https://xlabs.sh/");
  await expect(back).toHaveAttribute("referrerpolicy", "no-referrer");
  const bounds = await back.boundingBox();
  expect(bounds).not.toBeNull();
  expect(bounds!.x).toBeGreaterThanOrEqual(0);
  expect(bounds!.y).toBeGreaterThanOrEqual(0);
  expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(page.viewportSize()!.height);
  expect(bounds!.height).toBeGreaterThanOrEqual(44);
}
test.beforeEach(async ({ context }, info) => { await context.setExtraHTTPHeaders({ "x-vercel-forwarded-for": ("browser-" + info.project.name + "-" + info.title).slice(0, 120) }); });
for(const [goal,focus,title] of [
  ["Kubernetes","Troubleshooting","HUB 06 — Container & K8s Basics"],
  ["Linux troubleshooting","Services","Troubleshooting – Broken Linux Environment"],
  ["Networking troubleshooting","DNS","Troubleshooting – Broken Network Environment"],
])test(goal+" completes all five screens and confirms locally",async({page,context})=>{
  await context.grantPermissions(["clipboard-read","clipboard-write"]);
  let calls=0;page.on("request",req=>{if(req.url().endsWith("/api/chat"))calls++;});
  await page.goto("/");
  await expect(page.getByText("1 of 5")).toBeVisible(); await expectBetaNavigation(page);
  await page.getByRole("button",{name:goal,exact:true}).click();
  await expect(page.getByText("2 of 5")).toBeVisible(); await expectBetaNavigation(page);
  await page.getByRole("button",{name:"I know the basics",exact:true}).click();
  await page.getByRole("button",{name:focus,exact:true}).click();
  await expect(page.getByText("3 of 5")).toBeVisible(); await expectBetaNavigation(page);
  await expect(page.getByText("SCENARIO",{exact:true})).toBeVisible();
  await page.getByRole("textbox",{name:"Message XLabs AI Guide"}).fill("skip");
  await page.getByRole("button",{name:"Send message"}).click();
  await expect(page.getByText("4 of 5")).toBeVisible(); await expectBetaNavigation(page);
  await expect(page.getByText("Not enough practical evidence to estimate a level.",{exact:false})).toBeVisible();
  await page.getByRole("button",{name:"See your recommended start"}).click();
  await expect(page.getByText("5 of 5")).toBeVisible(); await expectBetaNavigation(page);
  await expect(page.getByRole("heading",{name:title,exact:true})).toBeVisible();
  await expect(page.getByText("Level: Not verified",{exact:true})).toBeVisible();
  const count=calls;
  await page.getByRole("button",{name:"Confirm recommendation",exact:true}).click();
  await expect(page.getByText("Recommendation confirmed",{exact:true})).toBeVisible();
  expect(calls).toBe(count);
  await expect(page.getByRole("textbox",{name:"Message XLabs AI Guide"})).toHaveCount(0);
  await page.getByRole("button",{name:"Copy Transcript"}).click();
  await expect(page.getByRole("status")).toHaveText("Transcript copied");
  const transcript=await page.evaluate(()=>navigator.clipboard.readText());
  expect(transcript).toContain("Learner: skip");expect(transcript).toContain(title);
  await page.getByRole("button",{name:"Restart Test",exact:true}).click();
  await expect(page.getByText("1 of 5")).toBeVisible(); await expectBetaNavigation(page);
  await page.getByRole("button",{name:"Copy Transcript"}).click();
  const reset=await page.evaluate(()=>navigator.clipboard.readText());
  expect(reset).not.toContain("Learner:");expect(reset).not.toContain(title);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
});
test("generic affirmation and cross-domain answer cannot complete the practical check",async({page})=>{
  await page.goto("/");await page.getByRole("button",{name:"Linux troubleshooting",exact:true}).click();
  await page.getByRole("button",{name:"I know the basics",exact:true}).click();await page.getByRole("button",{name:"Services",exact:true}).click();
  const field=page.getByRole("textbox",{name:"Message XLabs AI Guide"});
  await expect(page.getByText("3 of 5")).toBeVisible(); await expectBetaNavigation(page);
  for(const answer of ["yes","terraform plan"]){
    await field.fill(answer);await page.getByRole("button",{name:"Send message"}).click();
    await expect(page.getByText("FOLLOW-UP",{exact:true})).toBeVisible();
    await expect(page.getByText("3 of 5")).toBeVisible(); await expectBetaNavigation(page);
    await expect(page.getByText("SCENARIO",{exact:true})).toBeVisible();
  }
  await field.fill("First inspect systemctl status, journalctl and unit configuration because an exit code could indicate a dependency. Make a safe bounded correction then verify the expected result.");
  await page.getByRole("button",{name:"Send message"}).click();await expect(page.getByText("4 of 5")).toBeVisible(); await expectBetaNavigation(page);
  await expect(page.getByText(/Advanced practical Linux troubleshooting evidence/)).toBeVisible();
});
test("unsupported goal exits safely",async({page})=>{
  await page.goto("/");await page.getByRole("textbox").fill("Terraform");await page.getByRole("button",{name:"Send message"}).click();
  await expect(page.getByText("No starting point is available for this goal yet.")).toBeVisible();
  await expect(page.getByRole("button",{name:"Confirm recommendation",exact:true})).toHaveCount(0);
});
test("provider error offers retry and restart cancels an active stream",async({page,request})=>{
  await page.goto("/");await page.getByRole("textbox").fill("MOCK_FAILURE");await page.getByRole("button",{name:"Send message"}).click();
  await expect(page.getByText("The guide could not respond.",{exact:true})).toBeVisible();await expect(page.getByRole("button",{name:"Retry"})).toBeVisible();
  await page.getByRole("button",{name:"Restart Test",exact:true}).click();
  const before=await(await request.get("http://127.0.0.1:4010/stats")).json();
  await page.getByRole("textbox").fill("MOCK_CANCEL");await page.getByRole("button",{name:"Send message"}).click();
  await expect.poll(async()=> (await(await request.get("http://127.0.0.1:4010/stats")).json()).calls).toBeGreaterThan(before.calls);
  await page.getByRole("button",{name:"Restart Test",exact:true}).click();await expect(page.getByText("1 of 5")).toBeVisible(); await expectBetaNavigation(page);
  await expect(page.getByRole("textbox")).toBeEmpty();
  await expect.poll(async()=> (await(await request.get("http://127.0.0.1:4010/stats")).json()).cancellations).toBeGreaterThan(before.cancellations);
});

test("clipboard failure is announced and restart clears it", async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(navigator, "clipboard", { value: { writeText: async () => { throw new Error("denied"); } } }); });
  await page.goto("/"); await page.getByRole("button", { name: "Copy Transcript" }).click();
  await expect(page.getByRole("status")).toHaveText("Could not copy transcript. Check clipboard access.");
  await page.getByRole("button", { name: "Restart Test", exact: true }).click();
  await expect(page.getByRole("status")).toBeEmpty();
});

test("Beta return link is keyboard accessible and never forwards assessment data", async ({ page }) => {
  // Fulfill the external destination locally: this must not contact the main website.
  await page.route("https://xlabs.sh/**", route => route.fulfill({ status: 200, contentType: "text/html", body: "<title>Mock XLabs home</title>" }));
  await page.goto("/?returnTo=https%3A%2F%2Fexample.invalid&session=local-test-sentinel");
  await expectBetaNavigation(page);
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Back to XLabs", exact: true })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("https://xlabs.sh/");
  await expect(page).toHaveTitle("Mock XLabs home");
});
for (const [goal,expected,wrong] of [
  ["Kubernetes","Deployments","Services"],
  ["Linux troubleshooting","Services","Deployments"],
  ["Networking troubleshooting","DNS","Deployments"],
]) test("actual greeting stays at goal selection then respects "+goal,async({page})=>{
  let intercepted=false;
  await page.route("**/api/chat",async route=>{
    if(intercepted)return route.continue();intercepted=true;
    const events=[{type:"start"},{type:"start-step"},{type:"text-start",id:"greeting"},
      {type:"text-delta",id:"greeting",delta:"Hi there! Which learning goal would you like to improve today?"},
      {type:"text-end",id:"greeting"},{type:"finish-step"},{type:"finish",finishReason:"stop"}];
    await route.fulfill({status:200,headers:{"Content-Type":"text/event-stream","x-vercel-ai-ui-message-stream":"v1"},
      body:events.map(e=>"data: "+JSON.stringify(e)+"\n\n").join("")+"data: [DONE]\n\n"});
  });
  await page.goto("/");
  await page.getByRole("textbox").fill("Hello. This is a synthetic QA check. Please greet me briefly and ask which goal I want to improve.");
  await page.getByRole("button",{name:"Send message"}).click();
  await expect(page.getByText("Hi there! Which learning goal would you like to improve today?",{exact:true})).toBeVisible();
  await expect(page.getByText("1 of 5")).toBeVisible();
  await expect(page.getByRole("button",{name:"I know the basics",exact:true})).toHaveCount(0);
  await page.getByRole("button",{name:goal,exact:true}).click();
  await expect(page.getByText("2 of 5")).toBeVisible();
  await expect(page.getByRole("button",{name:expected,exact:true})).toBeVisible();
  await expect(page.getByRole("button",{name:wrong,exact:true})).toHaveCount(0);
});
