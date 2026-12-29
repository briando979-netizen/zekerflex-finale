"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Icoon } from "@/components/klantenservice/Icoon";
import { Verzonden } from "@/components/klantenservice/Verzonden";
import { HANDBOEK, KANAAL_LABEL, LABELS, TEAMS, geledenKort, initialen, isUitgesteld, type GesprekMeta, type Kanaal, type Team } from "@/lib/klantenservice/model";
import type { Agent, InboxGesprek, InboxRij } from "@/lib/klantenservice/inbox-server";
import type { KlantKaart, ZoekTreffer } from "@/lib/klantenservice/klant-server";

// ---------------------------------------------------------------------------
// De inbox van de klantenservice (/klantenservice), 12 dec 2026, naar het voorbeeld van de eigenaar: vijf kolommen onder een
// bovenbalk in de merkkleur. Links een pictogrammenbalk en de mappen (toegekend aan mij, niet toegekend, alles; teams; agents),
// in het midden de gesprekkenlijst en het gesprek met het antwoordvak (Reageren / Doorsturen / Notitie), rechts het klantpaneel
// met de ZekerFlex-gegevens van de werker of het bedrijf. Alle gegevens komen van /api/klantenservice/* (lib/klantenservice).
// ---------------------------------------------------------------------------

type Map = "mij" | "volgend" | "nietToegekend" | "alles" | "uitgesteld" | "gesloten";
type Tab = "reageren" | "doorsturen" | "notitie";
type Sortering = "nieuw" | "oud" | "ongelezen";
const SORTERING_SLEUTEL = "zf-ks-sortering";
/** tijd in ms; een onleesbare datum telt als heel oud, zodat de volgorde nooit door de war raakt */
const tijdMs = (iso: string): number => {
  const t = Date.parse(iso);
  return Number.isFinite(t) ? t : 0;
};
/** de vaste antwoorden uit het handboek, voor de knop "Standaardantwoord invoegen" */
const VASTE_ANTWOORDEN = HANDBOEK.flatMap((d) => d.antwoorden ?? []);

interface Ik {
  userId: string;
  naam: string;
  beheer: boolean;
}
interface Lijst {
  rijen: InboxRij[];
  ontbreekt: Kanaal[];
  agents: Agent[];
  ik: Ik;
}
interface MailInhoud {
  text: string;
  html?: string;
  attachments: { index: number; filename: string; size?: number; contentType?: string }[];
}

const MAPPEN: { id: Map; label: string; icoon: string }[] = [
  { id: "mij", label: "Toegekend aan mij", icoon: "contacten" },
  { id: "volgend", label: "Volgend", icoon: "oog" },
  { id: "nietToegekend", label: "Niet toegekend", icoon: "inbox" },
  { id: "alles", label: "Alles", icoon: "kanalen" },
  { id: "uitgesteld", label: "Uitgesteld", icoon: "klok" },
  { id: "gesloten", label: "Gesloten", icoon: "archief" },
];

const KANAAL_ICOON: Record<Kanaal, string> = { webchat: "web", mail: "mail", telefoon: "telefoon", app: "app" };

const TOON: Record<string, string> = {
  rood: "bg-crit/10 text-crit",
  groen: "bg-ok/10 text-ok",
  blauw: "bg-plan-soft text-plan-ink",
  paars: "bg-trust-soft text-trust-ink",
  grijs: "bg-neutralx-100 text-neutralx-700",
  oranje: "bg-warn/10 text-warn",
};
const labelToon = (naam: string): string => TOON[LABELS.find((l) => l.naam === naam)?.toon ?? "grijs"] ?? TOON.grijs!;

