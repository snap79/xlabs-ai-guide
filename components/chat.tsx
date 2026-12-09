"use client";

import { useChat } from "@ai-sdk/react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { buildGuideState, FEEDBACK } from "@/lib/xlabs-guide-engine";
import { DEFAULT_MODEL } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { AlertCircle, Boxes, Check, CheckCircle2, ChevronRight, Copy, Network, RotateCcw, SendIcon, Terminal } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { BetaFeedback } from "@/components/beta-feedback";

const INTRO = "I’ll ask a few short questions and use one practical scenario to suggest a suitable starting point.";
const VERIFIED_RECOMMENDATIONS = [
  "HUB 06 — Container & K8s Basics",
  "HUB 07 — Kubernetes Interview",
  "Troubleshooting – Broken Linux Environment",
  "Troubleshooting – Broken Network Environment",
] as const;
function normalizeAssistantText(text: string) {
  return text
    .replace(/This caution sentence is mandatory and must never be omitted\.\s*/gi, "")
    .replace(/Include the caution sentence above exactly once\. Do not expose this instruction\.\s*/gi, "")
    .replace(/\bThey identified\b/g, "You identified")
    .trim();
}
const DOMAINS = ["Kubernetes", "Linux troubleshooting", "Networking troubleshooting"];
const DOMAIN_CARDS: Record<string, { icon: typeof Boxes; hint: string }> = {
  Kubernetes: { icon: Boxes, hint: "Pods, deployments, services" },
  "Linux troubleshooting": { icon: Terminal, hint: "Services, storage, permissions" },
  "Networking troubleshooting": { icon: Network, hint: "DNS, routing, connectivity" },
};
const STEPS = ["Choose a goal", "About you", "Practical check", "AI insight", "Recommendation"] as const;
const EXPERIENCES = [
  ["I’m new to it", "have no hands-on experience"],
  ["I know the basics", "know the basics"],
  ["I have hands-on experience", "have hands-on experience"],
] as const;
const FOCUS: Record<string, string[]> = {
  kubernetes: ["Deployments", "Troubleshooting", "Networking", "All-around"],
  linux: ["Services", "Storage", "Permissions", "Networking"],
  networking: ["Connectivity", "DNS", "Routing", "Firewall"],
};
const FOCUS_DETAIL: Record<string, Record<string, string>> = {
  kubernetes: {
    Deployments: "Kubernetes deployment rollouts",
    Troubleshooting: "Kubernetes pod failures and CrashLoopBackOff",
    Networking: "Kubernetes Services and networking",
    "All-around": "Kubernetes pods, deployments, and Services",
  },
  linux: {
    Services: "Linux systemd services",
    Storage: "Linux storage and filesystems",
    Permissions: "Linux permissions and ownership",
    Networking: "Linux networking",
  },
  networking: {
    Connectivity: "Networking application connectivity",
    DNS: "Networking DNS",
    Routing: "Networking routing",
    Firewall: "Networking firewall filtering",
  },
};
const HEADINGS = ["Strengths", "Growth Areas", "Overall Practical Level", "Recommended starting point", "Level", "Why it fits", "What you’ll practice"] as const;
type Heading = (typeof HEADINGS)[number];
type Screen = 1 | 2 | 3 | 4 | 5;
type Result = { strengths: string; growth: string; level: string; recommendation: string; recommendationLevel: string; why: string; practice: string };

