"use client";

import { useState } from "react";
import { useSiteT } from "@/components/marketing/SiteTaal";
import { TESTER_TEKSTEN } from "@/lib/marketing/app-installatie-teksten";

/** Aanmelden voor de besloten groep van de Android-app (21 nov 2026): het adres komt bij ZekerFlex op een lijst, zonder mailprogramma. */
export function TesterWordenForm() {
  const tx = useSiteT();
  const [email, setEmail] = useState("");
  const [stand, setStand] = useState<"leeg" | "bezig" | "klaar" | "fout">("leeg");
  const [fout, setFout] = useState("");

  async function verstuur(e: React.FormEvent) {
    e.preventDefault();
    setStand("bezig");
    const r = await fetch("/api/app/tester", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) }).catch(() => null);
    if (r?.ok) {
      setStand("klaar");
      return;
    }
    const d = r ? await r.json().catch(() => null) : null;
    setFout(d?.error?.message ?? tx(TESTER_TEKSTEN.mislukt));
    setStand("fout");
  }

  if (stand === "klaar") {
    return (
      <p role="status" className="mt-2 rounded-lg bg-white/[0.08] px-3 py-2 text-white">
        ✓ {tx(TESTER_TEKSTEN.gelukt)}
      </p>
    );
  }
  return (
    <form onSubmit={(e) => void verstuur(e)} className="mt-2 flex flex-wrap gap-2">
      <label className="sr-only" htmlFor="tester-email">
        {tx(TESTER_TEKSTEN.label)}
      </label>
      <input
        id="tester-email"
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="jouwnaam@gmail.com"
        autoComplete="email"
        className="min-w-0 flex-1 rounded-lg border border-white/20 bg-white/[0.06] px-3 py-2 text-sm text-white placeholder:text-white/40"
      />
      <button type="submit" disabled={stand === "bezig" || !email.trim()} className="btn-mint text-sm disabled:opacity-60">
        {stand === "bezig" ? tx(TESTER_TEKSTEN.bezig) : tx(TESTER_TEKSTEN.aanmelden)}
      </button>
      {stand === "fout" && (
        <p role="alert" className="w-full text-xs text-red-300">
          {fout}
        </p>
      )}
    </form>
  );
}
