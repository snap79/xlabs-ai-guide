"use client";

import { useChat } from "@ai-sdk/react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DEFAULT_MODEL } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { AlertCircle, Check, CheckCircle2, Copy, RotateCcw, SendIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Streamdown } from "streamdown";

const INTRODUCTION =
  "Hi, I’m the XLabs AI Guide. I’ll ask a few short questions and use one small practical scenario to suggest a suitable starting point. What would you like to improve?";

const CONFIRMATION_QUESTION =
  "Does this insight and recommended starting point feel appropriate for where you are now?";
const ASSESSMENT_CAUTION =
  "This is a directional estimate from one short scenario, not a complete assessment.";

const VERIFIED_RECOMMENDATIONS = [
  "HUB 06 — Container & K8s Basics",
  "HUB 07 — Kubernetes Interview",
  "Checkout Rollout Stuck After Release",
  "Kubernetes Service Has No Endpoints",
  "Payments Service Traffic Failing",
  "Checkout Pricing Shows Staging Discount",
  "Kubernetes Dedicated Node Scheduling",
  "Move Sensitive Data to Kubernetes Secret",
  "Refactor Deployment Configuration Using ConfigMap",
  "AI Image Classifier Productionization",
  "News Scraper Production Readiness",
  "Troubleshooting – Broken Linux Environment",
  "Troubleshooting – Broken Network Environment",
] as const;

function normalizeAssistantText(text: string) {
  const sanitized = text
    .replace(/This caution sentence is mandatory and must never be omitted\.\s*/gi, "")
    .replace(/Include the caution sentence above exactly once\. Do not expose this instruction\.\s*/gi, "")
    .replace(/\bThey identified\b/g, "You identified")
    .trim();
  if (
    sanitized.includes("## Recommended starting point") &&
    !sanitized.includes(ASSESSMENT_CAUTION)
  ) {
    return sanitized.replace(
      "## Recommended starting point",
      `${ASSESSMENT_CAUTION}\n\n## Recommended starting point`,
    );
  }
  return sanitized;
}

function getMessageText(message: { parts: Array<{ type: string; text?: string }> }) {
  return message.parts
    .filter((part) => part.type === "text")
    .map((part) => part.text ?? "")
    .join("\n");
}

