"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/**
 * Beheer: een medewerker met een rol uitnodigen of weghalen (lib/medewerkers). Dezelfde knoppen als SalesPartnerBeheer.tsx,
 * maar met de API en de teksten als prop, zodat de klantenservice (en later andere rollen) ze kunnen gebruiken.
 *   api:        bijvoorbeeld "/api/admin/klantenservice" (POST { email, naam?, aan })
 *   rol:        "klantenservicemedewerker"
 *   dashboard:  "zekerflex.com/klantenservice"
 */
export interface MedewerkerTeksten {
  api: string;
  rol: string;
  dashboard: string;
}

type Antwoord = { status?: "partner" | "uitgenodigd"; gemaild?: boolean; error?: { message?: string } };

export function medewerkerMelding(email: string, t: MedewerkerTeksten, a: Antwoord): string {
  if (a.status === "partner") {
    return a.gemaild
      ? `${email} had al een account en is nu ${t.rol}. De mail met de link naar ${t.dashboard} is verstuurd.`
      : `${email} had al een account en is nu ${t.rol}, maar de mail kon niet verstuurd worden. Geef zelf de link ${t.dashboard} door.`;
  }
  return `Uitnodiging gemaild naar ${email}. Zodra die persoon met dit e-mailadres een account maakt, staat de werkplek vanzelf aan.`;
}

async function stuur(api: string, body: unknown): Promise<{ fout: string | null; antwoord: Antwoord }> {
  const r = await fetch(api, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  const d = ((await r?.json().catch(() => null)) ?? {}) as Antwoord;
  return { fout: r?.ok ? null : (d.error?.message ?? "Dat lukte niet. Probeer het opnieuw."), antwoord: d };
}

function Fout({ tekst }: { tekst: string | null }) {
  if (!tekst) return null;
  return (
    <p role="alert" className="mt-1 text-xs" style={{ color: "var(--a-crit, #b42318)" }}>
      {tekst}
    </p>
  );
}

export function MedewerkerToevoegen({ teksten }: { teksten: MedewerkerTeksten }) {
  const router = useRouter();
  const [naam, setNaam] = useState("");
  const [email, setEmail] = useState("");
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState<string | null>(null);
  const [gelukt, setGelukt] = useState<string | null>(null);

  async function voegToe() {
    const adres = email.trim().toLowerCase();
    if (!adres) {
      setFout("Vul het e-mailadres van de medewerker in.");
      return;
    }
    setBezig(true);
    setGelukt(null);
    const { fout: f, antwoord } = await stuur(teksten.api, { email: adres, naam: naam.trim(), aan: true });
    setFout(f);
    if (!f) {
      setGelukt(medewerkerMelding(adres, teksten, antwoord));
      setEmail("");
      setNaam("");
      router.refresh();
    }
    setBezig(false);
  }

  return (
    <div>
      <div className="flex flex-wrap items-end gap-2">
        <div>
          <label htmlFor="mw-naam" className="block text-xs font-medium" style={{ color: "var(--a-mute)" }}>
            Naam (voor de aanhef in de mail)
          </label>
          <input id="mw-naam" type="text" className="a-input mt-1 w-auto min-w-[12rem]" value={naam} onChange={(e) => setNaam(e.target.value)} />
        </div>
        <div>
          <label htmlFor="mw-email" className="block text-xs font-medium" style={{ color: "var(--a-mute)" }}>
            E-mailadres van de medewerker
          </label>
          <input id="mw-email" type="email" className="a-input mt-1 w-auto min-w-[16rem]" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <button type="button" className="a-btn a-btn-primary" disabled={bezig} onClick={() => void voegToe()}>
          {bezig ? "Bezig…" : "Uitnodigen per mail"}
        </button>
      </div>
      <Fout tekst={fout} />
      {gelukt && (
        <p role="status" className="mt-2 text-xs" style={{ color: "var(--a-ok, #15803d)" }}>
          {gelukt}
        </p>
      )}
    </div>
  );
}

export function MedewerkerWeg({ teksten, email, naam }: { teksten: MedewerkerTeksten; email: string; naam: string }) {
  const router = useRouter();
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState<string | null>(null);

  async function weg() {
    if (!window.confirm(`${naam} is dan geen ${teksten.rol} meer en komt niet meer in de werkplek. Doorgaan?`)) return;
    setBezig(true);
    const { fout: f } = await stuur(teksten.api, { email, aan: false });
    setFout(f);
    if (!f) router.refresh();
    setBezig(false);
  }

  return (
    <div>
      <button type="button" className="a-btn a-btn-ghost text-xs" disabled={bezig || !email} onClick={() => void weg()}>
        Weghalen
      </button>
      <Fout tekst={fout} />
    </div>
  );
}

/** Een uitnodiging op de wachtlijst (nog geen account): de link opnieuw mailen of de uitnodiging intrekken. */
export function MedewerkerUitnodigingActies({ teksten, email, naam }: { teksten: MedewerkerTeksten; email: string; naam: string }) {
  const router = useRouter();
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState<string | null>(null);
  const [melding, setMelding] = useState<string | null>(null);

  async function doe(aan: boolean) {
    if (!aan && !window.confirm(`De uitnodiging voor ${email} intrekken? De link in de mail werkt dan niet meer.`)) return;
    setBezig(true);
    setMelding(null);
    const { fout: f } = await stuur(teksten.api, { email, naam, aan });
    setFout(f);
    if (!f) {
      setMelding(aan ? "Opnieuw gemaild." : null);
      router.refresh();
    }
    setBezig(false);
  }

  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      <button type="button" className="a-btn a-btn-ghost text-xs" disabled={bezig} onClick={() => void doe(true)}>
        Opnieuw mailen
      </button>
      <button type="button" className="a-btn a-btn-ghost text-xs" disabled={bezig} onClick={() => void doe(false)}>
        Intrekken
      </button>
      {melding && (
        <span role="status" className="text-xs" style={{ color: "var(--a-mute)" }}>
          {melding}
        </span>
      )}
      <Fout tekst={fout} />
    </div>
  );
}
