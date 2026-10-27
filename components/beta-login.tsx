"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function BetaLogin() {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return <main className="mx-auto max-w-md space-y-5 p-6">
    <a href="https://xlabs.sh/" referrerPolicy="no-referrer" className="inline-flex min-h-11 items-center text-sky-800 underline">Back to XLabs</a>
    <h1 className="text-xl font-bold">XLabs AI Guide — private Beta</h1>
    <p>Use your individual pilot access code. Do not share it.</p>
    <p className="text-sm">Join whenever suits you during the pilot. The pilot report records usage numbers and optional ratings under your participant ID, not conversation text. No appointment is required.</p>
    <p className="text-sm">Seven-day pilot · 3 assessments per day (UTC) · up to $0.01 AI allowance per assessment · $1 shared pilot allowance. Results are directional guidance, not certification.</p>
    <form className="space-y-4" onSubmit={async event => {
      event.preventDefault(); if (busy) return; setBusy(true); setError("");
      try {
        const response = await fetch("/api/beta/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }) });
        if (!response.ok) { setError(response.status === 401 ? "Invalid access code." : response.status === 403 ? "This pilot is closed or your access was revoked." : "Pilot access is temporarily unavailable. Please try again later."); return; }
        setCode(""); window.location.assign("/");
      } catch { setError("Could not connect. Please try again."); }
      finally { setBusy(false); }
    }}>
      <label htmlFor="pilot-code" className="block text-sm font-semibold">Pilot access code</label>
      <Input id="pilot-code" type="password" autoComplete="off" maxLength={43} required value={code} onChange={event => setCode(event.target.value)} />
      <Button type="submit" disabled={busy || code.length !== 43}>{busy ? "Signing in…" : "Enter Beta"}</Button>
      <p role="alert" className="text-sm text-red-800">{error}</p>
    </form>
  </main>;
}
