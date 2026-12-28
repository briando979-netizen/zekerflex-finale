"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { useSiteT } from "@/components/marketing/SiteTaal";
import { vulInMet } from "@/lib/i18n/site";
import { NIEUWSBRIEF_TEKSTEN } from "@/lib/marketing/nieuwsbrief-teksten";

type State = "idle" | "sending" | "done" | "error";

/**
 * `toestemming`: een eigen tekst bij het vinkje voor een specifieke lijst; zonder: de gewone nieuwsbrieftekst.
 * De privacyverklaring staat er altijd achter.
 */
export function NewsletterSignup({ source = "footer", toestemming }: { source?: string; toestemming?: string }) {
  const tx = useSiteT();
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [state, setState] = useState<State>("idle");
  const [msg, setMsg] = useState("");
  // de foutmelding hoort bij het veld waar hij over gaat (schermlezers lezen hem dan voor bij dat veld)
  const foutId = useId();
  const [foutBij, setFoutBij] = useState<"vinkje" | "email" | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (state === "sending") return;
    if (!consent) {
      setState("error");
      setFoutBij("vinkje");
      setMsg(tx(NIEUWSBRIEF_TEKSTEN.vinkjeEerst));
      return;
    }
    setState("sending");
    setFoutBij(null);
    setMsg("");
    try {
      const res = await fetch("/api/nieuwsbrief", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, consent, source }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setState("error");
        setFoutBij(res.status === 422 ? "email" : null);
        setMsg(data?.error?.message ?? tx(NIEUWSBRIEF_TEKSTEN.misgegaan));
        return;
      }
      setState("done");
      setMsg(
        data?.alreadySubscribed
          ? tx(NIEUWSBRIEF_TEKSTEN.alIngeschreven)
          : tx(NIEUWSBRIEF_TEKSTEN.bijnaKlaar),
      );
      setEmail("");
      setConsent(false);
    } catch {
      setState("error");
      setMsg(tx(NIEUWSBRIEF_TEKSTEN.geenVerbinding));
    }
  }

  if (state === "done") {
    return (
      <p className="rounded-xl border border-brand-mint/30 bg-brand-mint/10 px-4 py-3 text-sm text-white/85">
        {msg}
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-2.5">
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          type="email"
          name="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="jouw@email.nl"
          // een placeholder is geen label (hij verdwijnt bij het typen): de naam voor schermlezers staat hier
          aria-label={tx(NIEUWSBRIEF_TEKSTEN.emailLabel)}
          autoComplete="email"
          aria-invalid={foutBij === "email" || undefined}
          aria-describedby={foutBij === "email" ? foutId : undefined}
          className="min-w-0 flex-1 rounded-full border border-white/15 bg-white/[0.06] px-4 py-2.5 text-sm text-white placeholder:text-white/60 focus:border-brand-mint/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-mint/70"
        />
        <button
          type="submit"
          disabled={state === "sending"}
          className="rounded-full bg-brand-mint px-5 py-2.5 text-sm font-bold text-ink transition hover:brightness-105 disabled:opacity-60"
        >
          {state === "sending" ? tx(NIEUWSBRIEF_TEKSTEN.bezig) : tx(NIEUWSBRIEF_TEKSTEN.inschrijven)}
        </button>
      </div>
      <label className="flex items-start gap-2 text-xs text-white/50">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => {
            setConsent(e.target.checked);
            if (e.target.checked && foutBij === "vinkje") {
              setFoutBij(null);
              setMsg("");
              setState("idle");
            }
          }}
          aria-invalid={foutBij === "vinkje" || undefined}
          aria-describedby={foutBij === "vinkje" ? foutId : undefined}
          className="mt-0.5 h-5 w-5 flex-shrink-0 accent-brand-mint"
        />
        <span>
          {toestemming !== undefined ? tx(toestemming) : tx(NIEUWSBRIEF_TEKSTEN.toestemming)}{" "}
          {vulInMet(tx(NIEUWSBRIEF_TEKSTEN.zieDe), {
            privacy: (
              <Link href="/privacy" className="underline hover:text-white/80">
                {tx(NIEUWSBRIEF_TEKSTEN.privacyverklaring)}
              </Link>
            ),
          })}
        </span>
      </label>
      {msg && state === "error" && (
        <p id={foutId} role="alert" className="text-xs text-red-300">
          {msg}
        </p>
      )}
    </form>
  );
}
