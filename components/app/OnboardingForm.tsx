"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useI18n } from "@/components/i18n/I18nProvider";
import { useFT } from "@/components/i18n/useFT";
import { ThuisbasisVelden, controleerThuisbasisVooraf, useThuisbasisFout } from "@/components/app/ThuisbasisVelden";
import { AUTH, type AuthDict } from "@/lib/i18n/auth";
import { useDomein } from "@/components/i18n/useDomein";
import { IdScan, type ScanAfronden, type ScanAfrondenOverdracht, type ScanRoute, type ScanUitslag, type ScanWijze } from "@/components/app/IdScan";
import { WieBenJijKop } from "@/components/app/WieBenJijKop";
import { WieBenJijPersoon, type PersoonStand } from "@/components/app/WieBenJijPersoon";
import { IdKeuzeKaarten } from "@/components/app/WieBenJijIdKaarten";
import { leesDatum, stappenVoor, voegNaam, type WieStap } from "@/lib/onboarding/wie-ben-jij";
import { POORT_STAPPEN } from "@/lib/onboarding/werker-poort";
import type { VolgendeStap } from "@/lib/onboarding/volgende-stap";
import { controleerVeld, type VeldSleutel } from "@/lib/onboarding/velden";
import { OnderSheet } from "@/components/app/OnderSheet";
import { bevestigOverzicht, type OverzichtRij } from "@/lib/werker/bevestig-overzicht";
import { isMisluktReden, type KvkMisluktReden } from "@/lib/kvk/verzoek";
import { KvkHandPaneel } from "@/components/app/KvkHandPaneel";
import { SUPPORT_CHAT } from "@/lib/hulp/hulpjes";

interface Check {
  label: string;
  ok: boolean;
  detail: string;
}
interface Result {
  outcome: "verified" | "in_review" | "rejected";
  summary: string;
  kvkValid: boolean;
  companyName: string | null;
  checks: Check[];
  reasons: string[];
}

/** Foutmelding bij één veld (role="alert", gekoppeld via aria-describedby). */
function VeldFout({ veld, tekst }: { veld: VeldSleutel; tekst: string | undefined }) {
  if (!tekst) return null;
  return (
    <span id={`fout-${veld}`} role="alert" className="mt-1 block text-xs font-medium text-crit">
      {tekst}
    </span>
  );
}

