// Test harness: every Gateway request terminates at a local fake provider.
// This never uses deployment credentials, invokes paid models, or contacts production.
import http from "node:http";
import { spawn } from "node:child_process";
let calls = 0, cancellations = 0, lastOptions = null;
const mock = http.createServer(async (req, res) => {
  if (req.url === "/shutdown") { res.end("stopping"); setTimeout(() => { child.kill(); mock.closeAllConnections(); mock.close(); }, 50); return; }
  if (req.url === "/stats") { res.setHeader("Content-Type","application/json"); res.end(JSON.stringify({calls,cancellations,lastOptions})); return; }
  if (req.method !== "POST") { res.writeHead(503,{"Content-Type":"application/json"}); res.end(JSON.stringify({error:"mock catalog unavailable"})); return; }
  let body="";for await(const chunk of req)body+=chunk;
  const options=JSON.parse(body); calls++;
  lastOptions={maxOutputTokens:options.maxOutputTokens,providerOptions:options.providerOptions};
  const prompt=JSON.stringify(options.prompt);
  if(prompt.includes("MOCK_FAILURE")){res.writeHead(500,{"Content-Type":"application/json"});res.end(JSON.stringify({error:"PRIVATE_PROVIDER_SENTINEL"}));return;}
  res.writeHead(200,{"Content-Type":"text/event-stream","Cache-Control":"no-cache"});
  const event=(value)=>res.write("data: "+JSON.stringify(value)+"\n\n");
  event({type:"stream-start",warnings:[]});event({type:"text-start",id:"mock-text"});
  event({type:"text-delta",id:"mock-text",delta:"Hello from the local mock. "});
  let done=false;
  const timer=setTimeout(()=>{
    event({type:"text-delta",id:"mock-text",delta:"Choose Kubernetes, Linux, or Networking."});
    event({type:"text-end",id:"mock-text"});
    event({type:"finish",finishReason:"stop",usage:{inputTokens:50,outputTokens:15}});
    done=true;res.end();
  },prompt.includes("MOCK_CANCEL")?30000:250);
  res.on("close",()=>{clearTimeout(timer);if(!done)cancellations++;});
});
mock.listen(4010,"127.0.0.1");
const child=spawn(process.execPath,["node_modules/next/dist/bin/next","start","--hostname","127.0.0.1","--port","3000"],{
  stdio:"inherit",
  env:{...process.env,AI_GATEWAY_BASE_URL:"http://127.0.0.1:4010",AI_GATEWAY_API_KEY:"local-test-placeholder",VERCEL_OIDC_TOKEN:"",XLABS_DISABLE_AI:"0",XLABS_LOCAL_MOCK:"1",NEXT_TELEMETRY_DISABLED:"1"},
});
const stop=()=>{child.kill();mock.closeAllConnections();mock.close();};
process.on("SIGTERM",stop);process.on("SIGINT",stop);
child.on("exit",code=>{mock.close();process.exit(code??0);});
