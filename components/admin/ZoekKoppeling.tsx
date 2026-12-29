"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

// De knoppen van Beheer → Zoekprestaties: cijfers verversen en Google koppelen of ontkoppelen.

async function stuur(url: string, method: "POST" | "DELETE", body?: unknown): Promise<string | null> {
  try {
    const res = await fetch(url, {
      method,
      ...(body === undefined ? {} : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
    });
    if (res.ok) return null;
    const j = (await res.json().catch(() => null)) as { error?: { message?: string } | string; message?: string } | null;
    const fout = typeof j?.error === "string" ? j.error : j?.error?.message;
    return fout ?? j?.message ?? "Dat is niet gelukt.";
  } catch {
    return "Geen verbinding. Probeer het opnieuw.";
  }
}

export function VerversKnop() {
  const router = useRouter();
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState<string | null>(null);
  const ververs = async () => {
    setBezig(true);
    const uit = await stuur("/api/admin/zoekprestaties/ververs", "POST");
    setFout(uit);
    setBezig(false);
    if (!uit) router.refresh();
  };
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <button type="button" className="a-button text-xs" onClick={() => void ververs()} disabled={bezig}>{bezig ? "Bezig…" : "Ververs nu"}</button>
      {fout ? <span role="alert" className="text-xs" style={{ color: "var(--a-crit)" }}>{fout}</span> : null}
    </span>
  );
}

export function GoogleKoppeling({ gekoppeld, uitOmgeving, eigendom }: { gekoppeld: boolean; uitOmgeving: boolean; eigendom: string }) {
  const router = useRouter();
  const [sleutel, setSleutel] = useState("");
  const [waarde, setWaarde] = useState(eigendom);
  const [bezig, setBezig] = useState(false);
  const [zeker, setZeker] = useState(false);
  const [melding, setMelding] = useState<{ fout: boolean; tekst: string } | null>(null);

  const klaar = (fout: string | null, goed: string) => {
    setBezig(false);
    setMelding(fout ? { fout: true, tekst: fout } : { fout: false, tekst: goed });
    if (!fout) router.refresh();
  };
  const bewaar = async () => {
    const nieuw = waarde.trim() !== eigendom;
    if (!sleutel.trim() && !nieuw) {
      setMelding({ fout: true, tekst: "Plak eerst de inhoud van het JSON-bestand in het tekstvak." });
      return;
    }
    setBezig(true);
    const fout = await stuur("/api/admin/zoekprestaties/koppeling", "POST", { sleutel, eigendom: waarde });
    if (!fout) setSleutel("");
    klaar(fout, "Bewaard.");
  };
  const weg = async () => {
    setBezig(true);
    setZeker(false);
    klaar(await stuur("/api/admin/zoekprestaties/koppeling", "DELETE"), "De koppeling is weggehaald.");
  };

  return (
    <div className="space-y-3">
      <label className="block text-[0.8125rem]" style={{ color: "var(--a-dim)" }}>
        {gekoppeld ? "Nieuw JSON-bestand van het service-account (alleen als je wilt wisselen)" : "Inhoud van het JSON-bestand van het service-account"}
        <textarea value={sleutel} onChange={(e) => setSleutel(e.target.value)} rows={4} spellCheck={false} autoComplete="off" className="a-input mt-1 block w-full font-mono text-xs" />
      </label>
      <label className="block text-[0.8125rem]" style={{ color: "var(--a-dim)" }}>
        Eigendom in Search Console
        <input value={waarde} onChange={(e) => setWaarde(e.target.value)} spellCheck={false} className="a-input mt-1 block w-full max-w-sm" />
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="a-button a-button-primary text-xs" onClick={() => void bewaar()} disabled={bezig}>{bezig ? "Bezig…" : "Bewaren"}</button>
        {gekoppeld && !uitOmgeving && !zeker ? <button type="button" className="a-button text-xs" onClick={() => setZeker(true)} disabled={bezig}>Koppeling weghalen</button> : null}
        {zeker ? (
          <>
            <button type="button" className="a-button text-xs" style={{ color: "var(--a-crit)" }} onClick={() => void weg()}>Ja, weghalen</button>
            <button type="button" className="a-button text-xs" onClick={() => setZeker(false)}>Annuleren</button>
          </>
        ) : null}
      </div>
      {melding ? (
        <p role={melding.fout ? "alert" : "status"} className="text-[0.8125rem]" style={{ color: melding.fout ? "var(--a-crit)" : "var(--a-ok-ink)" }}>{melding.tekst}</p>
      ) : null}
    </div>
  );
}