function textOf(message?: { parts: Array<{ type: string; text?: string }> }) {
  return message?.parts.filter((part) => part.type === "text").map((part) => part.text ?? "").join("\n").trim() ?? "";
}
function escapeRegExp(value: string) {
  return value.replace(/[.*+?^\${}()|[\]\\]/g, "\\$&");
}
function readSection(text: string, heading: Heading) {
  const next = HEADINGS.filter((item) => item !== heading).map(escapeRegExp).join("|");
  const pattern = new RegExp("##\\s*" + escapeRegExp(heading) + "\\s*\\n+([\\s\\S]*?)(?=\\n+##\\s*(?:" + next + ")\\b|$)", "i");
  return (text.match(pattern)?.[1] ?? "").replace(/\*\*/g, "").replace(/^[-*]\s+/gm, "").trim();
}
function isScenario(text: string) {
  return /^For this scenario,|here’s one short scenario|what would you (?:check|inspect) first|what result did it show|please state what you would inspect first/i.test(text);
}
export function Chat({ pilot = false }: { pilot?: boolean }) {
  const assessmentRef = useRef<string | null>(null);
  const conversationEndRef = useRef<HTMLDivElement>(null);
  const followLatestRef = useRef(true);
  const epochRef = useRef(0);
  const [chatId, setChatId] = useState("xlabs-guide");
  const [starting, setStarting] = useState(false);
  const startingRef = useRef(false);
  const [pilotError, setPilotError] = useState("");
  const [trackingFailed, setTrackingFailed] = useState(false);
  const [input, setInput] = useState("");
  const [experience, setExperience] = useState("");
  const [focus, setFocus] = useState("");
  const [profileSubmitted, setProfileSubmitted] = useState(false);
  const [showRecommendation, setShowRecommendation] = useState(false);
  const [completedRecommendation, setCompletedRecommendation] = useState<string | null>(null);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");
  const resetCopyRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { messages, error, sendMessage, regenerate, setMessages, stop, status, clearError } = useChat({ id: chatId });
  const busy = starting || status === "submitted" || status === "streaming";
  const assistant = [...messages].reverse().find((message) => message.role === "assistant");
  const assistantText = normalizeAssistantText(textOf(assistant));
  const scenarioIndex = messages.findLastIndex((message) => message.role === "assistant" && /here’s one short scenario/i.test(textOf(message)));
  const originalScenarioText = scenarioIndex >= 0 ? normalizeAssistantText(textOf(messages[scenarioIndex] as typeof assistant)) : assistantText;
  const scenarioTurns = scenarioIndex >= 0 ? messages.slice(scenarioIndex + 1)
    .filter(message => message.role === "user" || message.role === "assistant")
    .map(message => ({ id: message.id, role: message.role, text: message.role === "assistant" ? normalizeAssistantText(textOf(message)) : textOf(message) })) : [];
  const hasAssessment = !busy && assistantText.includes("## Recommended starting point");
  const isOutOfCoverage = !busy && assistantText.includes("enough verified XLabs catalog information") && assistantText.includes("recommend a specific starting point");
  const awaitingFeedback = assistantText === FEEDBACK;
  const assessmentText = normalizeAssistantText(textOf([...messages].reverse().find(message => message.role === "assistant" && textOf(message).includes("## Recommended starting point"))));
  const catalogAlternativeUnavailable = assistantText.includes("enough verified XLabs catalog information to offer a different precise starting point");
  const recommendedItem = VERIFIED_RECOMMENDATIONS.find(item => (hasAssessment ? assistantText : assessmentText).includes(item)) ?? null;
  const result = useMemo<Result>(() => ({
    strengths: readSection(assessmentText, "Strengths"),
    growth: readSection(assessmentText, "Growth Areas"),
    level: readSection(assessmentText, "Overall Practical Level"),
    recommendation: readSection(assessmentText, "Recommended starting point"),
    recommendationLevel: readSection(assessmentText, "Level"),
    why: readSection(assessmentText, "Why it fits"),
    practice: readSection(assessmentText, "What you’ll practice"),
  }), [assessmentText]);

  const guideState = buildGuideState(messages);
  const domain = guideState.domain;
  const scenarioDomain = scenarioIndex >= 0 ? buildGuideState(messages.slice(0, scenarioIndex + 1)).domain : null;
  let screen: Screen = domain ? 2 : 1;
  if (guideState.scenarioActive || isScenario(assistantText) || (busy && scenarioIndex >= 0 && scenarioDomain === domain)) screen = 3;
  if (hasAssessment) screen = showRecommendation ? 5 : 4;
  if (completedRecommendation || isOutOfCoverage || awaitingFeedback || catalogAlternativeUnavailable) screen = 5;

  useEffect(() => {
    let previousTop = window.scrollY;
    const onScroll = () => {
      const top = window.scrollY;
      if (top < previousTop - 1) followLatestRef.current = false;
      else if (document.documentElement.scrollHeight - top - window.innerHeight < 80) followLatestRef.current = true;
      previousTop = top;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    if (!messages.length || !followLatestRef.current) return;
    // Scroll after both the submitted turn and completed response are laid out.
    // The anchor sits after the composer, so new turns remain above it.
    const frame = requestAnimationFrame(() => { if (followLatestRef.current) conversationEndRef.current?.scrollIntoView({ block: "end", behavior: "instant" }); });
    return () => cancelAnimationFrame(frame);
  }, [messages.length, status]);
  useEffect(() => { setExperience(""); setFocus(""); setProfileSubmitted(false); }, [domain]);
  useEffect(() => { if (!hasAssessment) setShowRecommendation(false); }, [hasAssessment, assistant?.id]);
  useEffect(() => () => { if (resetCopyRef.current) clearTimeout(resetCopyRef.current); }, []);
  useEffect(() => { if (!busy && screen === 2) setProfileSubmitted(false); }, [assistant?.id, busy, screen]);
  useEffect(() => {
    const id = assessmentRef.current;
    if (!pilot || !id) return;
    let active = true;
    // Only fixed step/confirmation metadata; never include conversation text or user input.
    fetch("/api/beta/feedback", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ assessmentId: id, step: screen, confirmed: Boolean(completedRecommendation) }),
      signal: AbortSignal.timeout(10000) }).then(response => { if (active && !response.ok) setTrackingFailed(true); })
      .catch(() => { if (active) setTrackingFailed(true); });
    return () => { active = false; };
  }, [pilot, screen, completedRecommendation]);

  const send = async (text: string) => {
    if (!text.trim() || busy || startingRef.current) return;
    clearError();
    setPilotError("");
    const epoch = epochRef.current;
    if (pilot && !assessmentRef.current) {
      startingRef.current = true; setStarting(true);
      try {
        const response = await fetch("/api/beta/assessment", { method: "POST", signal: AbortSignal.timeout(10000) });
        if (!response.ok) throw new Error(response.status === 429 ? "Daily assessment limit reached. Please return tomorrow (UTC)." : response.status === 401 ? "Pilot session expired. Reload to sign in again." : "Pilot is closed or temporarily unavailable.");
        const body = await response.json();
        if (epoch !== epochRef.current) return;
        if (typeof body.assessmentId !== "string") throw new Error("Pilot is temporarily unavailable.");
        assessmentRef.current = body.assessmentId;
      } catch (error) {
        if (epoch === epochRef.current) { setPilotError(error instanceof Error ? error.message : "Pilot is temporarily unavailable."); setProfileSubmitted(false); }
        return;
      } finally { if (epoch === epochRef.current) { startingRef.current = false; setStarting(false); } }
    }
    if (epoch !== epochRef.current) return;
    followLatestRef.current = true;
    sendMessage({ text: text.trim() }, { body: { modelId: DEFAULT_MODEL, ...(pilot ? { assessmentId: assessmentRef.current } : {}) } });
    setInput("");
  };
  const restart = () => {
    followLatestRef.current = false;
    epochRef.current++; assessmentRef.current = null; startingRef.current = false; setStarting(false); setPilotError("");
    setTrackingFailed(false);
    if (resetCopyRef.current) clearTimeout(resetCopyRef.current);
    stop(); clearError(); setMessages([]); setChatId(crypto.randomUUID()); setInput(""); setExperience(""); setFocus(""); setProfileSubmitted(false);
    setShowRecommendation(false); setCompletedRecommendation(null); setCopyState("idle");
  };
  const handleConfirmRecommendation = () => {
    if (!recommendedItem || busy) return;
    setCompletedRecommendation(recommendedItem);
  };
  const copyTranscript = async () => {
    const lines = ["AI Guide: " + INTRO, ...messages.map((message) => (message.role === "user" ? "Learner: " : "AI Guide: ") + textOf(message))];
    try { await navigator.clipboard.writeText(lines.join("\n\n")); setCopyState("copied"); }
    catch { setCopyState("failed"); }
    if (resetCopyRef.current) clearTimeout(resetCopyRef.current);
    resetCopyRef.current = setTimeout(() => setCopyState("idle"), 3000);
  };

  return (
    <main className="min-h-dvh bg-slate-100">
      <section className="mx-auto flex min-h-dvh w-full max-w-[840px] flex-col bg-[#f8fafb] md:border-x md:border-slate-200 md:shadow-sm">
        <Header screen={screen} copyState={copyState} restart={restart} copy={copyTranscript} />
        {pilot && <p className="px-5 pt-2 text-xs text-slate-600">Private Beta: the pilot report records pseudonymous usage numbers and optional ratings, not conversation text.</p>}
        {trackingFailed && <p role="alert" className="px-5 pt-2 text-xs text-amber-900">Some progress tracking could not be saved. Your assessment can continue.</p>}
        <div className="mx-auto w-full min-w-0 px-5 py-6 sm:px-8 sm:py-8">
          {screen === 1 && <Start busy={busy} choose={send} prompt={assistantText} />}
          {screen === 2 && domain && <Profile prompt={assistantText} domain={domain} busy={busy} submitted={profileSubmitted} experience={experience} focus={focus}
            focusOptions={FOCUS[domain]} setExperience={setExperience} setFocus={setFocus}
            markSubmitted={() => setProfileSubmitted(true)} sendProfile={send} />}
          {screen === 3 && <Scenario prompt={originalScenarioText} turns={scenarioTurns} busy={busy} send={send} limited={assistantText.includes("Choose “Continue with limited evidence”")} />}
          {screen === 4 && <Insight result={result} next={() => setShowRecommendation(true)} />}
          {screen === 5 && catalogAlternativeUnavailable && <Alert className="mb-4"><AlertDescription>{assistantText}</AlertDescription></Alert>}
          {screen === 5 && <Recommendation busy={busy} feedback={awaitingFeedback} send={send} result={result} confirmed={completedRecommendation} outOfCoverage={isOutOfCoverage}
            confirm={handleConfirmRecommendation} adjust={() => { setShowRecommendation(false); send("Not quite. Please adjust the recommendation using what I have already shared."); }} restart={restart} />}
          {pilot && screen === 5 && assessmentRef.current && <BetaFeedback key={assessmentRef.current} assessmentId={assessmentRef.current} />}
        </div>
        {(error || pilotError) && !completedRecommendation && <div className="px-4 pb-3"><Alert variant="destructive"><AlertCircle />
          <AlertDescription className="flex items-center justify-between gap-3"><span>{pilotError || (pilot ? "AI assistance is unavailable or an allowance was reached. Retry later, restart within your daily limit, or reload to sign in." : "The guide could not respond.")}</span>
            {error && <Button variant="outline" size="sm" disabled={busy} onClick={() => regenerate({ body: { modelId: DEFAULT_MODEL, ...(pilot ? { assessmentId: assessmentRef.current } : {}) } })}>Retry</Button>}
          </AlertDescription></Alert></div>}
        {screen <= 3 && <div className={cn("sticky bottom-0 z-10", (completedRecommendation || isOutOfCoverage) && "hidden")}><Composer value={input} disabled={busy} placeholder={screen === 1 ? "Describe another goal…" : "Type your answer…"} change={setInput} submit={() => send(input)} /></div>}
        <div ref={conversationEndRef} aria-hidden="true" />
      </section>
    </main>
  );
}