export function OnboardingForm({
  defaultName,
  requireKvk = true,
  stripeIdentity = false,
  initial,
  persoon,
  beginStap,
  idKlaar = false,
  woonKlaar = false,
  kanSluiten = true,
  laatstePoging = null,
  wallet = null,
  bsnBekend = false,
  naId = null,
  inBehandeling = false,
  tochOpnieuw = "Toch opnieuw scannen",
  videoAan = false,
}: {
  /** de video-opname van de ID-controle (lib/kyc/video): de vlag id-video, door de pagina gelezen */
  videoAan?: boolean;
  /** stap 1 ("Hey! Wie ben jij?"): wat er al bewaard is */
  persoon: PersoonStand;
  /** de stap waar deze werker verdergaat */
  beginStap: WieStap;
  /** de identiteit is al bevestigd: dan geen ID-check meer */
  idKlaar?: boolean;
  /** de postcode van de thuisbasis is al bewaard: zonder KVK-vraag slaat "Verder" na stap 1 "Waar woon je?" over */
  woonKlaar?: boolean;
  /** de verplichte poort (lib/onboarding/werker-poort.ts) mag niet gesloten worden */
  kanSluiten?: boolean;
  /** de vorige ID-poging (uitslag en redenen), getoond in de ID-stap */
  laatstePoging?: ReactNode;
  /** de knop "Digitale ID-wallet" (vlag kyc-wallet), alleen in de ID-stap */
  wallet?: ReactNode;
  /** het BSN is al bekend: de uitzendnoot noemt het dan niet meer */
  bsnBekend?: boolean;
  /** de volgende open stap van de poort na de ID-scan (voor het eindscherm van de scan) */
  naId?: VolgendeStap | null;
  /** de vorige scan wacht op een medewerker: dan geen nieuwe scan aanbieden, alleen een klein "toch opnieuw" (17 nov 2026) */
  inBehandeling?: boolean;
  tochOpnieuw?: string;
  defaultName: string;
  requireKvk?: boolean;
  /** Stripe Identity staat aan en weigert niet: dan een klein linkje onder de twee keuzes (12 nov 2026). */
  stripeIdentity?: boolean;
  /** Eerder opgeslagen gegevens: iemand die later terugkomt, begint niet opnieuw. */
  initial?: { kvkNumber?: string; vatNumber?: string; postalCode?: string };
}) {
  const t = useDomein(AUTH, useI18n().locale).onb;
  const ft = useFT();
  const thuisbasisFout = useThuisbasisFout();
  const [biz, setBiz] = useState<"kvk" | "vat">(initial?.vatNumber && !initial.kvkNumber ? "vat" : "kvk");
  // per veld een foutmelding (role="alert"); gecontroleerd bij het verlaten van het veld en bij het versturen
  const [fouten, setFouten] = useState<Partial<Record<VeldSleutel, VeldSleutel>>>({});
  const [bewaard, setBewaard] = useState<string | null>(null);
  const w = ft.wie;
  const [stap, setStap] = useState<WieStap>(beginStap);
  const [persoonNu, setPersoonNu] = useState<PersoonStand>(persoon);
  // twee routes in de eigen ID-scan (Nederlands of buitenlands document), elk automatisch of zelf de foto maken; daarnaast
  // Stripe (als dat aanstaat). Geen bestandskeuze meer (13 nov 2026, eigenaar).
  const [route, setRoute] = useState<ScanRoute>("nl");
  const [wijze, setWijze] = useState<ScanWijze>("auto");
  // wat de werker verder instuurt, voor de controlestap aan het eind van de scan
  const [overzicht, setOverzicht] = useState<OverzichtRij[]>([]);
  const [scanOpen, setScanOpen] = useState(false);
  // wacht de vorige scan op een mens, dan pas na een klik op "toch opnieuw" de keuzekaarten
  const [tochScannen, setTochScannen] = useState(false);
  const naamNu = voegNaam(persoonNu.voornaam, persoonNu.achternaam) || defaultName;
  const stappen = stappenVoor({ idKlaar });
  const scanResult = useRef<Result | null>(null);
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [attempt, setAttempt] = useState(0); // bump to remount + clear the 3 capture slots
  // de vraag vóór het insturen: "Weet je zeker dat je alles hebt ingevuld?" (eigen dialoog, geen window.confirm)
  const [bevestig, setBevestig] = useState<{ m: "stripe"; rijen: OverzichtRij[] } | null>(null);
  // Een fout of "opgeslagen" staat bovenaan het formulier, de knoppen onderaan: in beeld brengen, anders lijkt er op de
  // telefoon niets te gebeuren (12 nov: in 15 van 43 sessies op Verificatie 3+ keer "Opslaan" achter elkaar).
  const meldingRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (error || bewaard) meldingRef.current?.scrollIntoView({ block: "center" });
  }, [error, bewaard]);
  // de automatische KVK-controle lukte niet: "met de hand laten controleren en verder" of "nummer aanpassen" (3 dec 2026,
  // eigenaar: anders haken werkers af of kiezen ze uitzendkracht). `verder` is wat "Verder" of "bewaar" daarna zou doen.
  const [kvkHand, setKvkHand] = useState<{ reden: KvkMisluktReden; nummer: string; verder: () => void } | null>(null);
  const kvkHandRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (kvkHand) kvkHandRef.current?.scrollIntoView({ block: "center" });
  }, [kvkHand]);


  const veldFout = (k: VeldSleutel): string | undefined => (fouten[k] ? t.err[k] : undefined);
  const veldAttrs = (k: VeldSleutel) => (fouten[k] ? { "aria-invalid": true as const, "aria-describedby": `fout-${k}` } : {});

  function controleerEen(k: VeldSleutel, waarde: string) {
    const f = controleerVeld(k, waarde);
    setFouten((o) => {
      const n = { ...o };
      if (f) n[k] = f;
      else delete n[k];
      return n;
    });
  }

  /**
   * Controleer de velden die bij deze actie horen. KVK/btw is sinds 13 nov altijd optioneel (86, eigenaar "veel te veel
   * vragen"): ingevuld wordt het gecontroleerd, leeg mag; het is pas nodig vóór de eerste klus (lib/fiscal/eligibility.ts).
   */
  function valideer(form: FormData, opties: { documenten: boolean }): boolean {
    const w = (n: string) => String(form.get(n) ?? "");
    const lijst: [VeldSleutel, string][] = [];
    // in Nederland komt de postcode uit het gekozen adres (ThuisbasisVelden); een adres in het buitenland controleert ThuisbasisVelden zelf
    if ((w("country") || "NL") === "NL") lijst.unshift(["postal", w("postalCode")]);
    if (requireKvk) {
      const waarde = biz === "kvk" ? w("kvkNumber") : w("vatNumber");
      if (waarde.trim()) lijst.push([biz, waarde]);
    }
    if (opties.documenten) {
      lijst.push(["docNumber", w("documentNumber")], ["expiry", w("documentExpiry")], ["name", w("nameOnDocument")]);
    }
    const nieuw: Partial<Record<VeldSleutel, VeldSleutel>> = {};
    for (const [k, v] of lijst) {
      const f = controleerVeld(k, v);
      if (f) nieuw[k] = f;
    }
    setFouten(nieuw);
    if (Object.keys(nieuw).length > 0) {
      setError(t.err.fix);
      return false;
    }
    return true;
  }

  /** "Verder" in stap 2 of "bewaar en ga later verder"; slaat het basisdeel op en doet dan `daarna`. */
  async function bewaarVoorLater(opties: { daarna?: () => void } = {}) {
    const form = formRef.current;
    if (busy || !form) return;
    setBewaard(null);
    setKvkHand(null);
    const bron = new FormData(form);
    if (!valideer(bron, { documenten: false })) return;
    const body = new FormData();
    for (const k of ["kvkNumber", "vatNumber", "postalCode", "city", "country", "houseNumber"]) {
      const v = bron.get(k);
      if (typeof v === "string" && v.trim()) body.set(k, v);
    }
    body.set("identityMethod", "bewaren");
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/onboarding", { method: "POST", body });
      const data = await res.json().catch(() => ({}));
      const verder =
        opties.daarna ??
        (() => {
          setBewaard(t.later.saved);
          router.refresh();
        });
      const kvk = (data as { kvk?: { stand?: string; reden?: unknown } | null }).kvk;
      if (!res.ok) {
        setError(thuisbasisFout(data) ?? data?.error?.message ?? t.later.failed);
      } else if (kvk?.stand === "mislukt" && isMisluktReden(kvk.reden)) {
        // alles is bewaard, alleen de KVK kon niet automatisch: eerst de keuze, dan pas verder
        setKvkHand({ reden: kvk.reden, nummer: String(bron.get("kvkNumber") ?? "").trim(), verder });
      } else {
        verder();
      }
    } catch {
      setError(t.offline);
    } finally {
      setBusy(false);
    }
  }

  /**
   * "Met de hand laten controleren en verder": het verzoek naar Beheer (lib/kvk/verzoek-server.ts), dan wat de werker wilde doen.
   * Hoort het nummer al bij een ander account ("dubbel"), dan "Neem contact op met ZekerFlex": hetzelfde verzoek, dan de supportchat.
   */
  async function vraagKvkHand() {
    if (!kvkHand || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/onboarding/kvk-handmatig", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ kvkNumber: kvkHand.nummer, reden: kvkHand.reden }),
      });
      if (!res.ok) {
        setError(t.kvkHand.mislukt);
        return;
      }
      const { verder, reden } = kvkHand;
      setKvkHand(null);
      if (reden === "dubbel") router.push(SUPPORT_CHAT);
      else verder();
    } catch {
      setError(t.offline);
    } finally {
      setBusy(false);
    }
  }

  /** "Nummer aanpassen": terug naar het KVK-veld (dat staat in de stap "Je werk en waar je woont"). */
  function kvkAanpassen() {
    setKvkHand(null);
    setError(null);
    setStap("woon");
    setTimeout(() => {
      const veld = formRef.current?.elements.namedItem("kvkNumber");
      if (veld instanceof HTMLInputElement) {
        veld.focus();
        veld.select();
      }
    }, 50);
  }

  /** De ID-scan levert foto's en documentgegevens; het basisformulier (KVK, postcode, IBAN) komt hier vandaan. */
  const afrondenViaScan: ScanAfronden = async (g) => {
    const form = formRef.current;
    if (!form) return { ok: false, fout: t.failed };
    const body = new FormData(form);
    body.set("documentType", g.documentType);
    body.set("documentNumber", g.documentNumber);
    body.set("documentExpiry", g.documentExpiry);
    body.set("nameOnDocument", g.nameOnDocument);
    body.set("documentFront", g.front);
    body.set("documentBack", g.back);
    body.set("selfie", g.selfie);
    // de tweede selfie met een gedraaid hoofd (bewegingscontrole): zonder die foto beslist altijd een medewerker
    if (g.selfie2) body.set("selfie2", g.selfie2);
    // het nummer van de video-opname van deze controle: de video zelf gaat apart naar /api/onboarding/video
    if (g.video) body.set("videoSessie", g.video.sessie);
    try {
      const res = await fetch("/api/onboarding", { method: "POST", body });
      const data = await res.json().catch(() => ({}));
      if (res.status === 413) return { ok: false, fout: t.tooBig };
      if (!res.ok) return { ok: false, fout: thuisbasisFout(data) ?? (data?.error?.message as string | undefined) ?? t.failed };
      // de selfie was niet goed genoeg maar de rest klopt (17 dec 2026): de scan vraagt zelf om een nieuwe selfie, met de tips
      if (data?.outcome === "selfie_opnieuw") {
        const regels = Array.isArray(data.reasons) ? (data.reasons as unknown[]).filter((x): x is string => typeof x === "string") : [];
        return { ok: false, fout: regels.join(" ") || (typeof data.summary === "string" ? data.summary : t.failed), selfieOpnieuw: true };
      }
      scanResult.current = data as Result;
      return { ok: true, uitslag: data as Result };
    } catch {
      return { ok: false, fout: t.scan.mislukt };
    }
  };

  /** Eén deel van de video-opname versturen (lib/kyc/video/upload.ts): naast het indienen, nooit er een voorwaarde van. */
  const stuurVideoDeel = (deel: FormData) => fetch("/api/onboarding/video", { method: "POST", body: deel });

  /** "Verder op je telefoon": het formulier gaat mee, de foto's en documentgegevens haalt de server van de telefoon. */
  const afrondenViaTelefoon: ScanAfrondenOverdracht = async () => {
    const form = formRef.current;
    if (!form) return { ok: false, fout: t.failed };
    const body = new FormData(form);
    body.set("overdracht", "1");
    try {
      const res = await fetch("/api/onboarding", { method: "POST", body });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return { ok: false, fout: thuisbasisFout(data) ?? (data?.error?.message as string | undefined) ?? t.failed };
      scanResult.current = data as Result;
      return { ok: true, uitslag: data as Result };
    } catch {
      return { ok: false, fout: t.scan.mislukt };
    }
  };

  function sluitScan(uitslag: ScanUitslag | null) {
    setScanOpen(false);
    const r = scanResult.current;
    if (!uitslag || !r) return;
    setResult(r);
    // ook bij "in behandeling": de poort van de app (lib/onboarding/werker-poort.ts) gaat dan open
    if (r.outcome !== "rejected") setTimeout(() => router.refresh(), 1500);
  }

  /** Een van de twee routes van de ID-scan starten (eerst de velden van stap 2 en het buitenlandse adres controleren). */
  async function startScan(r: ScanRoute, wz: ScanWijze) {
    const form = formRef.current;
    if (busy || !form) return;
    setBewaard(null);
    if (!valideer(new FormData(form), { documenten: false })) return;
    setError(null);
    scanResult.current = null;
    // een adres in het buitenland eerst controleren: anders blijkt pas ná de scan dat OSM het niet kent
    setBusy(true);
    const fout = await controleerThuisbasisVooraf(form, thuisbasisFout, t.failed);
    setBusy(false);
    if (fout) {
      setError(fout);
      return;
    }
    // alles wat de werker instuurt, voor de controlestap aan het eind van de scan (13 nov 2026, eigenaar: "alle gegevens
    // nog een keer zien en controleren voordat er ingediend wordt")
    const fd = new FormData(form);
    const veld = (n: string) => String(fd.get(n) ?? "").trim();
    const twee = (n: number) => String(n).padStart(2, "0");
    const geboren = leesDatum(persoonNu.geboortedatum);
    const rijen: OverzichtRij[] = [
      [w.persoon.voornaam, persoonNu.voornaam || "—"],
      [w.persoon.achternaam, persoonNu.achternaam || "—"],
      [w.persoon.geboortedatum, geboren ? `${twee(geboren.dag)}-${twee(geboren.maand)}-${geboren.jaar}` : "—"],
      [w.persoon.telefoon, [persoonNu.landnummer, persoonNu.telefoon].filter(Boolean).join(" ") || "—"],
    ];
    if (requireKvk) {
      const nr = veld(biz === "kvk" ? "kvkNumber" : "vatNumber");
      if (nr) rijen.push([biz === "kvk" ? t.kvkLabel : t.vatLabel, nr]);
    }
    const plaats = [veld("postalCode"), veld("city")].filter(Boolean).join(" ");
    if (plaats) rijen.push([ft.bevestig.postcode, plaats]);
    setOverzicht(rijen);
    setRoute(r);
    setWijze(wz);
    setScanOpen(true);
  }

  /**
   * Stripe: versturen naar dezelfde route als altijd. Eerst controleren, dan een overzicht tonen en vragen of alles is
   * ingevuld; pas na "Ja, insturen" (bevestigd = true) gaat het echt weg.
   */
  async function verstuur(m: "stripe", bevestigd = false) {
    const form = formRef.current;
    if (busy || !form) return;
    setBewaard(null);
    if (!valideer(new FormData(form), { documenten: false })) return;
    setError(null);
    const body = new FormData(form);
    body.set("identityMethod", "stripe");
    if (!bevestigd) {
      setBevestig({
        m,
        rijen: bevestigOverzicht({
          methode: m,
          veld: (n) => String(body.get(n) ?? ""),
          labels: { naam: t.nameOnDoc, soort: t.docType, nummer: t.docNumber, geldigTot: t.validUntil, kvk: t.kvkLabel, btw: t.vatLabel, postcode: ft.bevestig.postcode, fotos: ft.bevestig.fotos, methode: ft.bevestig.methode },
          soortNaam: "",
          bedrijf: requireKvk ? biz : null,
          fotoNamen: [],
          viaStripe: ft.bevestig.viaStripe,
        }),
      });
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/onboarding", { method: "POST", body });
      const data = await res.json().catch(() => ({}));
      if (res.status === 413) {
        setError(t.tooBig);
      } else if (!res.ok) {
        setError(thuisbasisFout(data) ?? data?.error?.message ?? t.failed);
      } else if (data.redirectUrl) {
        window.location.href = data.redirectUrl as string;
        return;
      } else {
        setResult(data as Result);
        if (data.outcome !== "rejected") setTimeout(() => router.refresh(), 1500);
      }
    } catch {
      setError(t.offline);
    } finally {
      setBusy(false);
    }
  }

  /** Enter in een veld: in stap 2 is dat "Verder". */
  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (stap === "woon") void naVolgende();
  }

  function naVolgende() {
    return bewaarVoorLater({
      // ID al af: dan is dit "Opslaan"; laat zien dat het gelukt is (vroeger alleen een stille refresh)
      daarna: () => {
        if (stappen.includes("id")) {
          setStap("id");
        } else {
          setBewaard(t.later.savedKlaar);
          router.refresh();
        }
      },
    });
  }

  function terug() {
    const i = stappen.indexOf(stap);
    if (i > 0) {
      setError(null);
      setStap(stappen[i - 1] ?? "persoon");
      // de eerste stap hier: terug naar de stap ervoor in de aanmelding (de branches), niet naar het dashboard (7 dec 2026,
      // eigenaar: "je kan niet een stap terug"). Wie al klaar is en alleen iets bijwerkt, gaat naar zijn dashboard.
    } else router.push(kanSluiten ? "/dashboard" : "/dashboard/start?opnieuw=1");
  }

  if (result) {
    const tone =
      result.outcome === "verified"
        ? { pill: "pill-ok", label: t.verified, ring: "border-ok/30 bg-ok/5" }
        : result.outcome === "rejected"
          ? { pill: "pill-crit", label: t.rejected, ring: "border-crit/30 bg-crit/5" }
          : { pill: "pill-warn", label: t.inReview, ring: "border-warn/30 bg-warn/5" };

    return (
      <div className="space-y-5">
        <div className={`card p-6 ${tone.ring}`}>
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">{t.result}</h2>
            <span className={tone.pill}>{tone.label}</span>
          </div>
          <p className="mt-2 text-sm text-ink-soft">{result.summary}</p>
          {result.companyName && (
            <p className="mt-1 text-xs text-neutralx-500">
              {t.company}: {result.companyName} · {result.kvkValid ? t.validated : t.notValidated}
            </p>
          )}
        </div>

        <div className="card overflow-hidden">
          <div className="border-b border-hair px-5 py-3 text-sm font-semibold">{t.checks}</div>
          <ul className="divide-y divide-hair">
            {result.checks.map((c) => (
              <li key={c.label} className="flex items-start gap-3 px-5 py-3">
                <span
                  className={`mt-0.5 grid h-5 w-5 flex-shrink-0 place-items-center rounded-full text-[11px] ${
                    c.ok ? "bg-ok text-white" : result.outcome === "in_review" ? "bg-warn text-white" : "bg-crit text-white"
                  }`}
                >
                  {c.ok ? "✓" : "!"}
                </span>
                <div>
                  <p className="text-sm font-medium text-ink">{c.label}</p>
                  <p className="text-xs text-neutralx-500">{c.detail}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        {result.outcome !== "verified" && (
          <div className="flex flex-wrap gap-3">
            {/* wacht een medewerker, dan geen "opnieuw proberen": de scan hoeft niet over (17 nov 2026) */}
            {result.outcome === "in_review" ? (
              <button type="button" onClick={() => router.push("/dashboard")} className="btn-primary">
                {t.toDashboard}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setResult(null);
                  formRef.current?.reset();
                  setAttempt((a) => a + 1);
                }}
                className="btn-primary"
              >
                {t.retry}
              </button>
            )}
            <a href="mailto:support@zekerflex.com" className="btn-ghost">
              {t.help}
            </a>
          </div>
        )}
        {result.outcome === "verified" && (
          <button type="button" onClick={() => router.refresh()} className="btn-primary">
            {t.toDashboard}
          </button>
        )}
      </div>
    );
  }

  const kopTitel = stap === "persoon" ? w.persoon.kop : stap === "woon" ? (requireKvk ? w.woon.kopBedrijf : w.woon.kop) : w.id.kop;
  const kopUitleg = stap === "persoon" ? w.persoon.uitleg : undefined;

  return (
    <section className="mx-auto w-full max-w-xl overflow-hidden rounded-2xl border border-hair bg-white shadow-sm">
      <WieBenJijKop
        titel={kopTitel}
        uitleg={kopUitleg}
        // één teller voor de hele aanmelding (13 nov 2026, fase A/B van d4): de vijf stappen van de poort, gelijk aan de
        // wizard op Klussen. Persoon en woon zijn samen "Je gegevens" (stap 3), de ID-check is "Je ID" (stap 4).
        aantal={POORT_STAPPEN.length}
        huidig={Math.max(0, POORT_STAPPEN.findIndex((p) => p.sleutel === (stap === "id" ? "identiteit" : "gegevens")))}
        stapNaam={stap === "id" ? ft.start.identiteitStep : ft.start.gegevensStep}
        teksten={w}
        onTerug={terug}
        onSluit={kanSluiten ? () => router.push("/dashboard") : undefined}
      />
      <div id="id-stap" tabIndex={-1} className="relative -mt-5 scroll-mt-4 rounded-t-3xl bg-white px-5 pb-6 pt-6 focus:outline-none">
        {stap === "persoon" && (
          <WieBenJijPersoon
            begin={persoonNu}
            onKlaar={(stand) => {
              setPersoonNu(stand);
              // de postcode is al bekend (bijv. getypt bij "Waar wil je klussen doen?") en er is geen KVK-vraag: dan niet
              // nog eens "Waar woon je?", meteen de ID-check (22 nov 2026, gebruikersonderzoek punt 6). Terug kan altijd.
              setStap(woonKlaar && !requireKvk && stappen.includes("id") ? "id" : "woon");
            }}
          />
        )}

        <OnderSheet open={bevestig !== null} titelId="bevestig-insturen-titel" beschrijvingId="bevestig-insturen-uitleg" titel={ft.bevestig.titel} onSluit={() => setBevestig(null)}>
          {bevestig && (
            <div className="overflow-y-auto px-6 pb-6">
              <p id="bevestig-insturen-uitleg" className="text-center text-sm leading-relaxed text-neutralx-600">{ft.bevestig.uitleg}</p>
              <dl className="mt-4 divide-y divide-hair rounded-xl border border-hair text-sm">
                {bevestig.rijen.map(([label, waarde]) => (
                  <div key={label} className="flex items-start justify-between gap-3 px-3 py-2">
                    <dt className="text-neutralx-500">{label}</dt>
                    <dd className="break-words text-right font-medium text-ink">{waarde}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-5 flex gap-2">
                <button type="button" onClick={() => setBevestig(null)} className="btn-ghost min-h-[44px] flex-1">
                  {ft.bevestig.terug}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    const m = bevestig.m;
                    setBevestig(null);
                    void verstuur(m, true);
                  }}
                  className="btn-trust min-h-[44px] flex-1 disabled:opacity-60"
                >
                  {ft.bevestig.ja}
                </button>
              </div>
            </div>
          )}
        </OnderSheet>

        <form ref={formRef} onSubmit={onSubmit} noValidate className={`space-y-6 ${stap === "persoon" ? "hidden" : ""}`}>
          {(error || bewaard) && (
            <div ref={meldingRef} className="space-y-2">
              {error && <p role="alert" className="rounded-xl bg-crit/10 px-3 py-2.5 text-sm text-crit">{error}</p>}
              {bewaard && <p role="status" className="rounded-xl bg-ok/10 px-3 py-2.5 text-sm text-ok">{bewaard}</p>}
            </div>
          )}

          {kvkHand && (
            <KvkHandPaneel
              paneelRef={kvkHandRef}
              reden={kvkHand.reden}
              texts={t.kvkHand}
              busy={busy}
              onHand={() => void vraagKvkHand()}
              onAanpassen={kvkAanpassen}
            />
          )}

          {/* stap 2: het bedrijf (zzp, flexwerker) en waar je woont; blijft in de pagina staan zodat de velden hun waarde houden */}
          <div hidden={stap !== "woon"} className="space-y-6">
            {requireKvk && (
              <fieldset className="space-y-4">
                <legend className="text-sm font-semibold text-ink">{t.business}</legend>
                <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label={t.regKind}>
                  {(
                    [
                      ["kvk", ...t.kvk],
                      ["vat", ...t.vat],
                    ] as const
                  ).map(([k, title, sub]) => (
                    <button
                      key={k}
                      type="button"
                      role="radio"
                      aria-checked={biz === k}
                      onClick={() => setBiz(k)}
                      className={`rounded-xl border px-3 py-2.5 text-left ${biz === k ? "border-brand-500 bg-brand-50" : "border-hairstrong"}`}
                    >
                      <span className="block text-sm font-semibold text-ink">{title}</span>
                      <span className="block text-xs text-neutralx-500">{sub}</span>
                    </button>
                  ))}
                </div>
                {biz === "kvk" ? (
                  <label className="block">
                    <span className="field-label">{t.kvkLabel}</span>
                    <input
                      key="kvk"
                      name="kvkNumber"
                      required
                      aria-required="true"
                      inputMode="numeric"
                      autoComplete="off"
                      placeholder="12345678"
                      defaultValue={initial?.kvkNumber ?? ""}
                      onBlur={(e) => controleerEen("kvk", e.target.value)}
                      {...veldAttrs("kvk")}
                      className="field-input"
                    />
                    <VeldFout veld="kvk" tekst={veldFout("kvk")} />
                    <span className="mt-1 block text-xs text-neutralx-400">{t.kvkLater} {t.kvkHint}</span>
                  </label>
                ) : (
                  <label className="block">
                    <span className="field-label">{t.vatLabel}</span>
                    <input
                      key="vat"
                      name="vatNumber"
                      required
                      aria-required="true"
                      placeholder="PL1234567890"
                      autoCapitalize="characters"
                      autoComplete="off"
                      defaultValue={initial?.vatNumber ?? ""}
                      onBlur={(e) => controleerEen("vat", e.target.value)}
                      {...veldAttrs("vat")}
                      className="field-input"
                    />
                    <VeldFout veld="vat" tekst={veldFout("vat")} />
                    <span className="mt-1 block text-xs text-neutralx-400">{t.vatHint}</span>
                  </label>
                )}
                {/* zonder KVK: de werkvorm Uitzendkracht (13 nov: flexwerker gekozen en dan verrast door de KVK-vraag) */}
                <p className="text-xs leading-relaxed text-neutralx-500">
                  {t.geenKvk}{" "}
                  <Link href="/dashboard/fiscaal" className="font-semibold text-brand-700 underline">
                    {t.geenKvkLink}
                  </Link>
                </p>
              </fieldset>
            )}

            {!requireKvk && (
              <p className="rounded-lg border border-hair bg-paper-soft px-3 py-2.5 text-xs leading-relaxed text-neutralx-500">
                {bsnBekend ? t.uitzendNoteZonderBsn : t.uitzendNote}
              </p>
            )}

            <fieldset className="space-y-4">
              <legend className="text-sm font-semibold text-ink">{t.home}</legend>
              <ThuisbasisVelden postcodeLabel={t.postal} begin={initial?.postalCode} fout={fouten.postal ? ft.thuisbasis.kiesAdres : undefined} />
            </fieldset>

            <button type="button" onClick={() => void naVolgende()} disabled={busy} className="btn-primary w-full">
              {busy ? t.later.busy : stappen.includes("id") ? w.woon.verder : w.woon.opslaanKlaar}
            </button>
            <div className="border-t border-hair pt-4">
              <button type="button" onClick={() => void bewaarVoorLater()} disabled={busy} className="btn-ghost w-full sm:w-auto">
                {busy ? t.later.busy : t.later.button}
              </button>
              <p className="mt-2 text-xs leading-relaxed text-neutralx-500">{t.later.hint}</p>
            </div>
          </div>

          {/* stap 3: de ID-check */}
          <div hidden={stap !== "id"} className="space-y-5" key={attempt}>
            {laatstePoging}
            {inBehandeling && !tochScannen ? (
              <button type="button" onClick={() => setTochScannen(true)} className="btn-ghost w-full sm:w-auto">
                {tochOpnieuw}
              </button>
            ) : (
              <IdKeuzeKaarten
                w={w.id}
                busy={busy}
                onStart={(r, wz) => void startScan(r, wz)}
                stripe={
                  stripeIdentity ? (
                    <button type="button" onClick={() => void verstuur("stripe")} disabled={busy} className="text-sm font-semibold text-brand-600 underline underline-offset-4 disabled:opacity-60">
                      {w.id.stripeLink}
                    </button>
                  ) : null
                }
              />
            )}
            <div className="border-t border-hair pt-4">
              <button type="button" onClick={() => void bewaarVoorLater()} disabled={busy} className="btn-ghost w-full sm:w-auto">
                {busy ? t.later.busy : t.later.button}
              </button>
              <p className="mt-2 text-xs leading-relaxed text-neutralx-500">{t.later.hint}</p>
            </div>
            <p className="text-xs leading-relaxed text-neutralx-400">{t.uploadNote}</p>
          </div>
        </form>
        {/* de digitale ID-wallet hoort bij de ID-check, niet bij "Wie ben jij?" (22 nov 2026, gebruikersonderzoek); buiten
            het formulier, want hij heeft een eigen <form> */}
        {stap === "id" && wallet ? <div className="mt-5">{wallet}</div> : null}
        {scanOpen && <IdScan t={t} naam={naamNu} route={route} wijze={wijze} overzicht={overzicht} naId={naId} onAfronden={afrondenViaScan} onAfrondenOverdracht={afrondenViaTelefoon} onSluiten={sluitScan} video={{ aan: videoAan, post: stuurVideoDeel }} />}
      </div>
    </section>
  );
}
