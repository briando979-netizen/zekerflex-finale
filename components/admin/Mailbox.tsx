"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { PageHead, Pill } from "@/components/admin/kit";
import { MailToolsBar } from "@/components/mail/MailToolsBar";
import { mailStatusLabel } from "@/lib/mail/bounce";
import { grootteTekst, leesBijlagenUitLog, type BijlageInLog } from "@/lib/mail/bijlagen-log";
import {
  BIJLAGEN_MAX_AANTAL,
  BIJLAGEN_MAX_BYTES,
  POSTVAK_EERST,
  POSTVAK_MAX,
  antwoordOnderwerp,
  citaat,
  doorgestuurd,
  doorstuurOnderwerp,
  filterPostvak,
  telPostvak,
  type PostvakActie,
} from "@/lib/mail/postvak-kern";

// ---------------------------------------------------------------------------
// Beheer → Mailbox (9 dec 2026, opnieuw ingedeeld zoals een gewoon mailprogramma): links de mappen en "Opstellen",
// in het midden de lijst met vinkjes en sterren, rechts het bericht met snel antwoorden. Het postvak is het echte
// postvak van info@ (IMAP); "Verstuurd" is het eigen logboek van wat ZekerFlex verstuurde. Er wordt nooit een mail
// verwijderd: afhandelen zet hem in de map Afgehandeld, en terugzetten haalt hem daar weer uit.
// ---------------------------------------------------------------------------

interface SentMsg {
  id: string;
  at: string;
  from: string;
  to: string[];
  subject: string;
  text: string;
  html?: string;
  kind: string;
  delivered: boolean;
  transport: "smtp" | "mailbox";
  error?: string;
  suppressed?: string;
  bounce?: { soort: "hard" | "beleid" | "zacht"; code: string; at: string };
  /** welke bijlagen meegingen (naam, soort, grootte); de inhoud wordt niet bewaard */
  attachments?: BijlageInLog[];
}

const STATUS_KLASSE = { ok: "text-ok", warn: "text-warn", crit: "text-crit", neutral: "text-neutralx-400" } as const;
interface SentPayload {
  transport: { smtp: boolean; host: string | null; port: number; secure: boolean; auth: boolean; from: string; admin: string };
  stats: { total: number; delivered: number; failed: number };
  messages: SentMsg[];
}

const KIND_LABEL: Record<string, string> = {
  verification: "Verificatie",
  welcome: "Welkom",
  test: "Test",
  generic: "Bericht",
  "nieuwsbrief-bevestiging": "Nieuwsbrief · opt-in",
  nieuwsbrief: "Nieuwsbrief",
};

interface InboxMsg {
  uid: number;
  date: string | null;
  subject: string | null;
  fromName: string | null;
  fromAddress: string | null;
  replyToAddress?: string | null;
  messageId?: string | null;
  seen: boolean;
  answered?: boolean;
  flagged?: boolean;
}
interface InboxPayload {
  configured: boolean;
  host?: string;
  messages: InboxMsg[];
  /** er zijn mogelijk oudere berichten dan er nu getoond worden */
  meer?: boolean;
}
interface Attachment {
  index: number;
  filename: string;
  contentType: string;
  size: number;
}
interface Inhoud {
  text: string;
  attachments: Attachment[];
  html?: string;
}
interface Bijlage {
  naam: string;
  soort: string;
  base64: string;
  grootte: number;
}

/** De mappen links. De eerste drie lezen het postvak in (met een filter), Afgehandeld is een eigen map op de mailserver. */
const MAPPEN = [
  { id: "inbox", tekst: "Postvak in", teken: "📥" },
  { id: "ster", tekst: "Met ster", teken: "★" },
  { id: "onbeantwoord", tekst: "Nog beantwoorden", teken: "↩" },
  { id: "afgehandeld", tekst: "Afgehandeld", teken: "✓" },
  { id: "sent", tekst: "Verstuurd", teken: "➤" },
] as const;
type MapId = (typeof MAPPEN)[number]["id"];
type Selection = { soort: "inbox"; uid: number } | { soort: "sent"; id: string } | { soort: "compose" } | null;

const CONCEPT_SLEUTEL = "zf-beheer-mail-concept";
const BULK_MAX = 25;
const TZ = "Europe/Amsterdam";

const money = (n: number) => n.toLocaleString("nl-NL");
const wanneer = (d: string | null) => (d ? new Date(d).toLocaleString("nl-NL", { timeZone: TZ, dateStyle: "long", timeStyle: "short" }) : "");
const dag = (d: Date) => d.toLocaleDateString("nl-NL", { timeZone: TZ });
/** vandaag: alleen de tijd; anders de dag en de maand (zoals in een mailprogramma) */
function kort(d: string | null): string {
  if (!d) return "";
  const t = new Date(d);
  if (Number.isNaN(t.getTime())) return "";
  return dag(t) === dag(new Date())
    ? t.toLocaleTimeString("nl-NL", { timeZone: TZ, hour: "2-digit", minute: "2-digit" })
    : t.toLocaleDateString("nl-NL", { timeZone: TZ, day: "numeric", month: "short" });
}
const afzender = (m: InboxMsg) => (m.fromName && m.fromAddress ? `${m.fromName} <${m.fromAddress}>` : (m.fromName ?? m.fromAddress ?? "onbekend"));
const naamVan = (m: InboxMsg) => m.fromName || m.fromAddress || "onbekend";
const letter = (s: string) => (s.trim()[0] ?? "?").toUpperCase();

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Wat een actie in de lijst van de browser verandert (de server doet hetzelfde op de mailserver). */
const NA_ACTIE: Partial<Record<PostvakActie, Partial<InboxMsg>>> = {
  gelezen: { seen: true },
  ongelezen: { seen: false },
  ster: { flagged: true },
  "geen-ster": { flagged: false },
};

/**
 * De opgemaakte versie van een mail in een afgesloten kader: geen scripts, geen formulieren, en niets van buiten laden
 * (ook geen plaatjes: die verraden aan de afzender dat de mail geopend is).
 */
