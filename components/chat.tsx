"use client";

import { useChat } from "@ai-sdk/react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DEFAULT_MODEL } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { AlertCircle, Check, Copy, RotateCcw, SendIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Streamdown } from "streamdown";

const INTRODUCTION =
  "Hi, I’m the XLabs AI Guide. I’ll ask a few short questions and use one small practical scenario to suggest a suitable starting point. What would you like to improve?";

export function Chat() {
  const [input, setInput] = useState("");
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const copyResetRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { messages, error, sendMessage, regenerate, setMessages, stop, status, clearError } = useChat();
  const isBusy = status === "submitted" || status === "streaming";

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
  };

  const handleCopyTranscript = async () => {
    const transcript = [
      `AI Guide: ${INTRODUCTION}`,
      ...messages.flatMap((message) => {
        const text = message.parts
          .filter((part) => part.type === "text")
          .map((part) => part.text)
          .join("\n")
          .trim();
        return text ? [`${message.role === "user" ? "Learner" : "AI Guide"}: ${text}`] : [];
      }),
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
                        {part.text}
                      </Streamdown>
                    ) : (
                      <p key={`${message.id}-${index}`} className="whitespace-pre-wrap">{part.text}</p>
                    )
                  ) : null,
                )}
              </Message>
            ))}
            <div ref={messagesEndRef} />
          </div>
        </div>

        {error && (
          <div className="px-4 pb-3">
            <Alert variant="destructive">
              <AlertCircle />
              <AlertDescription className="flex items-center justify-between gap-3">
                <span>Something went wrong. Please try again.</span>
                <Button variant="outline" size="sm" onClick={() => regenerate({ body: { modelId: DEFAULT_MODEL } })}>Retry</Button>
              </AlertDescription>
            </Alert>
          </div>
        )}

        <form
          className="shrink-0 border-t bg-background p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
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