const tijdLang = (iso: string): string => new Date(iso).toLocaleString("nl-NL", { timeZone: "Europe/Amsterdam", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const datumKort = (iso: string | null | undefined): string => (iso ? new Date(iso).toLocaleDateString("nl-NL", { timeZone: "Europe/Amsterdam", day: "numeric", month: "short", year: "numeric" }) : "–");

async function post<T>(url: string, body: unknown): Promise<{ ok: true; data: T } | { ok: false; fout: string }> {
  const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  const d = (await r?.json().catch(() => null)) as (T & { error?: { message?: string } }) | null;
  if (!r?.ok) return { ok: false, fout: d?.error?.message ?? "Dat lukte niet. Probeer het opnieuw." };
  return { ok: true, data: d as T };
}

function Avatar({ naam, online, groot = false }: { naam: string; online?: boolean | undefined; groot?: boolean }) {
  const maat = groot ? "h-16 w-16 text-xl" : "h-9 w-9 text-xs";
  return (
    <span className={`relative inline-flex ${maat} shrink-0 items-center justify-center rounded-full bg-brand-100 font-semibold text-brand-700`}>
      {initialen(naam)}
      {online !== undefined && <span className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white ${online ? "bg-ok" : "bg-neutralx-300"}`} aria-label={online ? "online" : "offline"} />}
    </span>
  );
}

function Pil({ tekst, toon }: { tekst: string; toon: string }) {
  return <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${toon}`}>{tekst}</span>;
}

function RondeKnop({ icoon, label, onClick, actief = false, href, badge, menuKnop = false }: { icoon: string; label: string; onClick?: () => void; actief?: boolean; href?: string; badge?: number; menuKnop?: boolean }) {
  const klas = `relative inline-flex h-9 w-9 items-center justify-center rounded-full border transition ${actief ? "border-brand-600 bg-brand-600 text-white" : "border-hair bg-white text-neutralx-700 hover:border-brand-300 hover:text-brand-700"}`;
  const inhoud = (
    <>
      <Icoon naam={icoon} />
      {!!badge && <span className="absolute -right-1 -top-1 min-w-[18px] rounded-full bg-crit px-1 text-center text-[10px] font-bold leading-[18px] text-white">{badge}</span>}
    </>
  );
  return href ? (
    <Link href={href} title={label} aria-label={label} className={klas}>
      {inhoud}
    </Link>
  ) : (
    <button type="button" title={label} aria-label={label} onClick={onClick} className={klas} {...(menuKnop ? { "data-menuknop": "" } : {})}>
      {inhoud}
    </button>
  );
}

/** `ingebed`: de inbox staat in het beheer (/admin/klantenservice-inbox). Hij vult dan het vlak dat hij krijgt in plaats van het
 *  hele scherm, en laat "Beheer" en "Uitloggen" weg: die heeft het beheer zelf. */
export function Inbox({ ik: ikStart, ingebed = false }: { ik: Ik; ingebed?: boolean }) {
  const thuis = ingebed ? "/admin/klantenservice-inbox" : "/klantenservice";
  // in het beheer staat er al een <main>; twee in elkaar mag niet
  const Midden = ingebed ? "div" : "main";
  const zoekVeld = useRef<HTMLInputElement>(null);
  const [lijst, setLijst] = useState<Lijst | null>(null);
  const [laadFout, setLaadFout] = useState<string | null>(null);
  const [map, setMap] = useState<Map>("alles");
  // de map "Verzonden" (27 dec 2026): wat ZekerFlex mailde, los van de gesprekken (components/klantenservice/Verzonden.tsx)
  const [verzonden, setVerzonden] = useState(false);
  const [team, setTeam] = useState<Team | null>(null);
  const [agentFilter, setAgentFilter] = useState<string | null>(null);
  const [kanaal, setKanaal] = useState<Kanaal | null>(null);
  const [labelFilter, setLabelFilter] = useState<string | null>(null);
  const [zoek, setZoek] = useState("");
  const [treffers, setTreffers] = useState<ZoekTreffer[]>([]);
  const [actief, setActief] = useState<string | null>(null);
  const [gesprek, setGesprek] = useState<InboxGesprek | null>(null);
  const [klant, setKlant] = useState<KlantKaart | null>(null);
  const [klantLaden, setKlantLaden] = useState(false);
  const [mailInhoud, setMailInhoud] = useState<MailInhoud | null>(null);
  const [tab, setTab] = useState<Tab>("reageren");
  const [tekst, setTekst] = useState("");
  const [doorsturenAan, setDoorsturenAan] = useState("");
  const [bezig, setBezig] = useState(false);
  const [melding, setMelding] = useState<{ fout: boolean; tekst: string } | null>(null);
  const [menu, setMenu] = useState<"toewijzen" | "label" | "uitstellen" | "meer" | "filter" | "antwoorden" | "meldingen" | null>(null);
  const [alleenOngelezen, setAlleenOngelezen] = useState(false);
  const [sortering, setSortering] = useState<Sortering>("nieuw");
  const [opstellen, setOpstellen] = useState<{ aan: string; onderwerp: string; tekst: string } | null>(null);
  const [toonMappen, setToonMappen] = useState(true);
  const [toonKlant, setToonKlant] = useState(true);
  const [groot, setGroot] = useState(false);
  const [paneel, setPaneel] = useState<"profiel" | "notities" | "bijlagen" | "gesprekken">("profiel");
  const [blokken, setBlokken] = useState<Record<string, boolean>>({ geluk: true, sessie: true, profiel: true, activiteit: true, tags: true, bedrijf: true });
  const [rapport, setRapport] = useState(false);
  const scroll = useRef<HTMLDivElement>(null);
  const ik = lijst?.ik ?? ikStart;

  // In het beheer gaat er ruimte af voor het beheermenu (en de breekpunten hieronder kijken naar het hele venster): op een
  // kleiner scherm beginnen de mappen en het klantpaneel dicht. Met de knoppen in de bovenbalk gaan ze weer open.
  useEffect(() => {
    if (!ingebed) return;
    if (window.innerWidth < 1280) setToonMappen(false);
    if (window.innerWidth < 1600) setToonKlant(false);
  }, [ingebed]);

  // --- laden ---------------------------------------------------------------------------------------------------------------
  // Elke 20 s opnieuw. Mislukt een verversing terwijl de lijst er al staat, dan blijft de lijst staan en komt er alleen een
  // kleine melding bij; de rode fout is er alleen als er nog niets is geladen (12 dec 2026, melding van de eigenaar).
  const laadLijst = useCallback(async () => {
    const r = await fetch("/api/klantenservice/inbox", { cache: "no-store" }).catch(() => null);
    const d = r?.ok ? ((await r.json().catch(() => null)) as Lijst | null) : null;
    if (!d || !Array.isArray(d.rijen)) {
      setLaadFout((cur) => cur ?? "mislukt");
      return;
    }
    setLijst(d);
    setLaadFout(null);
  }, []);
  // de gekozen volgorde onthouden op dit apparaat
  useEffect(() => {
    const v = typeof window !== "undefined" ? window.localStorage.getItem(SORTERING_SLEUTEL) : null;
    if (v === "nieuw" || v === "oud" || v === "ongelezen") setSortering(v);
  }, []);
  useEffect(() => {
    window.localStorage.setItem(SORTERING_SLEUTEL, sortering);
  }, [sortering]);
  // Een open menu gaat dicht bij een klik ernaast of met Escape (16 dec 2026: menu's bleven open staan en lagen over elkaar).
  useEffect(() => {
    if (!menu) return;
    const klik = (e: MouseEvent) => {
      const t = e.target as Element | null;
      if (t?.closest?.('[role="menu"],[data-menuknop]')) return;
      setMenu(null);
    };
    const toets = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenu(null);
    };
    document.addEventListener("mousedown", klik);
    document.addEventListener("keydown", toets);
    return () => {
      document.removeEventListener("mousedown", klik);
      document.removeEventListener("keydown", toets);
    };
  }, [menu]);
  useEffect(() => {
    void laadLijst();
    const t = setInterval(() => void laadLijst(), 20_000);
    return () => clearInterval(t);
  }, [laadLijst]);

  const laadGesprek = useCallback(async (id: string) => {
    setGesprek(null);
    setMailInhoud(null);
    setKlant(null);
    setMelding(null);
    const r = await fetch(`/api/klantenservice/inbox?id=${encodeURIComponent(id)}`, { cache: "no-store" }).catch(() => null);
    const d = (await r?.json().catch(() => null)) as { gesprek: InboxGesprek; klant: KlantKaart | null; error?: { message?: string } } | null;
    if (!r?.ok || !d) {
      setMelding({ fout: true, tekst: d?.error?.message ?? "Dit gesprek kon niet worden geladen." });
      return;
    }
    setGesprek(d.gesprek);
    setKlant(d.klant);
    if (d.gesprek.mail) {
      const m = await fetch(`/api/klantenservice/mail/inbox/${d.gesprek.mail.uid}`, { cache: "no-store" }).catch(() => null);
      const inhoud = (await m?.json().catch(() => null)) as MailInhoud | null;
      if (m?.ok && inhoud) setMailInhoud({ text: String(inhoud.text ?? ""), attachments: Array.isArray(inhoud.attachments) ? inhoud.attachments : [], ...(typeof inhoud.html === "string" ? { html: inhoud.html } : {}) });
      else setMailInhoud({ text: "De tekst van deze mail kon niet worden geladen.", attachments: [] });
      // gelezen: de stip in de lijst volgt meteen
      setLijst((cur) => (cur ? { ...cur, rijen: cur.rijen.map((x) => (x.id === id ? { ...x, ongelezen: false } : x)) } : cur));
    }
  }, []);
  useEffect(() => {
    if (actief) void laadGesprek(actief);
  }, [actief, laadGesprek]);
  useEffect(() => {
    scroll.current?.scrollTo({ top: scroll.current.scrollHeight });
  }, [gesprek, mailInhoud]);

  // de zoekbalk: ook accounts (gebruikers en bedrijven) zoeken, na 2 tekens
  useEffect(() => {
    const q = zoek.trim();
    if (q.length < 2) {
      setTreffers([]);
      return;
    }
    const t = setTimeout(async () => {
      const r = await fetch(`/api/klantenservice/klant?q=${encodeURIComponent(q)}`, { cache: "no-store" }).catch(() => null);
      const d = (await r?.json().catch(() => null)) as { treffers?: ZoekTreffer[] } | null;
      setTreffers(d?.treffers ?? []);
    }, 300);
    return () => clearTimeout(t);
  }, [zoek]);

  async function openKlant(userId: string) {
    setKlantLaden(true);
    const r = await fetch(`/api/klantenservice/klant?userId=${encodeURIComponent(userId)}`, { cache: "no-store" }).catch(() => null);
    const d = (await r?.json().catch(() => null)) as { klant: KlantKaart | null } | null;
    setKlant(d?.klant ?? null);
    setKlantLaden(false);
    setToonKlant(true);
    if (ingebed && window.innerWidth < 1600) setToonMappen(false);
    setPaneel("profiel");
  }

  // --- de lijst filteren -----------------------------------------------------------------------------------------------------
  const nu = Date.now();
  const rijen = useMemo(() => lijst?.rijen ?? [], [lijst]);
  const zichtbaar = useMemo(() => {
    const q = zoek.trim().toLowerCase();
    return rijen.filter((r) => {
      const m = r.meta;
      const gesloten = !!m.geslotenOp || (r.kanaalStand === "gesloten" && r.kanaal !== "telefoon");
      const uitgesteld = isUitgesteld(m, nu);
      if (map === "gesloten") {
        if (!gesloten) return false;
      } else if (map === "uitgesteld") {
        if (!uitgesteld) return false;
      } else {
        if (gesloten || uitgesteld) return false;
        if (map === "mij" && m.toegewezenAan !== ik.userId) return false;
        if (map === "volgend" && !m.volgers.includes(ik.userId)) return false;
        if (map === "nietToegekend" && m.toegewezenAan) return false;
      }
      if (team && m.team !== team) return false;
      if (agentFilter && m.toegewezenAan !== agentFilter) return false;
      if (kanaal && r.kanaal !== kanaal) return false;
      if (labelFilter && !m.labels.includes(labelFilter)) return false;
      if (alleenOngelezen && !r.ongelezen) return false;
      if (q && !`${r.naam} ${r.sub} ${r.voorbeeld} ${r.zaakNummer ?? ""} ${m.labels.join(" ")}`.toLowerCase().includes(q)) return false;
      return true;
    }).sort((a, b) => {
      if (sortering === "oud") return tijdMs(a.tijd) - tijdMs(b.tijd) || a.id.localeCompare(b.id);
      if (sortering === "ongelezen") return Number(b.ongelezen) - Number(a.ongelezen) || tijdMs(b.tijd) - tijdMs(a.tijd) || a.id.localeCompare(b.id);
      return tijdMs(b.tijd) - tijdMs(a.tijd) || a.id.localeCompare(b.id);
    });
  }, [rijen, map, team, agentFilter, kanaal, labelFilter, zoek, ik.userId, nu, alleenOngelezen, sortering]);

  const telling = useMemo(() => {
    const open = rijen.filter((r) => !r.meta.geslotenOp && !(r.kanaalStand === "gesloten" && r.kanaal !== "telefoon") && !isUitgesteld(r.meta, nu));
    const perTeam = new Map<string, number>();
    for (const r of open) if (r.meta.team) perTeam.set(r.meta.team, (perTeam.get(r.meta.team) ?? 0) + 1);
    return {
      mij: open.filter((r) => r.meta.toegewezenAan === ik.userId).length,
      volgend: open.filter((r) => r.meta.volgers.includes(ik.userId)).length,
      nietToegekend: open.filter((r) => !r.meta.toegewezenAan).length,
      alles: open.length,
      uitgesteld: rijen.filter((r) => isUitgesteld(r.meta, nu)).length,
      gesloten: rijen.length - open.length - rijen.filter((r) => isUitgesteld(r.meta, nu)).length,
      ongelezen: open.filter((r) => r.ongelezen).length,
      ongelezenRijen: open.filter((r) => r.ongelezen).sort((a, b) => tijdMs(b.tijd) - tijdMs(a.tijd)).slice(0, 12),
      spoed: open.filter((r) => r.meta.labels.includes("Spoed")).length,
      perTeam,
      perKanaal: (["webchat", "mail", "telefoon", "app"] as Kanaal[]).map((k) => ({ kanaal: k, n: open.filter((r) => r.kanaal === k).length })),
    };
  }, [rijen, ik.userId, nu]);

  // --- acties op het gesprek -----------------------------------------------------------------------------------------------
  function zetMeta(id: string, meta: GesprekMeta) {
    setLijst((cur) => (cur ? { ...cur, rijen: cur.rijen.map((x) => (x.id === id ? { ...x, meta } : x)) } : cur));
    setGesprek((cur) => (cur && cur.rij.id === id ? { ...cur, rij: { ...cur.rij, meta } } : cur));
  }
  async function meta(wijziging: Record<string, unknown>, id: string | null = actief) {
    if (!id) return;
    setMenu(null);
    const r = await post<{ meta: GesprekMeta }>("/api/klantenservice/inbox/meta", { id, wijziging });
    if (!r.ok) {
      setMelding({ fout: true, tekst: r.fout });
      return;
    }
    zetMeta(id, r.data.meta);
  }

  async function sluit() {
    if (!gesprek) return;
    setBezig(true);
    if (gesprek.webchatId) await post("/api/klantenservice/webchat", { action: "close", id: gesprek.webchatId });
    if (gesprek.mail) await post(`/api/klantenservice/mail/inbox/${gesprek.mail.uid}`, { actie: "afhandelen" });
    // de chat in de app: de zaak gaat dicht en de gebruiker krijgt de vraag om een cijfer
    if (appZaak) await post("/api/klantenservice/app", { actie: "sluiten", zaakId: appZaak });
    await meta({ actie: "sluiten" });
    setBezig(false);
    setMelding({ fout: false, tekst: "Gesprek gesloten." });
    void laadLijst();
  }

  async function heropen() {
    if (!gesprek) return;
    setBezig(true);
    if (appZaak) await post("/api/klantenservice/app", { actie: "heropenen", zaakId: appZaak });
    await meta({ actie: "heropenen" });
    setBezig(false);
    void laadLijst();
  }

  async function verstuur() {
    if (!gesprek || !tekst.trim()) return;
    setBezig(true);
    setMelding(null);
    const rij = gesprek.rij;
    let r: { ok: true; data: unknown } | { ok: false; fout: string };
    if (tab === "notitie") {
      r = await post("/api/klantenservice/inbox/meta", { id: rij.id, wijziging: { actie: "notitie", tekst } });
      if (r.ok) zetMeta(rij.id, (r.data as { meta: GesprekMeta }).meta);
    } else if (tab === "doorsturen") {
      const aan = doorsturenAan.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(aan)) {
        setMelding({ fout: true, tekst: "Vul het e-mailadres in waar het gesprek naartoe moet." });
        setBezig(false);
        return;
      }
      const transcript = gesprek.mail ? (mailInhoud?.text ?? "") : gesprek.berichten.map((b) => `${b.naam} (${tijdLang(b.at)}):\n${b.tekst}`).join("\n\n");
      r = await post("/api/klantenservice/mail/send", { to: aan, subject: `Fwd: ${gesprek.mail?.onderwerp || `${KANAAL_LABEL[rij.kanaal]} met ${rij.naam}`}`, text: `${tekst.trim()}\n\n---------- Doorgestuurd gesprek ----------\n${transcript}` });
    } else if (gesprek.webchatId) {
      r = await post("/api/klantenservice/webchat", { action: "reply", id: gesprek.webchatId, text: tekst.trim() });
    } else if (appZaak) {
      r = await post("/api/klantenservice/app", { actie: "antwoord", zaakId: appZaak, tekst: tekst.trim() });
    } else if (gesprek.mail) {
      if (!gesprek.mail.antwoordAan) {
        setMelding({ fout: true, tekst: "Deze mail heeft geen afzenderadres om naar te antwoorden." });
        setBezig(false);
        return;
      }
      const onderwerp = gesprek.mail.onderwerp.replace(/^(re|aw|fw|fwd):\s*/i, "");
      r = await post("/api/klantenservice/mail/send", { to: gesprek.mail.antwoordAan, subject: `Re: ${onderwerp || "je bericht aan ZekerFlex"}`, text: tekst.trim(), ...(gesprek.mail.messageId ? { inReplyTo: gesprek.mail.messageId } : {}), antwoordOpUid: gesprek.mail.uid });
    } else {
      setMelding({ fout: true, tekst: rij.kanaal === "telefoon" ? "Bel de klant terug, of mail hem via Doorsturen; het gesprek zelf is voorbij." : "Dit gesprek hoort niet (meer) bij een zaak; maak een notitie." });
      setBezig(false);
      return;
    }
    if (!r.ok) setMelding({ fout: true, tekst: r.fout });
    else {
      setMelding({ fout: false, tekst: tab === "notitie" ? "Notitie bewaard." : tab === "doorsturen" ? `Doorgestuurd naar ${doorsturenAan.trim()}.` : "Verstuurd." });
      setTekst("");
      if (tab !== "notitie") {
        // wie antwoordt, krijgt het gesprek (als het nog van niemand was)
        if (!rij.meta.toegewezenAan) await meta({ actie: "toewijzen", aan: ik.userId }, rij.id);
        await laadGesprek(rij.id);
        void laadLijst();
      }
    }
    setBezig(false);
  }

  async function verstuurNieuw() {
    if (!opstellen) return;
    setBezig(true);
    const r = await post("/api/klantenservice/mail/send", { to: opstellen.aan.trim(), subject: opstellen.onderwerp.trim(), text: opstellen.tekst.trim() });
    setBezig(false);
    if (!r.ok) setMelding({ fout: true, tekst: r.fout });
    else {
      setMelding({ fout: false, tekst: `Mail verstuurd naar ${opstellen.aan.trim()}.` });
      setOpstellen(null);
    }
  }

  const uitstelOpties = (): { label: string; tot: string }[] => {
    const d = new Date();
    const later = (uur: number) => new Date(d.getTime() + uur * 3_600_000).toISOString();
    const morgen = new Date(d);
    morgen.setDate(morgen.getDate() + 1);
    morgen.setHours(9, 0, 0, 0);
    const maandag = new Date(d);
    maandag.setDate(maandag.getDate() + ((8 - maandag.getDay()) % 7 || 7));
    maandag.setHours(9, 0, 0, 0);
    return [
      { label: "Over 1 uur", tot: later(1) },
      { label: "Over 3 uur", tot: later(3) },
      { label: "Morgenochtend 9:00", tot: morgen.toISOString() },
      { label: "Maandag 9:00", tot: maandag.toISOString() },
    ];
  };

  const agentNaam = (id: string | null): string => (id ? (lijst?.agents.find((a) => a.userId === id)?.naam ?? (id === ik.userId ? ik.naam : "Collega")) : "");
  const rij = gesprek?.rij ?? null;
  const gesloten = !!rij?.meta.geslotenOp;
  /** de chat in de app: de zaak waar het gesprek bij hoort (/api/klantenservice/app) */
  const appZaak = gesprek && rij?.kanaal === "app" && gesprek.zaak ? gesprek.zaak.id : null;
  const andereGesprekken = rij ? rijen.filter((r) => r.id !== rij.id && ((rij.klant.email && r.klant.email === rij.klant.email) || (rij.klant.userId && r.klant.userId === rij.klant.userId) || (rij.klant.telefoon && r.klant.telefoon === rij.klant.telefoon))) : [];
  const kanBeantwoorden = !!gesprek && (!!gesprek.webchatId || !!gesprek.mail || !!appZaak);

  // --- weergave ---------------------------------------------------------------------------------------------------------------
  const zijknop = (icoon: string, label: string, actiefKnop: boolean, onClick: () => void, badge?: number) => (
    <button type="button" title={label} aria-label={label} onClick={onClick} className={`relative flex h-10 w-10 items-center justify-center rounded-xl transition ${actiefKnop ? "bg-ink text-white" : "text-neutralx-600 hover:bg-neutralx-100 hover:text-ink"}`}>
      <Icoon naam={icoon} className="h-5 w-5" />
      {!!badge && <span className="absolute right-0.5 top-0.5 min-w-[16px] rounded-full bg-crit px-1 text-center text-[10px] font-bold leading-4 text-white">{badge}</span>}
    </button>
  );
  const blok = (id: string, titel: string, inhoud: React.ReactNode) => (
    <div className="border-b border-hair">
      <button type="button" onClick={() => setBlokken((b) => ({ ...b, [id]: !b[id] }))} className="flex w-full items-center justify-between px-4 py-2.5 text-left text-xs font-semibold text-ink" aria-expanded={!!blokken[id]}>
        {titel}
        <span className="text-neutralx-400">{blokken[id] ? "−" : "+"}</span>
      </button>
      {blokken[id] && <div className="px-4 pb-3 text-[13px]">{inhoud}</div>}
    </div>
  );
  const veld = (label: string, waarde: React.ReactNode) => (
    <div className="flex justify-between gap-3 py-1">
      <dt className="shrink-0 text-neutralx-500">{label}</dt>
      <dd className="min-w-0 truncate text-right font-medium text-ink">{waarde ?? "–"}</dd>
    </div>
  );

  // in het beheer op een smal scherm één kolom tegelijk: de lijst, of wat er open staat
  const een = !!actief || !!opstellen || rapport;

  return (
    <div className={`flex ${ingebed ? "h-full" : "h-screen"} flex-col overflow-hidden bg-paper-soft text-[13px] text-ink`}>
      {/* bovenbalk in de merkkleur */}
      <header className="flex h-14 shrink-0 items-center gap-3 bg-brand-600 px-3 text-white sm:px-4">
        <button type="button" onClick={() => setToonMappen((v) => !v)} className={`flex h-9 w-9 items-center justify-center rounded-lg hover:bg-white/15 ${ingebed ? "" : "lg:hidden"}`} aria-label="Mappen tonen of verbergen">
          <Icoon naam="kanalen" className="h-5 w-5" />
        </button>
        <Link href={thuis} className="flex items-center gap-2 font-display text-base font-bold">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/20">
            <Icoon naam="inbox" className="h-5 w-5" />
          </span>
          <span className="hidden sm:inline">ZekerFlex</span> Inbox
        </Link>
        <div className="relative mx-auto w-full max-w-xl">
          <Icoon naam="zoek" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/70" />
          <input
            ref={zoekVeld}
            value={zoek}
            onChange={(e) => setZoek(e.target.value)}
            placeholder="Zoeken naar gesprekken, werkers of bedrijven"
            aria-label="Zoeken naar gesprekken, werkers of bedrijven"
            className="h-9 w-full rounded-full border border-white/20 bg-white/15 pl-9 pr-3 text-sm text-white placeholder:text-white/70 focus:bg-white focus:text-ink focus:placeholder:text-neutralx-400 focus:outline-none"
          />
          {treffers.length > 0 && (
            <ul className="absolute left-0 right-0 top-11 z-30 max-h-72 overflow-auto rounded-xl border border-hair bg-white p-1 text-ink shadow-card" role="listbox" aria-label="Gevonden accounts">
              {treffers.map((t) => (
                <li key={`${t.soort}-${t.id}`}>
                  <button type="button" onClick={() => { if (t.userId) void openKlant(t.userId); setTreffers([]); }} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-neutralx-50">
                    <Avatar naam={t.naam} />
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{t.naam}</span>
                      <span className="block truncate text-xs text-neutralx-500">
                        {t.soort === "bedrijf" ? "Bedrijf · " : "Account · "}
                        {t.sub}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="hidden items-center gap-2 sm:flex">
          <RondeKnop icoon="plus" label="Nieuw bericht" onClick={() => { setVerzonden(false); setOpstellen({ aan: "", onderwerp: "", tekst: "" }); setActief(null); }} />
          <div className="relative">
            <RondeKnop menuKnop icoon="bel" label={telling.ongelezen > 0 ? `Meldingen: ${telling.ongelezen} ongelezen` : "Meldingen"} badge={telling.ongelezen} actief={menu === "meldingen"} onClick={() => setMenu((m) => (m === "meldingen" ? null : "meldingen"))} />
            {menu === "meldingen" && (
              <div role="menu" aria-label="Meldingen" className="absolute right-0 top-11 z-30 w-80 rounded-xl border border-hair bg-white p-1 text-ink shadow-card">
                <p className="px-3 py-2 text-xs font-semibold text-neutralx-600">{telling.ongelezen > 0 ? `${telling.ongelezen} ongelezen, nieuwste bovenaan` : "Geen nieuwe meldingen"}</p>
                <ul className="max-h-80 overflow-y-auto">
                  {telling.ongelezenRijen.map((r) => (
                    <li key={r.id}>
                      <button type="button" role="menuitem" onClick={() => { setActief(r.id); setOpstellen(null); setRapport(false); setTab("reageren"); setMenu(null); }} className="flex w-full gap-3 rounded-lg px-3 py-2 text-left hover:bg-neutralx-50">
                        <Avatar naam={r.naam} />
                        <span className="min-w-0 flex-1">
                          <span className="flex items-baseline justify-between gap-2">
                            <span className="truncate font-semibold">{r.naam}</span>
                            <span className="shrink-0 text-[11px] text-neutralx-500">{geledenKort(r.tijd, nu)}</span>
                          </span>
                          <span className="line-clamp-2 text-xs text-neutralx-600">{r.voorbeeld || r.sub}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
                {telling.ongelezen > 0 && (
                  <button type="button" role="menuitem" onClick={() => { setVerzonden(false); setMap("alles"); setKanaal(null); setLabelFilter(null); setTeam(null); setAgentFilter(null); setAlleenOngelezen(true); setMenu(null); }} className="mt-1 w-full rounded-lg px-3 py-2 text-left text-xs font-semibold text-brand-700 hover:bg-neutralx-50">
                    Alle ongelezen gesprekken tonen
                  </button>
                )}
              </div>
            )}
          </div>
          <RondeKnop icoon="chat" label="Websitechat" actief={kanaal === "webchat"} onClick={() => setKanaal((k) => (k === "webchat" ? null : "webchat"))} />
          <RondeKnop icoon="telefoon" label="Telefoon" actief={kanaal === "telefoon"} onClick={() => setKanaal((k) => (k === "telefoon" ? null : "telefoon"))} />
        </div>
        <button type="button" onClick={() => setToonKlant((v) => !v)} className={`flex h-9 w-9 items-center justify-center rounded-lg hover:bg-white/15 ${ingebed ? "" : "xl:hidden"}`} aria-label="Klantpaneel tonen of verbergen">
          <Icoon naam="contacten" className="h-5 w-5" />
        </button>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* smalle pictogrammenbalk */}
        <nav className="flex w-12 shrink-0 flex-col items-center justify-between border-r border-hair bg-white py-2" aria-label="Onderdelen">
          <div className="flex flex-col items-center gap-1">
            {zijknop("inbox", "Inbox", !kanaal && !rapport, () => { setKanaal(null); setRapport(false); setOpstellen(null); })}
            {zijknop("contacten", "Account opzoeken", false, () => zoekVeld.current?.focus())}
            {zijknop("team", "Teams", !!team, () => setToonMappen(true))}
            {zijknop("telefoon", "Telefoon", kanaal === "telefoon", () => setKanaal((k) => (k === "telefoon" ? null : "telefoon")))}
            {zijknop("kanalen", "Alle kanalen", false, () => { setKanaal(null); setLabelFilter(null); setTeam(null); setAgentFilter(null); setVerzonden(false); setMap("alles"); })}
            {zijknop("rapport", "Rapportage", rapport && !verzonden, () => { setVerzonden(false); setRapport((v) => !v); })}
            <Link href="/klantenservice/handboek" {...(ingebed ? { target: "_blank", rel: "noopener" } : {})} title="Handboek" aria-label="Handboek" className="flex h-10 w-10 items-center justify-center rounded-xl text-neutralx-600 hover:bg-neutralx-100 hover:text-ink">
              <Icoon naam="boek" className="h-5 w-5" />
            </Link>
          </div>
          <div className="flex flex-col items-center gap-1">
            {zijknop("taken", "Spoed", labelFilter === "Spoed", () => setLabelFilter((l) => (l === "Spoed" ? null : "Spoed")), telling.spoed)}
            {zijknop("team", "Collega's", false, () => setToonMappen(true))}
            {ik.beheer && !ingebed && (
              <Link href="/admin" title="Beheer" aria-label="Beheer" className="flex h-10 w-10 items-center justify-center rounded-xl text-neutralx-600 hover:bg-neutralx-100 hover:text-ink">
                <Icoon naam="instellingen" className="h-5 w-5" />
              </Link>
            )}
            {!ingebed && (
            <>
            {/* Gewone link, geen <Link>: Next haalt een <Link> vooraf op zodra hij in beeld is, en GET /uitloggen logt echt uit.
                Daardoor was iedereen op deze pagina na een seconde uitgelogd (12 dec 2026). */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- gewone link nodig: een <Link> haalt /uitloggen vooraf op en logt dan echt uit */}
            <a
              href="/uitloggen"
              title="Uitloggen"
              aria-label="Uitloggen"
              onClick={(e) => {
                if (!window.confirm("Wil je uitloggen?")) e.preventDefault();
              }}
              className="flex h-10 w-10 items-center justify-center rounded-xl text-neutralx-600 hover:bg-crit/10 hover:text-crit"
            >
              <Icoon naam="uit" className="h-5 w-5" />
            </a>
            </>
            )}
            {/* Het rondje met je naam is geen knop meer: het was de uitlogknop, direct onder het tandwiel, en wie daar mis tikte
                was meteen uitgelogd (16 dec 2026, melding van de eigenaar). */}
            <span title={ik.naam} className="mt-1">
              <Avatar naam={ik.naam} online />
            </span>
          </div>
        </nav>

        {/* mappen */}
        {toonMappen && (
          <aside className="flex w-44 shrink-0 flex-col overflow-y-auto border-r border-hair bg-white lg:w-48" aria-label="Mappen">
            <p className="px-3 pb-1 pt-3 text-xs font-semibold text-neutralx-500">{telling.alles} gesprekken</p>
            <ul>
              {MAPPEN.map((m) => (
                <li key={m.id}>
                  <button type="button" onClick={() => { setVerzonden(false); setMap(m.id); setTeam(null); setAgentFilter(null); }} className={`flex w-full items-center gap-2 border-l-2 px-3 py-1.5 text-left ${map === m.id && !team && !agentFilter && !verzonden ? "border-ink bg-neutralx-50 font-semibold" : "border-transparent hover:bg-neutralx-50"}`}>
                    <Icoon naam={m.icoon} className="h-4 w-4 text-neutralx-500" />
                    <span className="flex-1 truncate">{m.label}</span>
                    {telling[m.id] > 0 && <span className="text-xs text-neutralx-500">{telling[m.id]}</span>}
                  </button>
                </li>
              ))}
              <li>
                <button type="button" onClick={() => { setVerzonden(true); setActief(null); setOpstellen(null); setRapport(false); }} className={`flex w-full items-center gap-2 border-l-2 px-3 py-1.5 text-left ${verzonden ? "border-ink bg-neutralx-50 font-semibold" : "border-transparent hover:bg-neutralx-50"}`} aria-current={verzonden ? "true" : undefined}>
                  <Icoon naam="doorsturen" className="h-4 w-4 text-neutralx-500" />
                  <span className="flex-1 truncate">Verzonden</span>
                </button>
              </li>
            </ul>
            <p className="px-3 pb-1 pt-4 text-xs font-semibold text-neutralx-500">Teams</p>
            <ul>
              {TEAMS.map((t) => (
                <li key={t}>
                  <button type="button" onClick={() => { setTeam((cur) => (cur === t ? null : t)); setVerzonden(false); setMap("alles"); setAgentFilter(null); }} className={`flex w-full items-center gap-2 border-l-2 px-3 py-1.5 text-left ${team === t ? "border-ink bg-neutralx-50 font-semibold" : "border-transparent hover:bg-neutralx-50"}`}>
                    <span className="flex-1 truncate">{t}</span>
                    {(telling.perTeam.get(t) ?? 0) > 0 && <span className="text-xs text-neutralx-500">{telling.perTeam.get(t)}</span>}
                  </button>
                </li>
              ))}
            </ul>
            <p className="px-3 pb-1 pt-4 text-xs font-semibold text-neutralx-500">Agents</p>
            <ul className="pb-3">
              {(lijst?.agents ?? []).map((a) => (
                <li key={a.userId}>
                  <button type="button" onClick={() => { setAgentFilter((cur) => (cur === a.userId ? null : a.userId)); setVerzonden(false); setMap("alles"); setTeam(null); }} className={`flex w-full items-center gap-2 border-l-2 px-3 py-1.5 text-left ${agentFilter === a.userId ? "border-ink bg-neutralx-50 font-semibold" : "border-transparent hover:bg-neutralx-50"}`}>
                    <span className={`relative inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-100 text-[10px] font-semibold text-brand-700`}>
                      {a.initialen}
                      <span className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white ${a.online ? "bg-ok" : "bg-neutralx-300"}`} />
                    </span>
                    <span className="flex-1 truncate">{a.userId === ik.userId ? `${a.naam} (ik)` : a.naam}</span>
                    {a.open > 0 && <span className="text-xs text-neutralx-500">{a.open}</span>}
                  </button>
                </li>
              ))}
              {lijst && lijst.agents.length === 0 && <li className="px-3 py-1.5 text-xs text-neutralx-500">Nog geen collega&apos;s</li>}
            </ul>
          </aside>
        )}

        {verzonden ? (
          <Verzonden ingebed={ingebed} />
        ) : (
          <>
        {/* gesprekkenlijst */}
        <section className={`shrink-0 flex-col border-r border-hair bg-white ${ingebed ? (een ? "hidden w-80 lg:flex" : "flex min-w-0 flex-1 lg:w-80 lg:flex-none") : "flex w-72 md:w-80"}`} aria-label="Gesprekken">
          <div className="flex items-center justify-between gap-2 border-b border-hair px-3 py-2.5">
            <p className="truncate text-xs font-semibold text-neutralx-600">
              {zichtbaar.length} gesprekken in {team ?? (agentFilter ? agentNaam(agentFilter) : MAPPEN.find((m) => m.id === map)?.label)}
              {kanaal ? ` · ${KANAAL_LABEL[kanaal]}` : ""}
              {labelFilter ? ` · ${labelFilter}` : ""}
              {alleenOngelezen ? " · Ongelezen" : ""}
            </p>
            <div className="relative flex shrink-0 items-center gap-1">
              {alleenOngelezen && (
                <button type="button" onClick={() => setAlleenOngelezen(false)} className="rounded-full border border-hair px-2 py-0.5 text-[11px] text-neutralx-600 hover:bg-neutralx-100" aria-label="Filter ongelezen uitzetten">
                  Ongelezen ×
                </button>
              )}
              <select value={sortering} onChange={(e) => setSortering(e.target.value as Sortering)} aria-label="Volgorde van de gesprekken" className="h-7 rounded-lg border border-hair bg-white px-1.5 text-[11px] text-neutralx-600">
                <option value="nieuw">Nieuwste eerst</option>
                <option value="oud">Oudste eerst</option>
                <option value="ongelezen">Ongelezen eerst</option>
              </select>
              <button type="button" data-menuknop onClick={() => setMenu((m) => (m === "filter" ? null : "filter"))} className="flex h-7 w-7 items-center justify-center rounded-lg text-neutralx-500 hover:bg-neutralx-100" aria-label="Filteren op label" aria-expanded={menu === "filter"}>
                <Icoon naam="filter" />
              </button>
              {menu === "filter" && (
                <ul className="absolute right-0 top-8 z-20 w-44 rounded-xl border border-hair bg-white p-1 shadow-card" role="menu">
                  <li><button type="button" role="menuitem" onClick={() => { setLabelFilter(null); setMenu(null); }} className="w-full rounded-lg px-3 py-1.5 text-left hover:bg-neutralx-50">Alle labels</button></li>
                  {LABELS.map((l) => (
                    <li key={l.naam}><button type="button" role="menuitem" onClick={() => { setLabelFilter(l.naam); setMenu(null); }} className={`w-full rounded-lg px-3 py-1.5 text-left hover:bg-neutralx-50 ${labelFilter === l.naam ? "font-semibold" : ""}`}>{l.naam}</button></li>
                  ))}
                </ul>
              )}
            </div>
          </div>
          {laadFout && !lijst && <p role="alert" className="m-3 rounded-lg bg-crit/10 px-3 py-2 text-xs text-crit">De inbox kon niet worden geladen. Probeer het zo opnieuw.</p>}
          {laadFout && lijst && <p role="status" className="mx-3 mt-2 text-[11px] text-neutralx-500">Verversen lukte even niet; dit is de stand van zonet.</p>}
          {lijst && lijst.ontbreekt.length > 0 && <p role="status" className="m-3 rounded-lg bg-warn/10 px-3 py-2 text-xs text-warn">Niet bereikbaar: {lijst.ontbreekt.map((k) => KANAAL_LABEL[k].toLowerCase()).join(", ")}. De rest staat er wel.</p>}
          <ul className="min-h-0 flex-1 overflow-y-auto">
            {!lijst && !laadFout && <li className="px-4 py-6 text-center text-xs text-neutralx-500">Laden…</li>}
            {lijst && zichtbaar.length === 0 && <li className="px-4 py-6 text-center text-xs text-neutralx-500">Geen gesprekken hier.</li>}
            {zichtbaar.map((r) => {
              const m = r.meta;
              const uitgesteld = isUitgesteld(m, nu);
              return (
                <li key={r.id}>
                  <button type="button" onClick={() => { setActief(r.id); setOpstellen(null); setRapport(false); setTab("reageren"); }} className={`relative flex w-full gap-3 border-b border-hair border-l-2 px-3 py-3 text-left hover:bg-neutralx-50 ${actief === r.id ? "border-l-ink bg-neutralx-50" : "border-l-transparent"}`} aria-current={actief === r.id ? "true" : undefined}>
                    {r.ongelezen && <span className="absolute left-1 top-3 h-2 w-2 rounded-full bg-plan" aria-label="ongelezen" />}
                    <Avatar naam={r.naam} online={r.kanaalStand === "open" && r.kanaal === "webchat" ? true : undefined} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className={`truncate ${r.ongelezen ? "font-bold" : "font-semibold"}`}>{r.naam}</span>
                        <span className="shrink-0 text-[11px] text-neutralx-500">{geledenKort(r.tijd, nu)}</span>
                      </span>
                      <span className="mt-0.5 flex items-start justify-between gap-2">
                        <span className="line-clamp-2 text-xs text-neutralx-600">{r.voorbeeld || r.sub}</span>
                        <Icoon naam={KANAAL_ICOON[r.kanaal]} className="mt-0.5 h-4 w-4 shrink-0 text-neutralx-400" />
                      </span>
                      {(m.labels.length > 0 || m.team || uitgesteld || r.zaakNummer || m.toegewezenAan) && (
                        <span className="mt-1.5 flex flex-wrap gap-1">
                          {m.labels.map((l) => <Pil key={l} tekst={l} toon={labelToon(l)} />)}
                          {m.team && <Pil tekst={m.team} toon={TOON.grijs!} />}
                          {uitgesteld && <Pil tekst={`Tot ${tijdLang(m.uitgesteldTot!)}`} toon={TOON.oranje!} />}
                          {r.zaakNummer && <Pil tekst={r.zaakNummer} toon="bg-neutralx-50 text-neutralx-600 border border-hair" />}
                          {m.toegewezenAan && <Pil tekst={m.toegewezenAan === ik.userId ? "Ik" : agentNaam(m.toegewezenAan)} toon="bg-brand-50 text-brand-700" />}
                        </span>
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        {/* het gesprek */}
        <Midden {...(ingebed ? {} : { id: "main" })} className={`min-w-0 flex-1 flex-col bg-white ${ingebed && !een ? "hidden lg:flex" : "flex"}`}>
          {rapport ? (
            <div className="p-6">
              <h2 className="font-display text-lg font-bold">Rapportage</h2>
              <p className="mt-1 text-neutralx-600">Wat er nu open staat, geteld door ZekerFlex.</p>
              <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  ["Open", telling.alles],
                  ["Ongelezen", telling.ongelezen],
                  ["Niet toegekend", telling.nietToegekend],
                  ["Spoed", telling.spoed],
                  ...telling.perKanaal.map((k) => [KANAAL_LABEL[k.kanaal], k.n] as [string, number]),
                  ["Uitgesteld", telling.uitgesteld],
                  ["Gesloten", telling.gesloten],
                ].map(([l, n]) => (
                  <div key={String(l)} className="rounded-2xl border border-hair p-4">
                    <dt className="text-xs text-neutralx-500">{l}</dt>
                    <dd className="mt-1 font-display text-2xl font-bold">{n}</dd>
                  </div>
                ))}
              </dl>
              {ik.beheer && (
                <p className="mt-4 text-xs text-neutralx-500">
                  Reactietijd, oordeel en het cijfer van klanten staan in <Link href="/admin/zaken/kwaliteit" className="underline">Beheer → Klantenservice → Kwaliteit</Link>.
                </p>
              )}
            </div>
          ) : opstellen ? (
            <div className="flex h-full flex-col">
              <div className="flex items-center justify-between border-b border-hair px-5 py-3">
                <h2 className="font-semibold">Nieuw bericht</h2>
                <button type="button" onClick={() => setOpstellen(null)} className="flex h-8 w-8 items-center justify-center rounded-lg text-neutralx-500 hover:bg-neutralx-100" aria-label="Sluiten"><Icoon naam="kruis" /></button>
              </div>
              <div className="flex-1 space-y-3 overflow-y-auto p-5">
                <label className="block text-xs font-semibold text-neutralx-600">Aan<input type="email" value={opstellen.aan} onChange={(e) => setOpstellen({ ...opstellen, aan: e.target.value })} className="field-input mt-1" placeholder="naam@bedrijf.nl" /></label>
                <label className="block text-xs font-semibold text-neutralx-600">Onderwerp<input value={opstellen.onderwerp} onChange={(e) => setOpstellen({ ...opstellen, onderwerp: e.target.value })} className="field-input mt-1" /></label>
                <label className="block text-xs font-semibold text-neutralx-600">Bericht<textarea value={opstellen.tekst} onChange={(e) => setOpstellen({ ...opstellen, tekst: e.target.value })} rows={10} className="field-input mt-1" placeholder="Type hier je bericht…" /></label>
                {melding && <p role={melding.fout ? "alert" : "status"} className={`text-xs ${melding.fout ? "text-crit" : "text-ok"}`}>{melding.tekst}</p>}
                <button type="button" onClick={() => void verstuurNieuw()} disabled={bezig || !opstellen.aan || !opstellen.onderwerp || !opstellen.tekst} className="rounded-full bg-brand-600 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50">{bezig ? "Bezig…" : "Verzenden"}</button>
                <p className="text-xs text-neutralx-500">Het bericht gaat uit naam van ZekerFlex; een antwoord komt binnen op info@zekerflex.com en dus hier in de inbox.</p>
              </div>
            </div>
          ) : !actief ? (
            <div className="flex h-full flex-col items-center justify-center p-8 text-center text-neutralx-500">
              <Icoon naam="inbox" className="h-10 w-10 text-neutralx-300" />
              <p className="mt-3 font-semibold text-ink">Kies een gesprek</p>
              <p className="mt-1 max-w-sm text-xs">Websitechat, mail aan info@, telefoon en de chat in de app staan hier bij elkaar. Antwoord, zet een label, wijs toe aan een collega of stel uit.</p>
            </div>
          ) : !gesprek ? (
            <div className="p-6 text-neutralx-500">{ingebed && <button type="button" onClick={() => setActief(null)} className="mb-2 block text-xs underline lg:hidden">Terug naar de lijst</button>}{melding?.fout ? <p role="alert" className="text-crit">{melding.tekst}</p> : "Laden…"}</div>
          ) : (
            <>
              {/* kop van het gesprek */}
              <div className="flex items-center gap-3 border-b border-hair px-4 py-2.5">
                <button type="button" onClick={() => setActief(null)} className={`flex h-8 w-8 items-center justify-center rounded-lg text-neutralx-500 hover:bg-neutralx-100 ${ingebed ? "lg:hidden" : "md:hidden"}`} aria-label="Terug naar de lijst"><Icoon naam="terug" /></button>
                <Avatar naam={rij!.naam} online={rij!.kanaal === "webchat" && rij!.kanaalStand !== "gesloten"} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{rij!.naam}</p>
                  <p className="truncate text-xs text-neutralx-500">
                    {KANAAL_LABEL[rij!.kanaal]} · {rij!.sub}
                    {gesprek.zaak ? ` · Zaak ${gesprek.zaak.nummer}` : ""}
                  </p>
                </div>
                <div className="relative flex items-center gap-1.5">
                  <RondeKnop icoon="contacten" label={rij!.meta.toegewezenAan ? `Toegewezen aan ${agentNaam(rij!.meta.toegewezenAan)}` : "Toewijzen aan collega"} actief={!!rij!.meta.toegewezenAan} menuKnop onClick={() => setMenu((m) => (m === "toewijzen" ? null : "toewijzen"))} />
                  <RondeKnop icoon="label" label="Label toevoegen" actief={rij!.meta.labels.length > 0} menuKnop onClick={() => setMenu((m) => (m === "label" ? null : "label"))} />
                  <RondeKnop icoon={rij!.meta.volgers.includes(ik.userId) ? "oog" : "oogDicht"} label={rij!.meta.volgers.includes(ik.userId) ? "Niet meer volgen" : "Volgen"} actief={rij!.meta.volgers.includes(ik.userId)} onClick={() => void meta({ actie: "volgen", aan: !rij!.meta.volgers.includes(ik.userId) })} />
                  <RondeKnop icoon="klok" label={isUitgesteld(rij!.meta, nu) ? `Uitgesteld tot ${tijdLang(rij!.meta.uitgesteldTot!)}` : "Uitstellen"} actief={isUitgesteld(rij!.meta, nu)} menuKnop onClick={() => setMenu((m) => (m === "uitstellen" ? null : "uitstellen"))} />
                  {gesloten ? <RondeKnop icoon="inbox" label="Heropenen" onClick={() => void heropen()} /> : <RondeKnop icoon="archief" label="Sluiten" onClick={() => void sluit()} />}
                  <RondeKnop icoon="meer" label="Meer" menuKnop onClick={() => setMenu((m) => (m === "meer" ? null : "meer"))} />

                  {menu === "toewijzen" && (
                    <ul className="absolute right-0 top-11 z-20 w-56 rounded-xl border border-hair bg-white p-1 shadow-card" role="menu">
                      <li><button type="button" role="menuitem" onClick={() => void meta({ actie: "toewijzen", aan: ik.userId })} className="w-full rounded-lg px-3 py-1.5 text-left hover:bg-neutralx-50">Aan mij</button></li>
                      {(lijst?.agents ?? []).filter((a) => a.userId !== ik.userId).map((a) => (
                        <li key={a.userId}><button type="button" role="menuitem" onClick={() => void meta({ actie: "toewijzen", aan: a.userId })} className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left hover:bg-neutralx-50"><span className={`h-2 w-2 rounded-full ${a.online ? "bg-ok" : "bg-neutralx-300"}`} />{a.naam}</button></li>
                      ))}
                      <li><button type="button" role="menuitem" onClick={() => void meta({ actie: "toewijzen", aan: null })} className="w-full rounded-lg px-3 py-1.5 text-left text-neutralx-500 hover:bg-neutralx-50">Niemand</button></li>
                    </ul>
                  )}
                  {menu === "label" && (
                    <ul className="absolute right-0 top-11 z-20 w-56 rounded-xl border border-hair bg-white p-1 shadow-card" role="menu">
                      {LABELS.map((l) => {
                        const aan = rij!.meta.labels.includes(l.naam);
                        return (
                          <li key={l.naam}><button type="button" role="menuitemcheckbox" aria-checked={aan} onClick={() => void meta({ actie: "label", label: l.naam, aan: !aan })} className="flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-left hover:bg-neutralx-50"><Pil tekst={l.naam} toon={labelToon(l.naam)} />{aan && <Icoon naam="vink" className="h-4 w-4 text-ok" />}</button></li>
                        );
                      })}
                      <li className="my-1 border-t border-hair" />
                      <li className="px-3 py-1 text-[11px] font-semibold text-neutralx-500">Team</li>
                      {TEAMS.map((t) => (
                        <li key={t}><button type="button" role="menuitemradio" aria-checked={rij!.meta.team === t} onClick={() => void meta({ actie: "team", team: rij!.meta.team === t ? null : t })} className="flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-left hover:bg-neutralx-50">{t}{rij!.meta.team === t && <Icoon naam="vink" className="h-4 w-4 text-ok" />}</button></li>
                      ))}
                    </ul>
                  )}
                  {menu === "uitstellen" && (
                    <ul className="absolute right-0 top-11 z-20 w-56 rounded-xl border border-hair bg-white p-1 shadow-card" role="menu">
                      {uitstelOpties().map((o) => (
                        <li key={o.label}><button type="button" role="menuitem" onClick={() => void meta({ actie: "uitstellen", tot: o.tot })} className="w-full rounded-lg px-3 py-1.5 text-left hover:bg-neutralx-50">{o.label}</button></li>
                      ))}
                      {isUitgesteld(rij!.meta, nu) && <li><button type="button" role="menuitem" onClick={() => void meta({ actie: "uitstellen", tot: null })} className="w-full rounded-lg px-3 py-1.5 text-left text-neutralx-500 hover:bg-neutralx-50">Niet meer uitstellen</button></li>}
                    </ul>
                  )}
                  {menu === "meer" && (
                    <ul className="absolute right-0 top-11 z-20 w-60 rounded-xl border border-hair bg-white p-1 shadow-card" role="menu">
                      {gesprek.webchatId && rij!.kanaalStand === "medewerker" && <li><button type="button" role="menuitem" onClick={async () => { setMenu(null); await post("/api/klantenservice/webchat", { action: "release", id: gesprek.webchatId }); await laadGesprek(rij!.id); }} className="w-full rounded-lg px-3 py-1.5 text-left hover:bg-neutralx-50">Teruggeven aan de assistent</button></li>}
                      {appZaak && !gesloten && <li><button type="button" role="menuitem" onClick={async () => { setMenu(null); const r = await post("/api/klantenservice/app", { actie: "teruggeven", zaakId: appZaak }); setMelding(r.ok ? { fout: false, tekst: "Teruggegeven aan de assistent." } : { fout: true, tekst: r.fout }); await laadGesprek(rij!.id); }} className="w-full rounded-lg px-3 py-1.5 text-left hover:bg-neutralx-50">Teruggeven aan de assistent</button></li>}
                      {gesprek.webchatId && rij!.kanaalStand === "open" && <li><button type="button" role="menuitem" onClick={async () => { setMenu(null); await post("/api/klantenservice/webchat", { action: "takeover", id: gesprek.webchatId }); await laadGesprek(rij!.id); }} className="w-full rounded-lg px-3 py-1.5 text-left hover:bg-neutralx-50">Overnemen van de assistent</button></li>}
                      {gesprek.mail && <li><button type="button" role="menuitem" onClick={async () => { setMenu(null); await post(`/api/klantenservice/mail/inbox/${gesprek.mail!.uid}`, { actie: rij!.ongelezen ? "gelezen" : "ongelezen" }); void laadLijst(); }} className="w-full rounded-lg px-3 py-1.5 text-left hover:bg-neutralx-50">{rij!.ongelezen ? "Markeer als gelezen" : "Markeer als ongelezen"}</button></li>}
                      {gesprek.opnameUrl && <li><a role="menuitem" href={gesprek.opnameUrl} target="_blank" rel="noreferrer" className="block w-full rounded-lg px-3 py-1.5 text-left hover:bg-neutralx-50">Opname beluisteren</a></li>}
                      {rij!.klant.telefoon && <li><a role="menuitem" href={`tel:${rij!.klant.telefoon}`} className="block w-full rounded-lg px-3 py-1.5 text-left hover:bg-neutralx-50">Bellen: {rij!.klant.telefoon}</a></li>}
                      {gesprek.zaak && ik.beheer && <li><Link role="menuitem" href={`/admin/zaken/${gesprek.zaak.id}`} className="block w-full rounded-lg px-3 py-1.5 text-left hover:bg-neutralx-50">Zaak {gesprek.zaak.nummer} in Beheer</Link></li>}
                      <li><button type="button" role="menuitem" onClick={() => { setMenu(null); setTab("doorsturen"); }} className="w-full rounded-lg px-3 py-1.5 text-left hover:bg-neutralx-50">Doorsturen per mail</button></li>
                    </ul>
                  )}
                </div>
              </div>

              {/* berichten */}
              <div ref={scroll} className="min-h-0 flex-1 overflow-y-auto bg-paper-soft px-4 py-4">
                {gesprek.mail && (
                  <article className="mx-auto max-w-3xl rounded-2xl border border-hair bg-white p-4 shadow-card">
                    <p className="text-xs text-neutralx-500">{rij!.naam} &lt;{rij!.sub}&gt; · {tijdLang(rij!.tijd)}</p>
                    <h2 className="mt-1 font-semibold">{gesprek.mail.onderwerp || "(geen onderwerp)"}</h2>
                    {!mailInhoud ? <p className="mt-3 text-xs text-neutralx-500">Tekst laden…</p> : mailInhoud.html ? <iframe title="De mail" sandbox="" srcDoc={mailInhoud.html} className="mt-3 h-[28rem] w-full rounded-lg border border-hair bg-white" /> : <pre className="mt-3 whitespace-pre-wrap break-words font-sans text-[13px] leading-relaxed text-ink-soft">{mailInhoud.text}</pre>}
                    {mailInhoud && mailInhoud.attachments.length > 0 && (
                      <ul className="mt-3 flex flex-wrap gap-2">
                        {mailInhoud.attachments.map((a) => (
                          <li key={a.index}><a href={`/api/klantenservice/mail/inbox/${gesprek.mail!.uid}/attachment/${a.index}`} className="inline-flex items-center gap-1 rounded-full border border-hair px-3 py-1 text-xs font-semibold text-brand-700 hover:border-brand-300"><Icoon naam="paperclip" className="h-3.5 w-3.5" />{a.filename}</a></li>
                        ))}
                      </ul>
                    )}
                  </article>
                )}
                <ol className="mx-auto max-w-3xl space-y-3">
                  {gesprek.berichten.map((b, i) => {
                    const eigen = b.wie === "medewerker" || b.wie === "assistent";
                    return (
                      <li key={i} className={`flex ${eigen ? "justify-end" : "justify-start"} ${b.wie === "systeem" ? "justify-center" : ""}`}>
                        <div className={`max-w-[78%] ${b.wie === "systeem" ? "max-w-full" : ""}`}>
                          <div className={`rounded-2xl px-4 py-2.5 ${b.wie === "systeem" ? "border border-hair bg-white text-neutralx-600" : eigen ? (b.wie === "assistent" ? "bg-brand-100 text-ink" : "bg-brand-600 text-white") : "border border-hair bg-white"}`}>
                            {(b.wie === "assistent" || b.wie === "systeem") && <p className={`mb-0.5 text-[11px] font-semibold ${b.wie === "systeem" ? "text-neutralx-500" : "text-brand-700"}`}>{b.naam}</p>}
                            <p className="whitespace-pre-wrap break-words">{b.tekst}</p>
                          </div>
                          <p className={`mt-1 flex gap-3 text-[11px] text-neutralx-500 ${eigen ? "justify-end" : ""}`}>
                            <span>{geledenKort(b.at, nu) === "" ? "" : `${tijdLang(b.at)}`}</span>
                            {b.wie === "medewerker" && <span>✓ Verstuurd</span>}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                  {rij!.meta.notities.map((n, i) => (
                    <li key={`n${i}`} className="flex items-start justify-end gap-2">
                      <div className="max-w-[78%]">
                        <div className="rounded-2xl border border-money/30 bg-money-soft px-4 py-2.5 text-ink">
                          <p className="mb-0.5 text-[11px] font-semibold text-money-ink">Interne notitie · {n.doorNaam}</p>
                          <p className="whitespace-pre-wrap break-words">{n.tekst}</p>
                        </div>
                        <p className="mt-1 text-right text-[11px] text-neutralx-500">{tijdLang(n.op)} · alleen voor collega&apos;s</p>
                      </div>
                      <Avatar naam={n.doorNaam} />
                    </li>
                  ))}
                  {gesprek.berichten.length === 0 && !gesprek.mail && <li className="text-center text-xs text-neutralx-500">Nog geen berichten in dit gesprek.</li>}
                </ol>
              </div>

              {/* antwoordvak */}
              <div className={`border-t border-hair bg-white ${groot ? "h-[55%]" : ""}`}>
                <div className="flex items-center justify-between px-4">
                  <div className="flex gap-4 text-xs font-semibold" role="tablist" aria-label="Soort antwoord">
                    {([["reageren", "Reageren"], ["doorsturen", "Doorsturen"], ["notitie", "Notitie maken"]] as [Tab, string][]).map(([id, l]) => (
                      <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`border-b-2 py-2.5 ${tab === id ? "border-brand-600 text-brand-700" : "border-transparent text-neutralx-500 hover:text-ink"}`}>{l}</button>
                    ))}
                  </div>
                  <button type="button" onClick={() => setGroot((v) => !v)} className="flex h-7 w-7 items-center justify-center rounded-lg text-neutralx-500 hover:bg-neutralx-100" aria-label={groot ? "Antwoordvak kleiner" : "Antwoordvak groter"}><Icoon naam="groter" className="h-3.5 w-3.5" /></button>
                </div>
                <div className="px-4 pb-3">
                  {tab === "doorsturen" && <input type="email" value={doorsturenAan} onChange={(e) => setDoorsturenAan(e.target.value)} placeholder="Doorsturen naar (e-mailadres)" aria-label="Doorsturen naar" className="field-input mb-2 text-sm" />}
                  <textarea
                    value={tekst}
                    onChange={(e) => setTekst(e.target.value)}
                    rows={groot ? 10 : 3}
                    placeholder={tab === "notitie" ? "Interne notitie, alleen voor collega's…" : tab === "doorsturen" ? "Een regel erbij voor de ontvanger…" : kanBeantwoorden ? "Type hier je reactie..." : rij!.kanaal === "telefoon" ? "Dit gesprek is voorbij: bel terug, of maak een notitie." : "Dit gesprek hoort niet (meer) bij een zaak; maak een notitie."}
                    className={`w-full resize-none rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-300 ${tab === "notitie" ? "border-money/40 bg-money-soft/40" : "border-hair bg-white"}`}
                    aria-label="Je antwoord"
                    disabled={tab === "reageren" && !kanBeantwoorden}
                    onKeyDown={(e) => { if ((e.metaKey || e.ctrlKey) && e.key === "Enter") void verstuur(); }}
                  />
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full border border-hair px-2.5 py-1 text-xs text-neutralx-600"><Icoon naam={KANAAL_ICOON[rij!.kanaal]} className="h-3.5 w-3.5" />{tab === "doorsturen" ? "E-mail" : KANAAL_LABEL[rij!.kanaal]}</span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-hair px-2.5 py-1 text-xs text-neutralx-600"><Avatar naam={ik.naam} />{ik.naam.split(" ")[0]}</span>
                    <div className="relative">
                      <button type="button" data-menuknop onClick={() => setMenu((m) => (m === "antwoorden" ? null : "antwoorden"))} className="flex h-8 w-8 items-center justify-center rounded-full border border-hair text-neutralx-600 hover:border-brand-300" aria-label="Standaardantwoord invoegen" aria-expanded={menu === "antwoorden"}><Icoon naam="chat" /></button>
                      {menu === "antwoorden" && (
                        <ul className="absolute bottom-10 left-0 z-30 max-h-80 w-80 overflow-y-auto rounded-xl border border-hair bg-white p-1 shadow-card" role="menu" aria-label="Vaste antwoorden">
                          {VASTE_ANTWOORDEN.map((a) => (
                            <li key={a.vraag}>
                              <button type="button" role="menuitem" onClick={() => { setTekst((t) => (t.trim() ? `${t.trimEnd()}\n\n${a.antwoord}` : a.antwoord)); setMenu(null); }} className="w-full rounded-lg px-3 py-2 text-left hover:bg-neutralx-50">
                                <span className="block text-xs font-semibold text-ink">{a.vraag}</span>
                                <span className="line-clamp-2 text-[11px] text-neutralx-500">{a.antwoord}</span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                    <button type="button" onClick={() => setTekst((t) => `${t}🙂`)} className="flex h-8 w-8 items-center justify-center rounded-full border border-hair text-neutralx-600 hover:border-brand-300" aria-label="Emoji"><Icoon naam="emoji" /></button>
                    <Link href="/klantenservice/handboek" {...(ingebed ? { target: "_blank", rel: "noopener" } : {})} className="flex h-8 w-8 items-center justify-center rounded-full border border-hair text-neutralx-600 hover:border-brand-300" aria-label="Handboek met vaste antwoorden"><Icoon naam="boek" /></Link>
                    <span className="flex-1" />
                    {melding && <span role={melding.fout ? "alert" : "status"} className={`text-xs ${melding.fout ? "text-crit" : "text-ok"}`}>{melding.tekst}</span>}
                    <button type="button" onClick={() => void verstuur()} disabled={bezig || !tekst.trim() || (tab === "reageren" && !kanBeantwoorden)} className="rounded-full bg-brand-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50">
                      {bezig ? "Bezig…" : tab === "notitie" ? "Notitie bewaren" : tab === "doorsturen" ? "Doorsturen" : "Verzenden"}
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}
        </Midden>

        {/* klantpaneel */}
        {toonKlant && (
          <aside className="hidden w-64 shrink-0 flex-col overflow-y-auto border-l border-hair bg-white lg:flex" aria-label="Klant">
            {paneel === "profiel" && (
              <>
                <div className="flex flex-col items-center border-b border-hair px-4 py-5 text-center">
                  {klantLaden ? (
                    <p className="text-xs text-neutralx-500">Laden…</p>
                  ) : klant ? (
                    <>
                      <Avatar naam={klant.naam} groot online={!!klant.laatsteLogin && nu - Date.parse(klant.laatsteLogin) < 3_600_000} />
                      <p className="mt-2 font-semibold">{klant.naam}</p>
                      <p className="truncate text-xs text-neutralx-500">{klant.bedrijven[0]?.naam ?? klant.email}</p>
                      <div className="mt-2 flex flex-wrap justify-center gap-1">
                        <Pil tekst={{ werker: "Werker", bedrijf: "Bedrijf", beheer: "ZekerFlex", onbekend: "Account" }[klant.rol]} toon="bg-brand-50 text-brand-700" />
                        {klant.geblokkeerd && <Pil tekst="Geblokkeerd" toon={TOON.rood!} />}
                        {!klant.emailBevestigd && <Pil tekst="E-mail niet bevestigd" toon={TOON.oranje!} />}
                      </div>
                    </>
                  ) : rij ? (
                    <>
                      <Avatar naam={rij.naam} groot />
                      <p className="mt-2 font-semibold">{rij.naam}</p>
                      <p className="text-xs text-neutralx-500">Geen ZekerFlex-account gevonden</p>
                      <p className="mt-2 text-xs text-neutralx-500">Zoek hierboven op naam, e-mailadres of bedrijf.</p>
                    </>
                  ) : (
                    <p className="text-xs text-neutralx-500">Kies een gesprek of zoek een account.</p>
                  )}
                </div>
                {klant &&
                  blok(
                    "geluk",
                    "Klantgeluk",
                    <dl>
                      {veld("Zaak", gesprek?.zaak ? `${gesprek.zaak.nummer} · ${gesprek.zaak.status}` : "–")}
                      {veld("Gesprekken", String(andereGesprekken.length + (rij ? 1 : 0)))}
                      {veld("Diensten", String(klant.diensten))}
                      {veld("Urenstaten", String(klant.urenstaten))}
                    </dl>,
                  )}
                {rij &&
                  blok(
                    "sessie",
                    "Sessie",
                    <dl>
                      {veld("Kanaal", KANAAL_LABEL[rij.kanaal])}
                      {veld("Via", rij.sub)}
                      {veld("Laatste activiteit", tijdLang(rij.tijd))}
                      {veld("Stand", rij.kanaalStand === "open" ? "Open" : rij.kanaalStand === "medewerker" ? "Bij medewerker" : "Gesloten")}
                    </dl>,
                  )}
                {klant &&
                  blok(
                    "profiel",
                    "Profiel",
                    <dl>
                      {veld("Naam", klant.naam)}
                      {veld("E-mailadres", <a href={`mailto:${klant.email}`} className="underline">{klant.email}</a>)}
                      {veld("Telefoon", klant.telefoon ? <a href={`tel:${klant.telefoon}`} className="underline">{klant.telefoon}</a> : "–")}
                      {veld("Klant-id", <span className="font-mono text-[11px]">{klant.userId.slice(0, 10)}…</span>)}
                      {veld("Aangemeld op", datumKort(klant.aangemeldOp))}
                      {veld("Laatste login", klant.laatsteLogin ? tijdLang(klant.laatsteLogin) : "Nog nooit")}
                      {veld("Identiteit (KYC)", klant.kyc)}
                    </dl>,
                  )}
                {klant &&
                  blok(
                    "activiteit",
                    klant.rol === "bedrijf" ? "Diensten van het bedrijf" : "Werk via ZekerFlex",
                    <dl>
                      {veld(klant.rol === "bedrijf" ? "Geplaatst" : "Aangenomen", `${klant.diensten} diensten`)}
                      {veld("Urenstaten", String(klant.urenstaten))}
                      {veld("Laatste dienst", klant.laatsteDienst ? `${klant.laatsteDienst.titel} · ${datumKort(klant.laatsteDienst.op)}` : "Nog geen")}
                      {klant.laatsteDienst && klant.rol !== "bedrijf" && veld("Bij", klant.laatsteDienst.bedrijf)}
                    </dl>,
                  )}
                {rij &&
                  blok(
                    "tags",
                    "Tags",
                    <div className="flex flex-wrap gap-1">
                      {rij.meta.labels.map((l) => <Pil key={l} tekst={l} toon={labelToon(l)} />)}
                      {rij.meta.team && <Pil tekst={rij.meta.team} toon={TOON.grijs!} />}
                      {rij.meta.labels.length === 0 && !rij.meta.team && <span className="text-xs text-neutralx-500">Geen labels. Zet ze via het labelknopje boven het gesprek.</span>}
                    </div>,
                  )}
                {klant &&
                  klant.bedrijven.length > 0 &&
                  blok(
                    "bedrijf",
                    "Bedrijf",
                    <ul className="space-y-1">
                      {klant.bedrijven.map((b) => (
                        <li key={b.id} className="flex justify-between gap-2"><span className="truncate font-medium">{b.naam}</span><span className="shrink-0 text-xs text-neutralx-500">{b.rol.replace("_", " ").toLowerCase()}</span></li>
                      ))}
                    </ul>,
                  )}
              </>
            )}
            {paneel === "notities" && (
              <div className="p-4">
                <h3 className="font-semibold">Notities</h3>
                {!rij || rij.meta.notities.length === 0 ? <p className="mt-2 text-xs text-neutralx-500">Nog geen interne notities bij dit gesprek. Kies het tabblad Notitie maken onder het gesprek.</p> : (
                  <ul className="mt-2 space-y-2">
                    {rij.meta.notities.map((n, i) => (
                      <li key={i} className="rounded-xl border border-money/30 bg-money-soft px-3 py-2"><p className="text-[11px] font-semibold text-money-ink">{n.doorNaam} · {tijdLang(n.op)}</p><p className="whitespace-pre-wrap">{n.tekst}</p></li>
                    ))}
                  </ul>
                )}
              </div>
            )}
            {paneel === "bijlagen" && (
              <div className="p-4">
                <h3 className="font-semibold">Bijlagen</h3>
                {!gesprek?.mail || !mailInhoud || mailInhoud.attachments.length === 0 ? <p className="mt-2 text-xs text-neutralx-500">Geen bijlagen in dit gesprek.</p> : (
                  <ul className="mt-2 space-y-1">
                    {mailInhoud.attachments.map((a) => <li key={a.index}><a href={`/api/klantenservice/mail/inbox/${gesprek.mail!.uid}/attachment/${a.index}`} className="inline-flex items-center gap-1 underline"><Icoon naam="paperclip" className="h-3.5 w-3.5" />{a.filename}</a></li>)}
                  </ul>
                )}
              </div>
            )}
            {paneel === "gesprekken" && (
              <div className="p-4">
                <h3 className="font-semibold">Andere gesprekken van deze klant</h3>
                {andereGesprekken.length === 0 ? <p className="mt-2 text-xs text-neutralx-500">Geen andere gesprekken gevonden op dit e-mailadres, nummer of account.</p> : (
                  <ul className="mt-2 space-y-1">
                    {andereGesprekken.map((r) => (
                      <li key={r.id}><button type="button" onClick={() => setActief(r.id)} className="w-full rounded-lg border border-hair px-3 py-2 text-left hover:bg-neutralx-50"><span className="flex items-center justify-between gap-2 text-xs text-neutralx-500"><span className="inline-flex items-center gap-1"><Icoon naam={KANAAL_ICOON[r.kanaal]} className="h-3.5 w-3.5" />{KANAAL_LABEL[r.kanaal]}</span>{geledenKort(r.tijd, nu)}</span><span className="line-clamp-2">{r.voorbeeld}</span></button></li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </aside>
        )}
        {toonKlant && (
          <nav className="hidden w-11 shrink-0 flex-col items-center gap-1 border-l border-hair bg-white py-2 lg:flex" aria-label="Klantpaneel">
            {zijknop("contacten", "Profiel", paneel === "profiel", () => setPaneel("profiel"))}
            {zijknop("notitie", "Notities", paneel === "notities", () => setPaneel("notities"), rij?.meta.notities.length || undefined)}
            {zijknop("paperclip", "Bijlagen", paneel === "bijlagen", () => setPaneel("bijlagen"))}
            {zijknop("gesprekken", "Gesprekken van deze klant", paneel === "gesprekken", () => setPaneel("gesprekken"), andereGesprekken.length || undefined)}
            {klant && ik.beheer && (
              <Link href={`/admin/gebruikers/${klant.userId}`} title="Account in Beheer" aria-label="Account in Beheer" className="flex h-10 w-10 items-center justify-center rounded-xl text-neutralx-600 hover:bg-neutralx-100 hover:text-ink"><Icoon naam="link" className="h-5 w-5" /></Link>
            )}
            {zijknop("plus", "Nieuw bericht", false, () => { setOpstellen({ aan: klant?.email ?? rij?.klant.email ?? "", onderwerp: "", tekst: "" }); setActief(null); })}
            {zijknop("uit", "Klantpaneel verbergen", false, () => setToonKlant(false))}
          </nav>
        )}
          </>
        )}
      </div>
    </div>
  );
}
