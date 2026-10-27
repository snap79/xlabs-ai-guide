"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export function BetaFeedback({ assessmentId }: { assessmentId: string }) {
  const [ratings, setRatings] = useState({ ease: "", accuracy: "", usefulness: "" });
  const [problem, setProblem] = useState("none");
  const [state, setState] = useState<"idle" | "saving" | "saved" | "failed">("idle");
  const labels = { ease: "Ease of use", accuracy: "How well did the result reflect your answers?", usefulness: "Usefulness of the recommendation" };
  return <section aria-label="Optional Beta feedback" className="mt-6 rounded-2xl border bg-white p-5">
    <h2 className="text-base font-bold">How was your Beta experience?</h2>
    <p className="mt-2 text-xs leading-5 text-slate-600">Optional, at any time during the pilot. We save ratings and usage numbers under your participant ID, not your conversation. Ratings are your opinion, not a verified accuracy score.</p>
    <form className="mt-4 space-y-4" onSubmit={async event => {
      event.preventDefault(); if (state === "saving") return; setState("saving");
      try {
        const response = await fetch("/api/beta/feedback", { method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ assessmentId, step: 5, feedback: { ease: Number(ratings.ease), accuracy: Number(ratings.accuracy), usefulness: Number(ratings.usefulness), problem } }),
          signal: AbortSignal.timeout(10000) });
        setState(response.ok ? "saved" : "failed");
      } catch { setState("failed"); }
    }}>
      {(Object.keys(labels) as Array<keyof typeof labels>).map(key => <label key={key} className="block text-sm font-medium">
        {labels[key]}
        <select required aria-label={labels[key]} disabled={state === "saving"} value={ratings[key]} onChange={event => { setRatings({ ...ratings, [key]: event.target.value }); setState("idle"); }} className="mt-1 block min-h-11 w-full rounded-md border bg-white px-3">
          <option value="">Choose a rating</option>
          {[1, 2, 3, 4, 5].map(rating => <option key={rating} value={rating}>{rating} / 5</option>)}
        </select>
      </label>)}
      <label className="block text-sm font-medium">Main issue, if any
        <select aria-label="Main issue, if any" disabled={state === "saving"} value={problem} onChange={event => { setProblem(event.target.value); setState("idle"); }} className="mt-1 block min-h-11 w-full rounded-md border bg-white px-3">
          <option value="none">No issue</option><option value="slow">Slow response</option><option value="error">An error prevented progress</option><option value="unclear">Instructions were unclear</option><option value="wrong-result">Result did not reflect my answers</option>
        </select>
      </label>
      <Button type="submit" disabled={state === "saving" || Object.values(ratings).some(value => !value)}>{state === "saving" ? "Saving…" : "Send feedback"}</Button>
      <p aria-live="polite" className="text-sm">{state === "saved" ? "Thank you. Your feedback was saved." : state === "failed" ? "Feedback could not be saved. Please try again during the pilot." : ""}</p>
    </form>
  </section>;
}