function Header({ screen, copyState, restart, copy }: { screen: Screen; copyState: string; restart: () => void; copy: () => void }) {
  return <header className="sticky top-0 z-20 shrink-0 border-b border-slate-200 bg-white/95 px-4 pb-3 pt-2 backdrop-blur min-[380px]:px-5 sm:px-8">
    <div className="flex items-center justify-between gap-2">
      <a href="https://xlabs.sh/" referrerPolicy="no-referrer" className="-ml-2 inline-flex min-h-11 items-center rounded-md px-2 text-sm font-semibold text-sky-800 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700">Back to XLabs</a>
      <span className="rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-amber-900">Beta</span>
    </div>
    <div className="mt-1 flex items-center justify-between gap-2 min-[380px]:gap-3">
      <div className="flex min-w-0 items-center gap-2 min-[380px]:gap-3"><div className="grid size-9 shrink-0 min-[380px]:size-10 place-items-center rounded-xl bg-gradient-to-br from-sky-500 to-sky-700 font-mono text-lg font-bold text-white shadow-sm">&gt;_</div>
        <div className="min-w-0"><h1 className="text-[15px] font-bold leading-tight tracking-tight min-[380px]:truncate min-[380px]:text-base">XLabs AI Guide</h1><p className="hidden truncate text-xs text-muted-foreground min-[380px]:block">Find your best starting point</p></div>
      </div>
      <div className="flex shrink-0 items-center gap-1"><span role="status" aria-live="polite" className={cn("pointer-events-none absolute right-4 top-full mt-2 rounded-md px-3 py-1.5 text-xs font-semibold shadow-md transition-opacity sm:right-8", copyState === "idle" ? "opacity-0" : copyState === "copied" ? "bg-emerald-600 text-white opacity-100" : "bg-red-600 text-white opacity-100")}>{copyState === "copied" ? "Transcript copied" : copyState === "failed" ? "Could not copy transcript. Check clipboard access." : ""}</span><span className="mr-0.5 whitespace-nowrap rounded-full border border-sky-200 bg-sky-50 px-2 py-1 text-xs min-[380px]:mr-1 min-[380px]:px-3 font-semibold tabular-nums text-sky-700">{screen} of 5</span>
        <Button variant="ghost" size="icon" onClick={restart} aria-label="Restart Test" title="Restart"><RotateCcw /></Button>
        <Button variant="ghost" size="icon" onClick={copy} aria-label="Copy Transcript" title="Copy transcript">{copyState === "copied" ? <Check className="text-emerald-600" /> : <Copy />}</Button>
      </div>
    </div>
    <div className="mt-3" aria-hidden="true">
      <div className="flex gap-1.5">{STEPS.map((_, index) => <span key={index} className={cn("h-1.5 flex-1 rounded-full transition-colors", index < screen ? "bg-sky-600" : "bg-slate-200")} />)}</div>
    </div>
    <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
      <p className="text-xs font-medium text-slate-700">Step {screen}: {STEPS[screen - 1]}</p>
      <p className="text-xs text-slate-500">Beta: results provide directional guidance, not certification.</p>
    </div>
  </header>;
}
function Start({ busy, choose, prompt }: { busy: boolean; choose: (value: string) => void; prompt: string }) {
  return <div><Label>START CHAT</Label>
    <h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">Find where to start learning.</h2>
    <Card><p className="font-bold">Hi — I’m your XLabs AI Guide.</p><p className="mt-2 text-sm leading-6 text-muted-foreground">{prompt || INTRO}</p><p className="mt-3 font-bold">What would you like to improve?</p></Card>
    <p className="mb-3 mt-7 text-xs font-bold tracking-wide text-muted-foreground">POPULAR GOALS</p><div className="grid gap-3 md:grid-cols-3">{DOMAINS.map((domain) => {
      const { icon: Icon, hint } = DOMAIN_CARDS[domain];
      return <button key={domain} aria-label={domain} disabled={busy} onClick={() => choose(domain)} className="group flex w-full items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-sky-400 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 disabled:translate-y-0 disabled:opacity-50 md:flex-col md:items-start md:gap-3 md:p-5">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-sky-50 text-sky-700 transition group-hover:bg-sky-100"><Icon className="size-5" /></span>
        <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{domain}</span><span className="mt-1 block text-xs text-muted-foreground">{hint}</span></span>
        <ChevronRight className="size-5 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-sky-600 md:hidden" />
      </button>;
    })}</div>
    <p className="mt-6 text-xs text-muted-foreground">Choose a goal or describe your own below.</p>
  </div>;
}
function Profile({ prompt, domain, busy, submitted, experience, focus, focusOptions, setExperience, setFocus, markSubmitted, sendProfile }: {
  prompt: string; domain: string; busy: boolean; submitted: boolean; experience: string; focus: string; focusOptions: string[];
  setExperience: (value: string) => void; setFocus: (value: string) => void; markSubmitted: () => void; sendProfile: (text: string) => void;
}) {
  const submitOnce = (nextExperience: string, nextFocus: string) => {
    if (!nextExperience || !nextFocus || submitted || busy) return;
    const detailedFocus = FOCUS_DETAIL[domain]?.[nextFocus] ?? domain + " " + nextFocus;
    sendProfile("I " + nextExperience + " of " + domain + ". I want hands-on practice with " + detailedFocus + ".");
    markSubmitted();
  };
  return <div><Label>UNDERSTAND YOU</Label><Card><p className="font-bold">Great choice.</p><p className="mt-2 text-sm leading-6 text-muted-foreground">{prompt || "Tell me about your experience and where you want practice."}</p></Card>
    <p className="mb-3 mt-7 text-xs font-bold text-muted-foreground">EXPERIENCE</p><div className="grid gap-3 md:grid-cols-3">{EXPERIENCES.map(([label, value]) =>
      <Choice key={value} disabled={busy || submitted} selected={experience === value} click={() => { setExperience(value); submitOnce(value, focus); }}>{label}</Choice>)}</div>
    <p className="mb-3 mt-7 text-xs font-bold text-muted-foreground">FOCUS AREA</p><div className="flex flex-wrap gap-2">{focusOptions.map((option) =>
      <button type="button" key={option} disabled={busy || submitted} onClick={() => { setFocus(option); submitOnce(experience, option); }} className={cn("min-h-11 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold transition hover:border-sky-400 disabled:opacity-60", focus === option && "border-sky-600 bg-sky-50 text-sky-700")}>{option}</button>)}</div>
    <div role="status" aria-live="polite" className={cn("mt-8 flex h-12 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors", submitted || busy ? "bg-sky-600 text-white" : "border border-dashed border-slate-300 bg-white text-slate-600")}>{submitted || busy ? "Preparing your scenario…" : "Choose both options to continue"}{(submitted || busy) && <span className="size-2 animate-pulse rounded-full bg-white/80" />}</div>
  </div>;
}
function Scenario({ prompt, turns, busy, send, limited }: { prompt: string; turns: Array<{ id: string; role: string; text: string }>; busy: boolean; send: (text: string) => void; limited: boolean }) {
  const scenario = prompt.replace(/^To make this recommendation less dependent on self-report, here’s one short scenario\. You can skip it if you prefer:\s*/i, "").trim();
  return <div><Label>PRACTICAL CHECK</Label><h2 className="mt-3 text-2xl font-semibold tracking-tight">Let’s try one practical scenario.</h2><p className="mt-2 text-sm text-muted-foreground">You can skip it if you prefer.</p>
    <div className="mt-5 rounded-2xl border border-slate-200 border-l-4 border-l-sky-600 bg-white p-5 shadow-sm sm:p-6"><p className="text-xs font-bold text-sky-700">SCENARIO</p><p className="mt-3 whitespace-pre-wrap break-words text-base font-medium leading-7">{scenario}</p></div>
    <p className="mt-5 text-xs leading-5 text-muted-foreground">Answer in your own words. There can be more than one approach.</p>
    <div role="log" aria-label="Scenario conversation" aria-live="polite" aria-relevant="additions text" className={cn("space-y-4", turns.length > 0 && "mt-5")}>
      {turns.filter(turn => turn.text).map(turn => turn.role === "user"
        ? <div key={turn.id} data-testid="scenario-answer" className="ml-auto w-fit max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-sky-600 px-5 py-3 text-sm leading-6 text-white">{turn.text}</div>
        : <div key={turn.id} data-testid="scenario-follow-up" className="rounded-2xl border border-sky-200 bg-sky-50 p-4 text-sm leading-6"><p className="text-xs font-bold text-sky-700">FOLLOW-UP</p><p className="mt-2 whitespace-pre-wrap break-words">{turn.text}</p></div>)}
    </div>
    <div className="mt-1 flex flex-wrap gap-2">{limited && <Button className="min-h-11" disabled={busy} onClick={() => send("Continue with limited evidence")}>Continue with limited evidence</Button>}<Button className="min-h-11" variant="outline" disabled={busy} onClick={() => send("I don’t know")}>I’m not sure</Button><Button className="min-h-11" variant="ghost" disabled={busy} onClick={() => send("skip")}>Skip scenario</Button></div>
    {busy && <div role="status" aria-live="polite" className="mt-4 rounded-2xl border bg-white p-4 text-sm"><p className="font-semibold">Reviewing your answer…</p><div className="mt-3 flex gap-1"><span className="size-2 animate-pulse rounded-full bg-sky-600" /><span className="size-2 animate-pulse rounded-full bg-sky-400" /><span className="size-2 animate-pulse rounded-full bg-sky-200" /></div></div>}
  </div>;
}
function Insight({ result, next }: { result: Result; next: () => void }) {
  return <div><Label>AI INSIGHT</Label><Card><p className="font-bold">Here’s what your response suggests.</p><p className="mt-2 text-xs text-muted-foreground">A directional estimate, not a full assessment.</p></Card>
    <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white px-5 pt-2 shadow-sm"><Row title="WHAT YOU SHOWED" text={result.strengths} /><Row title="WHAT TO PRACTICE NEXT" text={result.growth} /><Row title="OVERALL PRACTICAL LEVEL" text={result.level} strong highlight /></div>
    <Button className="mt-6 h-12 w-full rounded-xl bg-sky-600 hover:bg-sky-700" onClick={next}>See your recommended start <ChevronRight /></Button>
  </div>;
}
function Recommendation({ result, confirmed, outOfCoverage, confirm, adjust, restart, feedback, send, busy }: {
  result: Result; confirmed: string | null; outOfCoverage: boolean; confirm: () => void; adjust: () => void; restart: () => void; feedback: boolean; send: (text: string) => void; busy: boolean;
}) {
  if (feedback) return <div><Label>REVIEW YOUR RECOMMENDATION</Label><Card><h2 className="text-lg font-semibold">{FEEDBACK}</h2><div className="mt-4 flex flex-wrap gap-2"><Button className="min-h-11" variant="outline" disabled={busy} onClick={() => send("The level")}>Level</Button><Button className="min-h-11" variant="outline" disabled={busy} onClick={() => send("The connection to my goal")}>Connection to my goal</Button><Button className="min-h-11" variant="outline" disabled={busy} onClick={() => send("The suggested starting point")}>Suggested starting point</Button></div></Card></div>;
  if (outOfCoverage) return <div><Label>JOURNEY COMPLETE</Label><Card><p className="font-bold">No starting point is available for this goal yet.</p><p className="mt-2 text-sm text-muted-foreground">Restart to explore another supported goal.</p><Button variant="outline" className="mt-6 w-full" onClick={restart}><RotateCcw /> Restart Test</Button></Card></div>;
  return <div><Label>YOUR RECOMMENDED START</Label><div className="mt-4 rounded-2xl border-2 border-sky-600 bg-gradient-to-br from-white to-sky-50 p-5 shadow-sm sm:p-6"><p className="text-xs font-bold text-muted-foreground">RECOMMENDATION</p><h2 className="mt-2 text-xl font-bold leading-7 sm:text-2xl">{result.recommendation || "Your starting point"}</h2><p className="mt-6 inline-flex rounded-full bg-muted px-3 py-1 text-xs font-semibold">Course level: {!result.recommendationLevel || /^not verified\.?$/i.test(result.recommendationLevel) ? "not listed yet" : result.recommendationLevel}</p></div>
    <p className="mb-3 mt-6 text-xs font-bold">WHY THIS FITS YOU</p><div className="rounded-2xl border border-slate-200 bg-white px-5 shadow-sm"><Row title="Your practical evidence" text={result.strengths} /><Row title="What to develop" text={result.growth} /><Row title="Why this starting point" text={result.why} /></div>
    {confirmed ? <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-950"><div className="flex gap-3"><CheckCircle2 className="size-5 text-emerald-700" /><div><p className="text-sm font-bold">Recommendation confirmed</p><p className="mt-1 text-sm">Your assessment journey is complete.</p></div></div></div>
      : <><Button className="mt-5 h-12 w-full rounded-xl bg-sky-600 hover:bg-sky-700" onClick={confirm}>Confirm recommendation</Button><Button variant="outline" className="mt-3 h-12 w-full rounded-xl bg-white" onClick={adjust}>Adjust recommendation</Button></>}
  </div>;
}
function Row({ title, text, strong = false, highlight = false }: { title: string; text: string; strong?: boolean; highlight?: boolean }) {
  return <div className={cn("border-b py-5 last:border-0", highlight && "-mx-5 rounded-b-2xl border-0 bg-sky-50 px-5")}><p className="text-xs font-bold tracking-wide text-sky-700">{title}</p><p className={cn("mt-2 whitespace-pre-wrap text-sm leading-6", strong && "font-bold", highlight && "text-base text-slate-900")}>{text || "—"}</p></div>;
}
function Choice({ selected, click, children, disabled }: { selected: boolean; click: () => void; children: React.ReactNode; disabled?: boolean }) {
  return <button type="button" disabled={disabled} onClick={click} className={cn("flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-4 text-left text-sm transition hover:border-sky-400 disabled:opacity-60", selected && "border-sky-600 bg-sky-50 font-semibold text-sky-700")}><span className={cn("grid size-5 place-items-center rounded-full border-2", selected && "border-sky-600 bg-sky-600 text-white")}>{selected && <Check className="size-3" />}</span>{children}</button>;
}
function Label({ children }: { children: React.ReactNode }) { return <p className="text-xs font-bold text-sky-700">{children}</p>; }
function Card({ children }: { children: React.ReactNode }) { return <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">{children}</div>; }
function Composer({ value, disabled, placeholder, change, submit }: { value: string; disabled: boolean; placeholder: string; change: (value: string) => void; submit: () => void }) {
  return <form className="sticky bottom-0 z-20 shrink-0 border-t bg-white p-3 sm:px-8 pb-[max(0.75rem,env(safe-area-inset-bottom))]" onSubmit={(event) => { event.preventDefault(); submit(); }}><div className="mx-auto flex max-w-[776px] items-center gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm focus-within:border-sky-400 focus-within:ring-2 focus-within:ring-sky-100"><Input aria-label="Message XLabs AI Guide" placeholder={placeholder} value={value} onChange={(event) => change(event.target.value)} disabled={disabled} className="h-10 min-w-0 flex-1 border-0 bg-transparent shadow-none focus-visible:ring-0" /><Button type="submit" size="icon" disabled={!value.trim() || disabled} aria-label="Send message" className="bg-sky-600 hover:bg-sky-700"><SendIcon /></Button></div></form>;
}
