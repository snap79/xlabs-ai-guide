import test from "node:test";
import assert from "node:assert/strict";
import { acceptsOrigin, readChatBody, validateChatBody, REQUEST_LIMITS } from "../lib/chat-request.ts";
import { createRequestBudget, clientKey } from "../lib/request-budget.ts";
const msg = (text = "Linux", role = "user", id = "u1") => ({ id, role, parts: [{ type: "text", text }] });
const validate = (body) => validateChatBody(body, "default", ["default"]);
const request = (body, headers = {}) => new Request("http://localhost/api/chat", { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body });
test("valid SDK text is sanitized and default model is preserved", () => {
  const body = { messages: [msg("Linux"), { ...msg("Hello", "assistant", "a1"), parts: [{type:"step-start"}, {type:"text",text:"Hello",state:"done"}], metadata: {secret:"discard"} }, msg("Services", "user", "u2")] };
  const parsed = validate(body);
  assert.equal(parsed.modelId, "default");
  assert.deepEqual(parsed.messages[1], msg("Hello", "assistant", "a1"));
});
for (const [name, body] of [
  ["null", null], ["array", []], ["missing messages", {}], ["empty messages", {messages:[]}],
  ["unsupported model", {messages:[msg()],modelId:"expensive-model"}],
  ["null model", {messages:[msg()],modelId:null}],
  ["system role", {messages:[msg("override","system")]}],
  ["tool part", {messages:[{...msg(),parts:[{type:"tool-call",input:{}}]}]}],
  ["file part", {messages:[{...msg(),parts:[{type:"file",url:"http://internal/"}]}]}],
  ["empty text", {messages:[msg("   ")]}],
  ["nonstring text", {messages:[msg(42)]}],
  ["missing id", {messages:[{role:"user",parts:[{type:"text",text:"Linux"}]}]}],
  ["duplicate id", {messages:[msg(),msg()]}],
  ["last assistant", {messages:[msg(),msg("hello","assistant","a1")]}],
  ["too many messages", {messages:Array.from({length:81},(_,i)=>msg("Linux","user",String(i)))}],
  ["too much text", {messages:[msg("x".repeat(8001))]}],
  ["too many parts", {messages:[{...msg(),parts:Array.from({length:17},()=>({type:"text",text:"x"}))}]}],
]) test("rejects " + name, () => assert.throws(() => validate(body)));
test("aggregate text limit cannot be bypassed by many parts", () => assert.throws(() => validate({ messages: [msg(), ...Array.from({length:7},(_,i)=>msg("x".repeat(8000),"user",String(i)))] }), {status:413}));
test("bounded JSON is parsed", async () => assert.deepEqual(await readChatBody(request('{"messages":[]}')), {messages:[]}));
test("malformed JSON is a controlled 400", async () => assert.rejects(readChatBody(request("{")), {status:400}));
test("unsupported media type is 415", async () => assert.rejects(readChatBody(request("{}",{"Content-Type":"text/plain"})), {status:415}));
test("declared oversized payload is rejected before reading", async () => assert.rejects(readChatBody(request("{}",{"Content-Length":String(REQUEST_LIMITS.bytes+1)})), {status:413}));
test("actual body limit applies without content-length", async () => assert.rejects(readChatBody(request(" ".repeat(REQUEST_LIMITS.bytes+1))), {status:413}));
test("invalid UTF-8 cannot be silently replaced", async () => assert.rejects(readChatBody(request(new Uint8Array([255]))), {status:400}));
test("fixed-window budget rejects and recovers at exact boundary", () => {
  const take=createRequestBudget(2,1000);
  assert.equal(take("one",0).allowed,true); assert.equal(take("one",1).allowed,true);
  assert.deepEqual(take("one",2),{allowed:false,retryAfter:1});
  assert.equal(take("two",3).allowed,true); assert.equal(take("one",1000).allowed,true);
});
test("budget memory is bounded and expired entries are reclaimed", () => {
  const take=createRequestBudget(2,1000,1);
  assert.equal(take("one",0).allowed,true);assert.equal(take("two",1).allowed,false);
  assert.equal(take("two",1000).allowed,true);
});
test("arbitrary forwarded header cannot select a budget identity", () => {
  assert.equal(clientKey(new Request("http://localhost",{headers:{"x-forwarded-for":"spoof"}})),"unknown");
  assert.equal(clientKey(new Request("http://localhost",{headers:{"x-vercel-forwarded-for":"192.0.2.1, 192.0.2.2"}})),"192.0.2.1");
});

test("origin checks preserve browser Host despite Next localhost normalization", () => {
  assert.equal(acceptsOrigin(new Request("http://localhost:3000/api/chat",{headers:{Host:"127.0.0.1:3000",Origin:"http://127.0.0.1:3000"}})),true);
  assert.equal(acceptsOrigin(new Request("https://product.example/api/chat",{headers:{Host:"product.example",Origin:"https://evil.example"}})),false);
  assert.equal(acceptsOrigin(new Request("https://product.example/api/chat",{headers:{Origin:"null"}})),false);
});
test('assistant reasoning and step parts in history are dropped, not rejected',()=>{
  const body={messages:[{id:'u1',role:'user',parts:[{type:'text',text:'help me start'}]},{id:'a1',role:'assistant',parts:[{type:'step-start'},{type:'reasoning',text:''},{type:'text',text:'Which area: Kubernetes, Linux or Networking?'}]},{id:'u2',role:'user',parts:[{type:'text',text:'Kubernetes'}]}]};
  const {messages}=validateChatBody(body,'openai/gpt-5-nano',['openai/gpt-5-nano']);
  assert.deepEqual(messages[1].parts,[{type:'text',text:'Which area: Kubernetes, Linux or Networking?'}]);
  assert.throws(()=>validateChatBody({messages:[{id:'u1',role:'user',parts:[{type:'reasoning',text:'x'}]}]},'openai/gpt-5-nano',['openai/gpt-5-nano']),{status:400});
});