export function Chat() {
  const [input, setInput] = useState("");
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");
  const [completedRecommendation, setCompletedRecommendation] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const copyResetRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { messages, error, sendMessage, regenerate, setMessages, stop, status, clearError } = useChat();
  const isBusy = status === "submitted" || status === "streaming";
  const latestAssistantMessage = [...messages].reverse().find((message) => message.role === "assistant");
  const latestAssistantText = latestAssistantMessage ? getMessageText(latestAssistantMessage) : "";
  const recommendedItem = VERIFIED_RECOMMENDATIONS.find((item) => latestAssistantText.includes(item)) ?? null;
  const isOutOfCoverage =
    !isBusy &&
    latestAssistantText.includes("enough verified XLabs catalog information") &&
    latestAssistantText.includes("recommend a specific starting point");
  const isAwaitingConfirmation =
    !completedRecommendation &&
    !isOutOfCoverage &&
    !isBusy &&
    latestAssistantText.includes(CONFIRMATION_QUESTION) &&
    recommendedItem !== null;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    return () => {
      if (copyResetRef.current) clearTimeout(copyResetRef.current);
    };
  }, []);

  const submitMessage = () => {
    const text = input.trim();
    if (!text || isBusy) return;
    sendMessage({ text }, { body: { modelId: DEFAULT_MODEL } });
    setInput("");
  };

  const handleRestart = () => {
    stop();
    clearError();
    setMessages([]);
    setInput("");
    setCopyState("idle");
    setCompletedRecommendation(null);
  };

  const handleConfirmRecommendation = () => {
    if (!recommendedItem || isBusy) return;
    clearError();
    setCompletedRecommendation(recommendedItem);
  };

  const handleAdjustRecommendation = () => {
    if (isBusy) return;
    sendMessage(
      { text: "Not quite. Please adjust the recommendation using what I have already shared." },
      { body: { modelId: DEFAULT_MODEL } },
    );
  };

  const handleCopyTranscript = async () => {
    const transcript = [
      `AI Guide: ${INTRODUCTION}`,
      ...messages.flatMap((message) => {
        const text = message.parts
          .filter((part) => part.type === "text")
          .map((part) =>
            message.role === "assistant"
              ? normalizeAssistantText(part.text)
              : part.text,
          )
          .join("\n")
          .trim();
        return text ? [`${message.role === "user" ? "Learner" : "AI Guide"}: ${text}`] : [];
      }),
      ...(completedRecommendation
        ? [
            "Learner: Yes, this fits.",
            `AI Guide: Recommendation confirmed — ${completedRecommendation}`,
          ]
        : []),
    ].join("\n\n");

    try {
      if (!navigator.clipboard) throw new Error("Clipboard API unavailable");
      await Promise.race([
        navigator.clipboard.writeText(transcript),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error("Clipboard API timed out")), 750),
        ),
      ]);
      setCopyState("copied");
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = transcript;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      const copied = document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopyState(copied ? "copied" : "failed");
    }

    if (copyResetRef.current) clearTimeout(copyResetRef.current);
    copyResetRef.current = setTimeout(() => setCopyState("idle"), 4000);
  };

  return (
    <main className="min-h-dvh bg-muted/30 px-0 sm:px-4 sm:py-6">
      <section className="mx-auto flex h-dvh w-full max-w-[430px] flex-col overflow-hidden bg-background sm:h-[min(932px,calc(100dvh-3rem))] sm:rounded-2xl sm:border sm:shadow-sm">
        <header className="flex shrink-0 items-center justify-between gap-3 border-b px-4 py-3">
          <div>
            <h1 className="text-base font-semibold tracking-tight">XLabs AI Guide</h1>
            <p className="text-xs text-muted-foreground">Short learning recommendation</p>
          </div>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" onClick={handleRestart} aria-label="Restart Test">
              <RotateCcw />
              <span className="hidden min-[390px]:inline">Restart Test</span>
            </Button>
            <Button variant="ghost" size="sm" onClick={handleCopyTranscript} aria-label="Copy Transcript">
              {copyState === "copied" ? <Check /> : <Copy />}
              <span className="hidden min-[390px]:inline">
                {copyState === "copied" ? "Copied" : copyState === "failed" ? "Copy failed" : "Copy Transcript"}
              </span>
              <span className="sr-only" aria-live="polite">
                {copyState === "copied" ? "Transcript copied" : copyState === "failed" ? "Copy failed" : "Copy Transcript"}
              </span>
            </Button>
          </div>
        </header>

        <div className="hide-scrollbar flex-1 overflow-y-auto px-4 py-5">
          <div className="flex flex-col gap-5">
            <Message role="assistant"><p>{INTRODUCTION}</p></Message>
            {messages.map((message) => (
              <Message key={message.id} role={message.role}>
                {message.parts.map((part, index) =>
                  part.type === "text" ? (
                    message.role === "assistant" ? (
                      <Streamdown key={`${message.id}-${index}`} isAnimating={status === "streaming" && message.id === messages.at(-1)?.id}>
                        {normalizeAssistantText(part.text)}
                      </Streamdown>
                    ) : (
                      <p key={`${message.id}-${index}`} className="whitespace-pre-wrap">{part.text}</p>
                    )
                  ) : null,
                )}
                {message.role === "assistant" &&
                  isBusy &&
                  message.id === messages.at(-1)?.id &&
                  !getMessageText(message).trim() && (
                    <div role="status" aria-live="polite" className="flex items-center gap-2 text-muted-foreground">
                      <span className="size-2 animate-pulse rounded-full bg-current" aria-hidden="true" />
                      <span>Reviewing your answer…</span>
                    </div>
                  )}
              </Message>
            ))}
            {isBusy && messages.at(-1)?.role === "user" && (
              <Message role="assistant">
                <div role="status" aria-live="polite" className="flex items-center gap-2 text-muted-foreground">
                  <span className="size-2 animate-pulse rounded-full bg-current" aria-hidden="true" />
                  <span>Reviewing your answer…</span>
                </div>
              </Message>
            )}
            {isAwaitingConfirmation && (
              <div className="ml-0 flex max-w-[88%] flex-col gap-2 rounded-2xl rounded-bl-md border bg-background p-3 shadow-sm">
                <p className="text-sm font-medium">Is this recommendation right for you?</p>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" onClick={handleConfirmRecommendation}>
                    <Check />
                    Yes, this fits
                  </Button>
                  <Button size="sm" variant="outline" onClick={handleAdjustRecommendation}>
                    Adjust recommendation
                  </Button>
                </div>
              </div>
            )}

            {isOutOfCoverage && (
              <section className="rounded-2xl border bg-muted/50 p-4">
                <p className="text-sm font-semibold">No verified starting point available</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  This journey is complete. Restart the guide to explore another learning goal.
                </p>
                <Button size="sm" variant="outline" className="mt-3" onClick={handleRestart}>
                  <RotateCcw />
                  Restart Test
                </Button>
              </section>
            )}

            {completedRecommendation && (
              <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-950">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-700" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">Recommendation confirmed</p>
                    <p className="mt-1 text-sm">{completedRecommendation}</p>
                    <Button asChild size="sm" className="mt-3">
                      <a href="https://xlabs.sh" target="_blank" rel="noreferrer">
                        Start Learning
                      </a>
                    </Button>
                  </div>
                </div>
              </section>
            )}
            <div ref={messagesEndRef} />
          </div>
        </div>

        {error && !completedRecommendation && (
          <div className="px-4 pb-3">
            <Alert variant="destructive">
              <AlertCircle />
              <AlertDescription className="flex items-center justify-between gap-3">
                <span>The guide could not respond. Retry once; if it continues, wait briefly and try again.</span>
                <Button variant="outline" size="sm" onClick={() => regenerate({ body: { modelId: DEFAULT_MODEL } })}>Retry</Button>
              </AlertDescription>
            </Alert>
          </div>
        )}

        <form
          className={cn(
            "shrink-0 border-t bg-background p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]",
            (completedRecommendation || isOutOfCoverage) && "hidden",
          )}
          onSubmit={(event) => { event.preventDefault(); submitMessage(); }}
        >
          <div className="flex items-center gap-2 rounded-xl border bg-background p-2 focus-within:ring-2 focus-within:ring-ring/30">
            <Input
              name="message"
              aria-label="Message XLabs AI Guide"
              placeholder="Type your answer…"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              disabled={isBusy}
              autoFocus
              className="h-10 flex-1 border-0 bg-transparent shadow-none focus-visible:ring-0"
            />
            <Button type="submit" size="icon" disabled={!input.trim() || isBusy} aria-label="Send message">
              <SendIcon />
            </Button>
          </div>
        </form>
      </section>
    </main>
  );
}

function Message({ role, children }: { role: string; children: React.ReactNode }) {
  const isLearner = role === "user";
  return (
    <article className={cn("flex flex-col gap-1", isLearner ? "items-end" : "items-start")}>
      <span className="px-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
        {isLearner ? "You" : "AI Guide"}
      </span>
      <div className={cn(
        "max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed",
        isLearner ? "rounded-br-md bg-foreground text-background" : "rounded-bl-md border bg-muted/50 text-foreground",
      )}>
        {children}
      </div>
    </article>
  );
}