const kaderVoor = (html: string) =>
  `<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:"><style>body{font:14px/1.6 system-ui,sans-serif;color:#1f2a24;margin:12px;word-break:break-word}img{max-width:100%;height:auto}table{max-width:100%}</style>${html}`;

function bestandNaarBijlage(f: File): Promise<Bijlage> {
  return new Promise((resolve, reject) => {
    const lezer = new FileReader();
    lezer.onerror = () => reject(new Error("lezen mislukt"));
    lezer.onload = () => {
      const uit = String(lezer.result ?? "");
      resolve({ naam: f.name.replace(/[\\/\r\n"<>|:*?]/g, "_").slice(0, 160) || "bijlage", soort: f.type || "application/octet-stream", base64: uit.slice(uit.indexOf(",") + 1), grootte: f.size });
    };
    lezer.readAsDataURL(f);
  });
}

export function Mailbox({ children }: { children?: ReactNode } = {}) {
  const [map, setMap] = useState<MapId>("inbox");
  const [query, setQuery] = useState("");
  const [alleenOngelezen, setAlleenOngelezen] = useState(false);
  const [selection, setSelection] = useState<Selection>(null);
  const [gekozen, setGekozen] = useState<number[]>([]);

  const [sent, setSent] = useState<SentPayload | null>(null);
  const [inbox, setInbox] = useState<InboxPayload | null>(null);
  const [afgehandeld, setAfgehandeld] = useState<InboxPayload | null>(null);
  const [inboxError, setInboxError] = useState<string | null>(null);
  const [inboxLoading, setInboxLoading] = useState(true);
  const [limiet, setLimiet] = useState(POSTVAK_EERST);
  const limietRef = useRef(POSTVAK_EERST);
  const mapRef = useRef<MapId>("inbox");

  // de inhoud van geopende berichten, per map en uid ("inbox:12", "afgehandeld:7")
  const [inhoud, setInhoud] = useState<Record<string, Inhoud>>({});
  const [bodyLoading, setBodyLoading] = useState<string | null>(null);
  const [opmaak, setOpmaak] = useState(false);

  const [to, setTo] = useState("");
  const [subject, setSubject] = useState("");
  const [composeBody, setComposeBody] = useState("");
  const [bijlagen, setBijlagen] = useState<Bijlage[]>([]);
  const [antwoordOp, setAntwoordOp] = useState<{ uid: number; messageId: string | null } | null>(null);
  const [conceptBewaard, setConceptBewaard] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendMsg, setSendMsg] = useState<string | null>(null);
  const [snel, setSnel] = useState("");
  const [testing, setTesting] = useState(false);
  const [resending, setResending] = useState(false);
  const [actieBezig, setActieBezig] = useState(false);
  const [melding, setMelding] = useState<{ fout: boolean; tekst: string } | null>(null);

  const eigenMap = map === "afgehandeld";
  const mapVraag = eigenMap ? "afgehandeld" : null;
  const sleutel = (uid: number) => `${eigenMap ? "afgehandeld" : "inbox"}:${uid}`;

  async function refreshSent() {
    try {
      const res = await fetch("/api/admin/mail", { cache: "no-store" });
      if (res.ok) setSent(await res.json());
    } catch {
      /* de volgende ronde probeert het opnieuw */
    }
  }
  useEffect(() => {
    void refreshSent();
    const t = setInterval(() => void refreshSent(), 15000);
    return () => clearInterval(t);
  }, []);

  async function refreshInbox() {
    try {
      const res = await fetch(`/api/admin/mail/inbox?limit=${limietRef.current}`, { cache: "no-store" });
      const d = await res.json();
      if (!res.ok) {
        setInbox(null);
        setInboxError(d?.error?.message ?? "Postvak in kon niet worden geladen.");
      } else {
        setInbox(d);
        setInboxError(null);
      }
    } catch {
      setInboxError("Postvak in kon niet worden geladen.");
    } finally {
      setInboxLoading(false);
    }
  }
  async function refreshAfgehandeld() {
    try {
      const res = await fetch(`/api/admin/mail/inbox?map=afgehandeld&limit=${POSTVAK_MAX}`, { cache: "no-store" });
      if (res.ok) setAfgehandeld(await res.json());
    } catch {
      /* de lijst blijft zoals hij was */
    }
  }
  useEffect(() => {
    void refreshInbox();
    const t = setInterval(() => {
      void refreshInbox();
      if (mapRef.current === "afgehandeld") void refreshAfgehandeld();
    }, 30000);
    return () => clearInterval(t);
  }, []);

  function kiesMap(id: MapId) {
    mapRef.current = id;
    setMap(id);
    setSelection(null);
    setGekozen([]);
    setMelding(null);
    if (id === "afgehandeld") void refreshAfgehandeld();
  }

  function meerLaden() {
    const volgende = Math.min(limiet + POSTVAK_EERST, POSTVAK_MAX);
    limietRef.current = volgende;
    setLimiet(volgende);
    void refreshInbox();
  }

  const pasLijstAan = (fn: (lijst: InboxMsg[]) => InboxMsg[]) => {
    const zet = eigenMap ? setAfgehandeld : setInbox;
    zet((cur) => (cur ? { ...cur, messages: fn(cur.messages) } : cur));
  };

  async function openBericht(m: InboxMsg) {
    setSelection({ soort: "inbox", uid: m.uid });
    setSnel("");
    setOpmaak(false);
    setMelding(null);
    const k = sleutel(m.uid);
    if (inhoud[k]) return;
    setBodyLoading(k);
    try {
      const res = await fetch(`/api/admin/mail/inbox/${m.uid}${mapVraag ? `?map=${mapVraag}` : ""}`, { cache: "no-store" });
      const d = await res.json();
      const nieuw: Inhoud = res.ok
        ? { text: String(d.text ?? ""), attachments: Array.isArray(d.attachments) ? d.attachments : [], ...(typeof d.html === "string" ? { html: d.html } : {}) }
        : { text: d?.error?.message ?? "Kon bericht niet laden.", attachments: [] };
      setInhoud((cur) => ({ ...cur, [k]: nieuw }));
      // de server zet het bericht op gelezen bij het ophalen: de stip in de lijst volgt meteen
      if (res.ok) pasLijstAan((lijst) => lijst.map((x) => (x.uid === m.uid ? { ...x, seen: true } : x)));
    } catch {
      setInhoud((cur) => ({ ...cur, [k]: { text: "Kon bericht niet laden.", attachments: [] } }));
    } finally {
      setBodyLoading(null);
    }
  }

  /** Eén actie op één bericht op de mailserver; true als het lukte. */
  async function stuurActie(uid: number, actie: PostvakActie): Promise<string | null> {
    try {
      const res = await fetch(`/api/admin/mail/inbox/${uid}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ actie, ...(mapVraag ? { map: mapVraag } : {}) }),
      });
      if (res.ok) return null;
      const d = await res.json().catch(() => ({}));
      return d?.error?.message ?? "Dat lukte niet.";
    } catch {
      return "Dat lukte niet: geen verbinding.";
    }
  }

  /** gelezen/ongelezen, ster, afhandelen of terugzetten op een of meer berichten; de lijst volgt per gelukt bericht */
  async function doeActie(uids: number[], actie: PostvakActie) {
    if (actieBezig || uids.length === 0) return;
    setActieBezig(true);
    setMelding(null);
    let gelukt = 0;
    let fout: string | null = null;
    for (const uid of uids.slice(0, BULK_MAX)) {
      const f = await stuurActie(uid, actie);
      if (f) {
        fout = f;
        break;
      }
      gelukt += 1;
      const na = NA_ACTIE[actie];
      if (na) pasLijstAan((lijst) => lijst.map((x) => (x.uid === uid ? { ...x, ...na } : x)));
      else pasLijstAan((lijst) => lijst.filter((x) => x.uid !== uid));
    }
    const weg = actie === "afhandelen" || actie === "terugzetten";
    if (weg || actie === "ongelezen") {
      setSelection((cur) => (cur?.soort === "inbox" && uids.includes(cur.uid) ? null : cur));
    }
    if (weg && gelukt > 0) {
      if (actie === "terugzetten") void refreshInbox();
      setMelding({ fout: false, tekst: actie === "afhandelen" ? `${gelukt} afgehandeld. ${gelukt === 1 ? "Het staat" : "Ze staan"} nu in de map Afgehandeld.` : `${gelukt} teruggezet in het postvak in.` });
    }
    if (fout) setMelding({ fout: true, tekst: fout });
    setGekozen([]);
    setActieBezig(false);
  }

  // --- opstellen -----------------------------------------------------------------------------------------------
  function opstellen(voor?: { to?: string; subject?: string; text?: string; antwoordOp?: { uid: number; messageId: string | null } }) {
    let concept: { to?: string; subject?: string; text?: string } | null = null;
    if (!voor) {
      try {
        concept = JSON.parse(window.localStorage.getItem(CONCEPT_SLEUTEL) ?? "null");
      } catch {
        concept = null;
      }
    }
    const bron = voor ?? concept ?? {};
    setTo(String(bron.to ?? ""));
    setSubject(String(bron.subject ?? ""));
    setComposeBody(String(bron.text ?? ""));
    setBijlagen([]);
    setAntwoordOp(voor?.antwoordOp ?? null);
    setSendMsg(!voor && concept ? "Je concept van eerder staat er weer." : null);
    setSelection({ soort: "compose" });
  }

  // het concept van een nieuw bericht blijft in deze browser bewaard tot het verstuurd of weggegooid is
  useEffect(() => {
    if (selection?.soort !== "compose" || antwoordOp) return;
    const t = setTimeout(() => {
      try {
        if (to || subject || composeBody) {
          window.localStorage.setItem(CONCEPT_SLEUTEL, JSON.stringify({ to, subject, text: composeBody }));
          setConceptBewaard(true);
        } else {
          window.localStorage.removeItem(CONCEPT_SLEUTEL);
          setConceptBewaard(false);
        }
      } catch {
        /* geen opslag in deze browser: dan geen concept */
      }
    }, 600);
    return () => clearTimeout(t);
  }, [to, subject, composeBody, selection, antwoordOp]);

  function gooiConceptWeg() {
    try {
      window.localStorage.removeItem(CONCEPT_SLEUTEL);
    } catch {
      /* niets te wissen */
    }
    setConceptBewaard(false);
    setTo("");
    setSubject("");
    setComposeBody("");
    setBijlagen([]);
    setAntwoordOp(null);
    setSelection(null);
  }

  async function voegBijlagenToe(files: FileList | null) {
    if (!files || files.length === 0) return;
    const nieuw: Bijlage[] = [];
    for (const f of Array.from(files)) nieuw.push(await bestandNaarBijlage(f).catch(() => ({ naam: "", soort: "", base64: "", grootte: 0 })));
    const samen = [...bijlagen, ...nieuw.filter((b) => b.base64)];
    if (samen.length > BIJLAGEN_MAX_AANTAL) return setSendMsg(`Je kunt hooguit ${BIJLAGEN_MAX_AANTAL} bijlagen meesturen.`);
    if (samen.reduce((s, b) => s + b.grootte, 0) > BIJLAGEN_MAX_BYTES) return setSendMsg("De bijlagen zijn samen groter dan 8 MB.");
    setSendMsg(null);
    setBijlagen(samen);
  }

  /** Verstuurt een bericht; geeft de melding terug (en of het afgeleverd is). */
  async function verstuur(bericht: { to: string; subject: string; text: string; bijlagen?: Bijlage[]; antwoordOp?: { uid: number; messageId: string | null } | null }): Promise<{ ok: boolean; tekst: string }> {
    try {
      const res = await fetch("/api/admin/mail/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: bericht.to,
          subject: bericht.subject,
          text: bericht.text,
          ...(bericht.antwoordOp ? { antwoordOpUid: bericht.antwoordOp.uid, ...(bericht.antwoordOp.messageId ? { inReplyTo: bericht.antwoordOp.messageId } : {}) } : {}),
          ...(bericht.bijlagen && bericht.bijlagen.length > 0 ? { bijlagen: bericht.bijlagen.map((b) => ({ naam: b.naam, soort: b.soort, base64: b.base64 })) } : {}),
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) return { ok: false, tekst: d?.error?.message ?? "Versturen mislukt." };
      // een afgeleverd antwoord: het oorspronkelijke bericht staat nu op "beantwoord"
      if (bericht.antwoordOp && d.delivered) {
        const uid = bericht.antwoordOp.uid;
        setInbox((cur) => (cur ? { ...cur, messages: cur.messages.map((x) => (x.uid === uid ? { ...x, seen: true, answered: true } : x)) } : cur));
      }
      void refreshSent();
      return d.delivered
        ? { ok: true, tekst: `Verstuurd naar ${bericht.to}.` }
        : { ok: false, tekst: d.transport === "smtp" ? `Niet afgeleverd: de mailserver gaf een fout (${d.error ?? "onbekend"}). Het bericht staat bij Verstuurd.` : "Bewaard bij Verstuurd, maar er is geen mailserver ingesteld." };
    } catch {
      return { ok: false, tekst: "Versturen mislukt: geen verbinding." };
    }
  }

  async function sendCustom() {
    if (sending) return;
    const mist = !to.includes("@") ? "Vul een e-mailadres in bij Aan." : subject.trim().length < 2 ? "Vul een onderwerp in." : composeBody.trim().length < 2 ? "Typ eerst een bericht." : null;
    if (mist) return setSendMsg(mist);
    setSending(true);
    setSendMsg(null);
    const uit = await verstuur({ to, subject, text: composeBody, bijlagen, antwoordOp });
    setSending(false);
    if (!uit.ok) return setSendMsg(uit.tekst);
    try {
      window.localStorage.removeItem(CONCEPT_SLEUTEL);
    } catch {
      /* niets te wissen */
    }
    setConceptBewaard(false);
    setTo("");
    setSubject("");
    setComposeBody("");
    setBijlagen([]);
    setAntwoordOp(null);
    setSelection(null);
    setMelding({ fout: false, tekst: uit.tekst });
  }

  async function sendSnel(m: InboxMsg) {
    if (sending || snel.trim().length < 2) return;
    setSending(true);
    setMelding(null);
    const origineel = inhoud[sleutel(m.uid)]?.text ?? "";
    const uit = await verstuur({
      to: m.replyToAddress ?? m.fromAddress ?? "",
      subject: antwoordOnderwerp(m.subject),
      text: `${snel.trim()}${origineel ? citaat(origineel, afzender(m), wanneer(m.date)) : ""}`,
      antwoordOp: eigenMap ? null : { uid: m.uid, messageId: m.messageId ?? null },
    });
    setSending(false);
    if (uit.ok) setSnel("");
    setMelding({ fout: !uit.ok, tekst: uit.tekst });
  }

  function beantwoord(m: InboxMsg) {
    const tekst = inhoud[sleutel(m.uid)]?.text;
    opstellen({
      to: m.replyToAddress ?? m.fromAddress ?? "",
      subject: antwoordOnderwerp(m.subject),
      text: tekst ? citaat(tekst, afzender(m), wanneer(m.date)) : "",
      ...(eigenMap ? {} : { antwoordOp: { uid: m.uid, messageId: m.messageId ?? null } }),
    });
  }
  function stuurDoor(m: InboxMsg) {
    opstellen({ to: "", subject: doorstuurOnderwerp(m.subject), text: doorgestuurd(inhoud[sleutel(m.uid)]?.text ?? "", afzender(m), wanneer(m.date), m.subject) });
  }

  async function sendTest() {
    setTesting(true);
    try {
      const res = await fetch("/api/admin/mail/test", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
      const d = await res.json();
      setSendMsg(!res.ok ? (d?.error?.message ?? "Testmail mislukt.") : d.delivered ? `Testmail afgeleverd bij ${d.to}.` : `Testmail niet afgeleverd: ${d.error ?? "geen mailserver ingesteld"}.`);
      void refreshSent();
    } catch {
      setSendMsg("Testmail mislukt.");
    } finally {
      setTesting(false);
    }
  }

  async function resend(payload: { id: string } | { allFailed: true }) {
    if (resending) return;
    setResending(true);
    setMelding({ fout: false, tekst: "Opnieuw versturen…" });
    try {
      const res = await fetch("/api/admin/mail/resend", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) setMelding({ fout: true, tekst: d?.error?.message ?? "Opnieuw versturen mislukt." });
      else if (d.count === 0) setMelding({ fout: false, tekst: "Geen mislukte mails om opnieuw te versturen." });
      else setMelding({ fout: Boolean(d.failed), tekst: `${d.delivered} van ${d.count} alsnog afgeleverd${d.failed ? `, ${d.failed} nog steeds mislukt${d.error ? ` (${d.error})` : ""}` : ""}.` });
      await refreshSent();
    } catch {
      setMelding({ fout: true, tekst: "Opnieuw versturen mislukt: geen verbinding." });
    } finally {
      setResending(false);
    }
  }

  // --- wat er te zien is -----------------------------------------------------------------------------------------
  const t = sent?.transport;
  const smtpOk = Boolean(t?.smtp);
  const aantallen = useMemo(() => telPostvak(inbox?.messages ?? []), [inbox]);
  const bron = useMemo(() => (eigenMap ? (afgehandeld?.messages ?? []) : (inbox?.messages ?? [])), [eigenMap, afgehandeld, inbox]);
  const lijst = useMemo(() => {
    const basis = filterPostvak(bron, map === "ster" ? "ster" : map === "onbeantwoord" ? "onbeantwoord" : "alles", query);
    return alleenOngelezen ? basis.filter((m) => !m.seen) : basis;
  }, [bron, map, query, alleenOngelezen]);
  const q = query.trim().toLowerCase();
  const sentShown = useMemo(() => (sent?.messages ?? []).filter((m) => !q || m.subject.toLowerCase().includes(q) || m.to.join(" ").toLowerCase().includes(q)), [sent, q]);

  const open = selection?.soort === "inbox" ? (bron.find((m) => m.uid === selection.uid) ?? null) : null;
  const openInhoud = open ? inhoud[sleutel(open.uid)] : undefined;
  const openSent = selection?.soort === "sent" ? (sent?.messages.find((m) => m.id === selection.id) ?? null) : null;
  const telling: Record<MapId, number | null> = {
    inbox: aantallen.ongelezen || null,
    ster: aantallen.ster || null,
    onbeantwoord: aantallen.onbeantwoord || null,
    afgehandeld: null,
    sent: sent && sent.stats.failed > 0 ? sent.stats.failed : null,
  };
  const allesGekozen = lijst.length > 0 && lijst.every((m) => gekozen.includes(m.uid));
  const mapTekst = MAPPEN.find((m) => m.id === map)?.tekst ?? "";
  const knop = "rounded-lg border border-hairstrong px-2.5 py-1.5 text-xs font-semibold text-ink hover:border-ink disabled:opacity-50";

  return (
    <div className="space-y-4">
      <PageHead
        title="Mailbox"
        subtitle={`${t?.admin ? `Het postvak van ${t.admin}` : "Inkomende en uitgaande e-mail van ZekerFlex"}${inbox?.host ? ` (${inbox.host})` : ""}`}
        meta={<Pill tone={!sent ? "neutral" : smtpOk ? "ok" : "warn"}>{!sent ? "Status laden" : smtpOk ? "Mailserver actief" : "Geen mailserver ingesteld"}</Pill>}
      />

      {sent && !smtpOk && (
        <div className="card space-y-1 p-4 text-sm text-neutralx-700">
          <p className="font-semibold text-ink">Er is nog geen mailserver ingesteld</p>
          <p>Berichten worden alleen hier bewaard en niet echt verstuurd. Zet SMTP_HOST, SMTP_PORT, SMTP_USER en SMTP_PASS in de instellingen van de server.</p>
        </div>
      )}

      <div className="card grid overflow-hidden lg:h-[calc(100dvh-11rem)] lg:min-h-[36rem] lg:grid-cols-[210px_minmax(300px,380px)_1fr]">
        {/* mappen */}
        <nav aria-label="Mappen" className="flex flex-col gap-3 border-b border-hair bg-paper-soft p-3 lg:border-b-0 lg:border-r">
          <button type="button" onClick={() => opstellen()} className="btn-primary w-full justify-center text-sm">
            ✎ Opstellen
          </button>
          <ul className="flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible">
            {MAPPEN.map((m) => (
              <li key={m.id} className="flex-shrink-0">
                <button
                  type="button"
                  aria-current={map === m.id ? "page" : undefined}
                  onClick={() => kiesMap(m.id)}
                  className={`flex w-full items-center gap-2 rounded-full px-3 py-2 text-left text-sm ${map === m.id ? "bg-ink font-semibold text-white" : "text-neutralx-700 hover:bg-white"}`}
                >
                  <span aria-hidden className="w-4 text-center">{m.teken}</span>
                  <span className="flex-1 whitespace-nowrap">{m.tekst}</span>
                  {telling[m.id] !== null && <span className={`text-xs font-bold ${m.id === "sent" && map !== m.id ? "text-crit" : ""}`}>{money(telling[m.id] ?? 0)}</span>}
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-auto hidden text-[11px] leading-relaxed text-neutralx-500 lg:block">
            Afhandelen zet een bericht in de map Afgehandeld. Er wordt nooit iets verwijderd.
          </p>
        </nav>

        {/* lijst */}
        <div className="flex max-h-[70vh] min-h-0 flex-col border-b border-hair lg:max-h-none lg:border-b-0 lg:border-r">
          <div className="flex items-center gap-2 border-b border-hair px-3 py-2">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Zoeken in ${mapTekst.toLowerCase()}`}
              aria-label="Zoeken"
              className="w-full rounded-full border border-hair bg-paper-soft px-3 py-1.5 text-sm outline-none placeholder:text-neutralx-400 focus:border-ink"
            />
            <button type="button" onClick={() => { void refreshInbox(); if (eigenMap) void refreshAfgehandeld(); void refreshSent(); }} className={knop} aria-label="Verversen">
              ↻
            </button>
          </div>

          {map !== "sent" && (
            <div className="flex min-h-[44px] flex-wrap items-center gap-2 border-b border-hair px-3 py-1.5 text-xs">
              <label className="flex items-center gap-2 font-medium text-neutralx-600">
                <input
                  type="checkbox"
                  checked={allesGekozen}
                  onChange={(e) => setGekozen(e.target.checked ? lijst.slice(0, BULK_MAX).map((m) => m.uid) : [])}
                  className="accent-brand-500"
                  aria-label="Alles kiezen"
                />
                {gekozen.length > 0 ? `${gekozen.length} gekozen` : "Alles"}
              </label>
              {gekozen.length > 0 ? (
                <>
                  {eigenMap ? (
                    <button type="button" disabled={actieBezig} onClick={() => void doeActie(gekozen, "terugzetten")} className={knop}>Terug naar postvak</button>
                  ) : (
                    <button type="button" disabled={actieBezig} onClick={() => void doeActie(gekozen, "afhandelen")} className={knop}>Afhandelen</button>
                  )}
                  <button type="button" disabled={actieBezig} onClick={() => void doeActie(gekozen, "gelezen")} className={knop}>Gelezen</button>
                  <button type="button" disabled={actieBezig} onClick={() => void doeActie(gekozen, "ongelezen")} className={knop}>Ongelezen</button>
                  <button type="button" disabled={actieBezig} onClick={() => void doeActie(gekozen, "ster")} className={knop}>★ Ster</button>
                  {actieBezig && <span className="text-neutralx-500">bezig…</span>}
                </>
              ) : (
                <label className="ml-auto flex items-center gap-2 font-medium text-neutralx-600">
                  <input type="checkbox" checked={alleenOngelezen} onChange={(e) => setAlleenOngelezen(e.target.checked)} className="accent-brand-500" />
                  Alleen ongelezen
                </label>
              )}
            </div>
          )}

          <div className="flex-1 overflow-y-auto">
            {map === "sent" ? (
              sentShown.length === 0 ? (
                <p className="px-4 py-10 text-center text-sm text-neutralx-400">{q ? "Niets gevonden." : "Nog geen berichten verstuurd."}</p>
              ) : (
                <ul className="divide-y divide-hair">
                  {sentShown.map((m) => (
                    <li key={m.id}>
                      <button
                        type="button"
                        onClick={() => setSelection({ soort: "sent", id: m.id })}
                        className={`flex w-full items-start gap-2 px-4 py-3 text-left hover:bg-paper-soft ${selection?.soort === "sent" && selection.id === m.id ? "bg-paper-soft" : ""}`}
                      >
                        <span className="min-w-0 flex-1">
                          <span className="flex items-baseline gap-2">
                            <span className="min-w-0 flex-1 truncate text-sm text-ink">Aan: {m.to.join(", ")}</span>
                            <span className="flex-shrink-0 text-[11px] text-neutralx-400">{kort(m.at)}</span>
                          </span>
                          <span className="block truncate text-sm text-ink-soft">{m.subject}</span>
                          <span className={`block text-[11px] ${STATUS_KLASSE[mailStatusLabel(m).toon]}`}>{mailStatusLabel(m).label}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )
            ) : inboxLoading && !eigenMap ? (
              <p className="px-4 py-10 text-center text-sm text-neutralx-400">Laden…</p>
            ) : inboxError && !eigenMap ? (
              <p role="alert" className="px-4 py-6 text-sm text-neutralx-600">{inboxError}</p>
            ) : eigenMap && !afgehandeld ? (
              <p className="px-4 py-10 text-center text-sm text-neutralx-400">Laden…</p>
            ) : lijst.length === 0 ? (
              <p className="px-4 py-10 text-center text-sm text-neutralx-400">{q || alleenOngelezen ? "Niets gevonden." : map === "inbox" ? "Je postvak is leeg." : "Hier staat niets."}</p>
            ) : (
              <>
                <ul className="divide-y divide-hair">
                  {lijst.map((m) => {
                    const actief = selection?.soort === "inbox" && selection.uid === m.uid;
                    return (
                      <li key={m.uid} className={`flex items-start gap-2 px-3 py-2.5 ${actief ? "bg-paper-soft" : m.seen ? "" : "bg-white"} hover:bg-paper-soft`}>
                        <input
                          type="checkbox"
                          checked={gekozen.includes(m.uid)}
                          onChange={(e) => setGekozen((cur) => (e.target.checked ? [...cur, m.uid].slice(0, BULK_MAX) : cur.filter((u) => u !== m.uid)))}
                          className="mt-1 accent-brand-500"
                          aria-label={`Kies het bericht van ${naamVan(m)}`}
                        />
                        <button
                          type="button"
                          disabled={actieBezig}
                          onClick={() => void doeActie([m.uid], m.flagged ? "geen-ster" : "ster")}
                          aria-label={m.flagged ? "Ster weghalen" : "Ster geven"}
                          aria-pressed={Boolean(m.flagged)}
                          className={`flex-shrink-0 text-base leading-6 ${m.flagged ? "text-warn" : "text-neutralx-300 hover:text-warn"}`}
                        >
                          {m.flagged ? "★" : "☆"}
                        </button>
                        <button type="button" onClick={() => void openBericht(m)} className="min-w-0 flex-1 text-left">
                          <span className="flex items-baseline gap-2">
                            <span className={`min-w-0 flex-1 truncate text-sm ${m.seen ? "text-ink-soft" : "font-bold text-ink"}`}>{naamVan(m)}</span>
                            <span className={`flex-shrink-0 text-[11px] ${m.seen ? "text-neutralx-400" : "font-bold text-ink"}`}>{kort(m.date)}</span>
                          </span>
                          <span className={`block truncate text-sm ${m.seen ? "text-neutralx-600" : "font-semibold text-ink"}`}>{m.subject || "(geen onderwerp)"}</span>
                          {(m.answered || !m.seen) && (
                            <span className="mt-0.5 flex gap-2 text-[11px]">
                              {!m.seen && <span className="font-semibold text-brand-600">nieuw</span>}
                              {m.answered && <span className="font-semibold text-ok">↩ beantwoord</span>}
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
                {!eigenMap && inbox?.meer && limiet < POSTVAK_MAX && (
                  <button type="button" onClick={meerLaden} className="w-full border-t border-hair px-4 py-3 text-xs font-semibold text-neutralx-600 hover:bg-paper-soft hover:text-ink">
                    Oudere berichten laden
                  </button>
                )}
              </>
            )}
          </div>

          {map === "sent" && sent && (
            <div className="border-t border-hair px-4 py-2 text-[11px] text-neutralx-500">
              {money(sent.stats.total)} verstuurd, <span className="text-ok">{money(sent.stats.delivered)} afgeleverd</span>
              {sent.stats.failed > 0 && (
                <>
                  , <span className="text-crit">{money(sent.stats.failed)} mislukt</span>{" "}
                  <button type="button" disabled={resending} onClick={() => void resend({ allFailed: true })} className="font-semibold text-crit underline hover:text-ink disabled:opacity-50">
                    {resending ? "bezig…" : "opnieuw versturen"}
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {/* lezen en opstellen */}
        <div className="flex min-h-0 flex-col overflow-y-auto">
          {melding && (
            <p role={melding.fout ? "alert" : "status"} className={`border-b border-hair px-6 py-2 text-sm ${melding.fout ? "bg-crit/10 text-crit" : "bg-ok/10 text-ink"}`}>
              {melding.tekst}
            </p>
          )}
          {selection?.soort === "compose" ? (
            <div className="space-y-3 p-6">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-lg font-bold">{antwoordOp ? "Antwoord" : "Nieuw bericht"}</h2>
                {!antwoordOp && conceptBewaard && <span className="text-[11px] text-neutralx-400">Concept bewaard</span>}
              </div>
              <label className="block">
                <span className="field-label">Aan</span>
                <input type="email" value={to} onChange={(e) => setTo(e.target.value)} placeholder="naam@voorbeeld.nl" className="w-full rounded-lg border border-hairstrong bg-white px-3 py-2 text-sm" />
              </label>
              <label className="block">
                <span className="field-label">Onderwerp</span>
                <input value={subject} onChange={(e) => setSubject(e.target.value)} className="w-full rounded-lg border border-hairstrong bg-white px-3 py-2 text-sm" />
              </label>
              <MailToolsBar
                onInsert={(tpl) => {
                  if (tpl.subject) setSubject((cur) => cur || tpl.subject);
                  setComposeBody((cur) => (cur.trim() ? `${cur.trimEnd()}\n\n${tpl.body}` : tpl.body));
                }}
                company="ZekerFlex"
              />
              <textarea
                value={composeBody}
                onChange={(e) => setComposeBody(e.target.value)}
                placeholder="Typ je bericht. Een lege regel begint een nieuwe alinea."
                aria-label="Bericht"
                rows={12}
                className="w-full rounded-lg border border-hairstrong bg-white px-3 py-2 text-sm leading-relaxed"
              />
              <div className="space-y-2">
                <label className={`${knop} inline-flex cursor-pointer items-center gap-1.5`}>
                  📎 Bijlage toevoegen
                  <input type="file" multiple className="sr-only" onChange={(e) => { void voegBijlagenToe(e.target.files); e.target.value = ""; }} />
                </label>
                {bijlagen.length > 0 && (
                  <ul className="flex flex-wrap gap-2">
                    {bijlagen.map((b, i) => (
                      <li key={`${b.naam}-${i}`} className="flex items-center gap-2 rounded-lg border border-hairstrong bg-white px-3 py-1.5 text-xs">
                        <span className="font-semibold text-ink">{b.naam}</span>
                        <span className="text-neutralx-400">{formatSize(b.grootte)}</span>
                        <button type="button" onClick={() => setBijlagen((cur) => cur.filter((_, j) => j !== i))} aria-label={`${b.naam} weghalen`} className="font-bold text-neutralx-500 hover:text-crit">
                          ×
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              {sendMsg && <p role="alert" className="text-sm text-neutralx-700">{sendMsg}</p>}
              <div className="flex flex-wrap items-center gap-3">
                <button type="button" onClick={() => void sendCustom()} disabled={sending} className="btn-primary text-sm disabled:opacity-50">
                  {sending ? "Bezig…" : "Versturen"}
                </button>
                <button type="button" onClick={gooiConceptWeg} className="btn-ghost text-xs">Weggooien</button>
                <button type="button" onClick={() => void sendTest()} disabled={testing} className="btn-ghost text-xs">
                  {testing ? "Bezig…" : "Testmail naar jezelf"}
                </button>
              </div>
              <p className="text-xs text-neutralx-500">Het bericht gaat uit naam van ZekerFlex. Een antwoord komt op jouw eigen e-mailadres binnen.</p>
            </div>
          ) : open ? (
            <div className="flex min-h-0 flex-1 flex-col">
              <div className="flex flex-wrap items-center gap-2 border-b border-hair px-6 py-3">
                {open.fromAddress && (
                  <button type="button" onClick={() => beantwoord(open)} disabled={bodyLoading === sleutel(open.uid)} className="btn-primary text-xs disabled:opacity-50">↩ Beantwoorden</button>
                )}
                <button type="button" onClick={() => stuurDoor(open)} disabled={bodyLoading === sleutel(open.uid)} className={knop}>➜ Doorsturen</button>
                {eigenMap ? (
                  <button type="button" onClick={() => void doeActie([open.uid], "terugzetten")} disabled={actieBezig} className={knop}>Terug naar postvak</button>
                ) : (
                  <button type="button" onClick={() => void doeActie([open.uid], "afhandelen")} disabled={actieBezig} className={knop}>✓ Afhandelen</button>
                )}
                <button type="button" onClick={() => void doeActie([open.uid], open.flagged ? "geen-ster" : "ster")} disabled={actieBezig} className={knop}>
                  {open.flagged ? "★ Ster weghalen" : "☆ Ster"}
                </button>
                <button type="button" onClick={() => void doeActie([open.uid], "ongelezen")} disabled={actieBezig} className={knop}>Ongelezen</button>
              </div>
              <div className="flex-1 space-y-4 overflow-y-auto p-6">
                <h2 className="font-display text-xl font-bold">{open.subject || "(geen onderwerp)"}</h2>
                <div className="flex items-start gap-3">
                  <span aria-hidden className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-ink text-sm font-bold text-white">{letter(naamVan(open))}</span>
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="truncate font-semibold text-ink">
                      {naamVan(open)}
                      {open.fromName && open.fromAddress && <span className="ml-2 font-normal text-neutralx-500">&lt;{open.fromAddress}&gt;</span>}
                    </p>
                    <p className="text-xs text-neutralx-500">
                      {wanneer(open.date)}
                      {open.replyToAddress ? ` · antwoord gaat naar ${open.replyToAddress}` : ""}
                      {open.answered ? " · beantwoord" : ""}
                    </p>
                  </div>
                </div>
                {bodyLoading === sleutel(open.uid) || !openInhoud ? (
                  <p className="text-sm text-neutralx-500">Laden…</p>
                ) : (
                  <>
                    {openInhoud.html && (
                      <div className="flex gap-1 text-xs">
                        <button type="button" aria-pressed={!opmaak} onClick={() => setOpmaak(false)} className={`rounded-full px-3 py-1 font-semibold ${!opmaak ? "bg-ink text-white" : "text-neutralx-600 hover:bg-paper-soft"}`}>Tekst</button>
                        <button type="button" aria-pressed={opmaak} onClick={() => setOpmaak(true)} className={`rounded-full px-3 py-1 font-semibold ${opmaak ? "bg-ink text-white" : "text-neutralx-600 hover:bg-paper-soft"}`}>Met opmaak</button>
                      </div>
                    )}
                    {opmaak && openInhoud.html ? (
                      <>
                        <iframe title="Bericht met opmaak" sandbox="" srcDoc={kaderVoor(openInhoud.html)} className="h-[32rem] w-full rounded-lg border border-hair bg-white" />
                        <p className="text-[11px] text-neutralx-400">Plaatjes van buiten worden niet geladen en links werken hier niet. Dat is veiliger.</p>
                      </>
                    ) : (
                      <div className="whitespace-pre-wrap break-words text-sm leading-relaxed text-ink-soft">{openInhoud.text}</div>
                    )}
                    {openInhoud.attachments.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {openInhoud.attachments.map((a) => (
                          <a
                            key={a.index}
                            href={`/api/admin/mail/inbox/${open.uid}/attachment/${a.index}${mapVraag ? `?map=${mapVraag}` : ""}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1.5 rounded-lg border border-hairstrong bg-white px-3 py-1.5 text-xs font-semibold text-ink hover:border-ink"
                          >
                            📎 {a.filename} <span className="font-normal text-neutralx-400">({formatSize(a.size)})</span>
                          </a>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
              {open.fromAddress && (
                <div className="space-y-2 border-t border-hair bg-paper-soft p-4">
                  <textarea
                    value={snel}
                    onChange={(e) => setSnel(e.target.value)}
                    placeholder={`Snel antwoorden aan ${naamVan(open)}`}
                    aria-label="Snel antwoorden"
                    rows={snel ? 4 : 2}
                    className="w-full rounded-lg border border-hairstrong bg-white px-3 py-2 text-sm leading-relaxed"
                  />
                  {snel.trim().length > 0 && (
                    <div className="flex items-center gap-3">
                      <button type="button" onClick={() => void sendSnel(open)} disabled={sending || snel.trim().length < 2 || !openInhoud} className="btn-primary text-xs disabled:opacity-50">
                        {sending ? "Bezig…" : "Versturen"}
                      </button>
                      <span className="text-[11px] text-neutralx-500">Het oorspronkelijke bericht gaat eronder mee.</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : openSent ? (
            <div className="space-y-3 p-6">
              <div className="flex flex-wrap items-center gap-2">
                <span className="pill-neutral">{KIND_LABEL[openSent.kind] ?? openSent.kind}</span>
                <span className={`text-xs ${STATUS_KLASSE[mailStatusLabel(openSent).toon]}`}>{mailStatusLabel(openSent).label}</span>
                {openSent.bounce && <span className="text-xs text-neutralx-500">code {openSent.bounce.code}</span>}
              </div>
              <h2 className="font-display text-xl font-bold">{openSent.subject}</h2>
              <p className="text-xs text-neutralx-500">
                van {openSent.from} · aan {openSent.to.join(", ")} · {wanneer(openSent.at)}
              </p>
              {openSent.error && !openSent.delivered && (
                <div className="flex flex-wrap items-center gap-2 rounded bg-crit/10 px-2 py-1 text-xs text-crit">
                  <span className="min-w-0 flex-1">Fout van de mailserver: {openSent.error}</span>
                  <button type="button" disabled={resending} onClick={() => void resend({ id: openSent.id })} className="rounded bg-crit px-2 py-0.5 font-semibold text-white disabled:opacity-50">
                    {resending ? "Bezig…" : "Opnieuw versturen"}
                  </button>
                </div>
              )}
              {openSent.suppressed && <p className="rounded bg-warn/10 px-2 py-1 text-xs text-warn">Niet verzonden: ontvanger is {openSent.suppressed}.</p>}
              <div className="whitespace-pre-wrap break-words text-sm leading-relaxed text-ink-soft">{openSent.text}</div>
              {leesBijlagenUitLog(openSent.attachments).length > 0 && (
                <div className="rounded-lg border border-hair bg-paper px-3 py-2">
                  <p className="text-xs font-semibold text-ink">Meegestuurde bijlagen ({leesBijlagenUitLog(openSent.attachments).length})</p>
                  <ul className="mt-1 space-y-0.5 text-sm text-ink-soft">
                    {leesBijlagenUitLog(openSent.attachments).map((b, i) => (
                      <li key={`${b.naam}-${i}`} className="break-words">
                        {b.bewaard ? (
                          <a href={`/api/admin/mail/sent/${encodeURIComponent(openSent.id)}/attachment/${i}`} className="font-semibold text-brand-700 underline">
                            {b.naam}
                          </a>
                        ) : (
                          b.naam
                        )}{" "}
                        <span className="text-xs text-neutralx-500">({grootteTekst(b.bytes)})</span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-1 text-[11px] text-neutralx-400">Klik op een naam om het bestand te openen. Bij mail die het systeem zelf verstuurde staan alleen de naam en de grootte.</p>
                </div>
              )}
              <button type="button" onClick={() => opstellen({ to: openSent.to[0] ?? "", subject: openSent.subject, text: openSent.text })} className={knop}>
                Opnieuw gebruiken als nieuw bericht
              </button>
            </div>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center text-sm text-neutralx-400">
              <span aria-hidden className="text-4xl">✉</span>
              <p>Kies links een bericht om het te lezen.</p>
              {map === "inbox" && aantallen.ongelezen > 0 && <p className="text-neutralx-600">Je hebt {money(aantallen.ongelezen)} ongelezen {aantallen.ongelezen === 1 ? "bericht" : "berichten"}.</p>}
            </div>
          )}
        </div>
      </div>

      {/* de instellingen van de verkoopmailbox en de automatische ronde (meegegeven door app/admin/mail/page.tsx) */}
      {children && (
        <details className="card p-4">
          <summary className="cursor-pointer text-sm font-semibold text-ink">Instellingen en automatische mail</summary>
          <div className="mt-4 space-y-4">{children}</div>
        </details>
      )}
    </div>
  );
}
