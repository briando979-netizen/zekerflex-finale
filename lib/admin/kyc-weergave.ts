// ---------------------------------------------------------------------------
// Een identiteitscontrole leesbaar voor de beheerder (Admin → Gebruikers → <naam>): de foto's
// (voorkant, achterkant, selfie), de controles, het oordeel van de automatische beoordeling en
// de uitslag van MRZ en chip. Puur bestand. Leest alleen wat lib/onboarding/verify.ts bewust in
// rawPayload zet: daar staat nooit een documentnummer, BSN, geboortedatum of pasfoto van de chip
// in (AGENTS.md, ID-documenten). De foto's zelf komen via een eigen, gelogde route
// (app/api/admin/gebruikers/[id]/identiteit/[checkId]/beeld).
// ---------------------------------------------------------------------------

import { fotoBronTekst, fotoMaatTekst } from "@/lib/kyc/foto-bron";

/** selfie2: de tweede selfie met een gedraaid hoofd (bewegingscontrole van b3, lib/kyc/gezicht/beweging.ts) */
export type FotoSoort = "front" | "back" | "selfie" | "selfie2";
export const FOTO_SOORTEN: { id: FotoSoort; label: string }[] = [
  { id: "front", label: "Voorkant" },
  { id: "back", label: "Achterkant" },
  { id: "selfie", label: "Selfie" },
  { id: "selfie2", label: "Selfie, hoofd gedraaid" },
];

// Stripe-pogingen met een rapport (en dus foto's); "started"/"processing"/"canceled" hebben er geen
export const STRIPE_MET_RAPPORT = new Set(["verified", "name_mismatch", "requires_input"]);

/**
 * Een Stripe Identity-sessie zonder uitslag (gestart, bezig of afgebroken): daar valt niets aan goed te keuren. Gemeten
 * 11 nov: twee keer op "Goedkeuren" bij zo'n sessie gaf een controle "goedgekeurd" die nooit was afgerond, en die telde
 * daarna als identiteitsbewijs (docStatus). De persoon keur je dan handmatig goed (bovenaan het blok).
 */
export function stripeZonderUitslag(provider: string, decisionStatus: string | null): boolean {
  return provider === "STRIPE_IDENTITY" && !STRIPE_MET_RAPPORT.has(decisionStatus ?? "");
}

export const PROVIDER_LABEL: Record<string, string> = {
  AI_LOCAL: "Eigen controle (foto's)",
  STRIPE_IDENTITY: "Stripe Identity",
  DIGITAL_WALLET: "Digitale ID-wallet",
  DIDIT: "Didit (extern)",
  ADMIN_MANUAL: "Handmatig door beheerder",
};

export interface ControleRegel {
  label: string;
  ok: boolean;
  detail: string;
  /** alleen voor de beoordelaar (bijv. "al gebruikt bij een ander account") */
  intern: boolean;
}

export interface IdControleWeergave {
  /** welke foto's er bij ons staan (alleen bij de eigen controle) */
  fotos: FotoSoort[];
  regels: ControleRegel[];
  ai: { oordeel: string; zekerheid: number | null; redenen: string[] } | null;
  beeld: { aan: boolean; samenvatting: string[] };
  mrz: string[];
  chip: string[];
  overig: string[];
  /** Stripe Identity: de sessie (de foto's staan bij Stripe) */
  stripe: { sessieId: string; naamOpDocument: string | null; naamKlopt: boolean | null; reden: string | null } | null;
  /** de eigen gezichtscontrole (lib/kyc/gezicht, b3): pasfoto op het document tegen de selfie */
  gezicht: { oordeel: string; procent: number | null; technisch: boolean; automatisch: boolean; beweging: string | null; reeks: string | null } | null;
  /** waarom de controle niet zelf goedkeurde (lib/onboarding/auto-redenen.ts); leeg = zelf goedgekeurd; null = oudere controle of afgewezen */
  nietAutomatisch: string[] | null;
  /** de gegevens van het document: de naam (uit de code of zoals getypt) en het eind van het nummer; nooit BSN of nationaliteit */
  document: { naam: string | null; uitDeCode: boolean; nummerEind: string | null } | null;
  /** live camera of bestandskeuze per foto (lib/kyc/foto-bron.ts); null = oudere controle */
  fotoBron: string | null;
  /**
   * 16 dec 2026: waarom een controle zelf goedkeurde terwijl een strengere regel dat niet deed (een gezicht in de twijfelband,
   * een kleine leesfout in de naam van de code), en of hij later opnieuw automatisch beoordeeld is. Leeg bij een gewone goedkeuring.
   */
  automatischVia: string[];
  /** wat de tekst-AI wel en niet doet, zodat "zekerheid 70%" niet als reden wordt gelezen; null zonder oordeel van de AI */
  aiToelichting: string | null;
  /**
   * 17 dec 2026: wat er bij de gezichtsvergelijking nog meer speelde (verbeterde vergelijking, tweede selfie, een storing of een
   * foto zonder bruikbaar gezicht, hoe vaak de werker zelf een nieuwe selfie maakte), zodat "het gezicht lijkt niet" alleen
   * verschijnt als de vergelijking echt draaide. Leeg bij een gewone controle.
   */
  gezichtToelichting: string[];
}

/** Wat de tekst-AI doet bij de ID-controle (lib/onboarding/auto-redenen.ts): hij ziet alleen wat iemand typte. */
export const AI_TOELICHTING =
  "De tekst-AI ziet alleen wat de werker typte, niet de foto's, en beslist niet mee: alleen een uitdrukkelijk \"afgekeurd\" houdt een goedkeuring tegen. De KVK telt niet mee voor de identiteit; die wordt apart gecontroleerd.";

/**
 * rawPayload.gezicht.reeks (lib/kyc/gezicht/reeks.ts): wat de server live zag tijdens de tweede selfie. Voorlopig
 * alleen ter informatie: tussenstanden wijzen op een echte draai, een sprong zonder tussenstand op twee losse foto's
 * (of iemand die heel snel draaide, of een aftelknop zonder live meten).
 */
export function reeksTekst(v: unknown): string | null {
  const r = obj(v);
  if (!r || typeof r.beelden !== "number") return null;
  const beelden = `${r.beelden} ${r.beelden === 1 ? "beeld" : "beelden"}`;
  if (typeof r.draai !== "number" || typeof r.ms !== "number" || typeof r.tussenstanden !== "number") return `geen draai live gezien (${beelden})`;
  const sec = String(Math.round(r.ms / 100) / 10).replace(".", ",");
  if (r.tussenstanden === 0) return `draai in één sprong, zonder tussenstand (${sec} s, ${beelden}): mogelijk twee losse foto's, of heel snel gedraaid`;
  return `${r.tussenstanden} ${r.tussenstanden === 1 ? "tussenstand" : "tussenstanden"} in ${sec} s (${beelden}): het hoofd draaide geleidelijk`;
}

const GEZICHT_OORDEEL: Record<string, string> = {
  zelfde: "zelfde persoon",
  twijfel: "twijfel",
  anders: "lijkt een ander persoon",
  onbruikbaar: "niet te meten (foto onbruikbaar)",
};

// rawPayload.gezicht.beweging.oordeel: draaide het hoofd echt op de tweede selfie (tegen een foto of scherm als selfie)
const BEWEGING_OORDEEL: Record<string, string> = {
  ok: "hoofd echt gedraaid",
  "niet-gedraaid": "hoofd niet gedraaid (mogelijk een foto of scherm)",
  onnatuurlijk: "onnatuurlijke draai",
  "niet-recht": "eerste selfie niet recht van voren",
  "andere-persoon": "tweede selfie lijkt een ander persoon",
  "geen-gezicht": "geen gezicht op de tweede selfie",
  "te-onzeker": "te onzeker om te beoordelen",
  "niet-aangeleverd": "geen tweede selfie meegestuurd",
  "niet-beoordeeld": "niet beoordeeld",
};

const obj = (v: unknown): Record<string, unknown> | null => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null);
const tekst = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v.trim().slice(0, 300) : null);
const jaNee = (v: unknown, ja: string, nee: string): string | null => (v === true ? ja : v === false ? nee : null);

const OORDEEL: Record<string, string> = { approved: "goedgekeurd", needs_review: "laat een mens kijken", rejected: "afgekeurd" };
const WERKRECHT: Record<string, string> = { vrij: "mag vrij werken (EU/EER/CH)", vergunning: "heeft een werkvergunning nodig", onbekend: "onbekend" };
const LEEFTIJD: Record<string, string> = { volwassen: "18 jaar of ouder", minderjarig: "16 of 17 jaar", "te-jong": "jonger dan 16", onbekend: "onbekend" };

export function idControleWeergave(provider: string, rawPayload: unknown, sessionId: string | null = null, faceMatchScore: number | null = null): IdControleWeergave {
  const p = obj(rawPayload) ?? {};
  const ids = obj(p.uploadIds) ?? {};
  const fotos = (["front", "back", "selfie", "selfie2"] as const).filter((k) => typeof ids[k] === "string" && (ids[k] as string).length > 0);

  const regels: ControleRegel[] = Array.isArray(p.checks)
    ? (p.checks as unknown[]).flatMap((c) => {
        const r = obj(c);
        const label = tekst(r?.label);
        return r && label ? [{ label, ok: r.ok === true, detail: tekst(r.detail) ?? "", intern: r.intern === true }] : [];
      })
    : [];

  const aiObj = obj(p.ai);
  const ai = aiObj
    ? {
        oordeel: OORDEEL[String(aiObj.verdict)] ?? String(aiObj.verdict ?? "onbekend"),
        zekerheid: typeof aiObj.confidence === "number" ? Math.round(aiObj.confidence * 100) / 100 : null,
        redenen: Array.isArray(aiObj.reasons) ? (aiObj.reasons as unknown[]).map(tekst).filter((x): x is string => Boolean(x)).slice(0, 6) : [],
      }
    : null;

  const v = obj(p.vision);
  const samenvatting: string[] = [];
  // lib/kyc/vision.ts VisionReview: { available, document: { plausible, confidence, concerns }, face: { samePerson, faceMatchConfidence, looksLive, livenessConfidence, concerns }, model, error }
  if (v) {
    const doc = obj(v.document);
    const face = obj(v.face);
    const procent = (x: unknown) => (typeof x === "number" ? ` (${Math.round(x * 100)}%)` : "");
    const zorgen = (x: unknown) => (Array.isArray(x) ? (x as unknown[]).map(tekst).filter((y): y is string => Boolean(y)).slice(0, 4) : []);
    // staat het model niet ingesteld (LLM_VISION_MODEL, bij ons bewust uit: te traag op de cpu), dan is er ook geen fout; met een
    // fout was het wel ingesteld maar gaf het geen antwoord. Beide beslissen niet mee: de eigen gezichtscontrole op de server doet het werk.
    if (v.available === false) {
      samenvatting.push(
        tekst(v.error) || tekst(v.model)
          ? "Beeldcontrole was niet bereikbaar (telt alleen mee als het gezicht niet zeker genoeg is; de eigen gezichtscontrole beslist)"
          : "Beeldcontrole staat uit (bewust: de eigen gezichtscontrole op de server beslist, die loopt niet via de AI-server)",
      );
    }
    if (doc) {
      const echt = jaNee(doc.plausible, "Document ziet er echt uit", "Document lijkt niet echt");
      if (echt) samenvatting.push(`${echt}${procent(doc.confidence)}`);
      for (const z of zorgen(doc.concerns)) samenvatting.push(`Let op: ${z}`);
    }
    if (face) {
      const zelfde = jaNee(face.samePerson, "Selfie is dezelfde persoon als op het document", "Selfie lijkt een ander persoon");
      if (zelfde) samenvatting.push(`${zelfde}${procent(face.faceMatchConfidence)}`);
      const levend = jaNee(face.looksLive, "Selfie lijkt een echte persoon (geen foto van een foto)", "Selfie lijkt een foto van een foto of scherm");
      if (levend) samenvatting.push(`${levend}${procent(face.livenessConfidence)}`);
      for (const z of zorgen(face.concerns)) samenvatting.push(`Let op: ${z}`);
    }
    const model = tekst(v.model);
    if (model) samenvatting.push(`Model: ${model}`);
    const fout = tekst(v.error);
    if (fout) samenvatting.push(`Beeldcontrole: ${fout}`);
  }

  const m = obj(p.mrz);
  const mrz = m
    ? [
        jaNee(m.geldig, "MRZ gelezen en geldig", "MRZ niet geldig"),
        jaNee(m.volledig, "volledig gelezen", "niet volledig gelezen"),
        jaNee(m.nummerKlopt, "documentnummer klopt met wat is ingevuld", "documentnummer klopt niet met wat is ingevuld"),
        m.naamViaChip === true
          ? "naam klopt volgens de echte chip (de code op de foto had een leesfout)"
          : m.naamLeesmarge === true
            ? "naam klopt, op een kleine leesfout na"
            : jaNee(m.naamKlopt, "naam klopt", "naam klopt niet"),
        jaNee(m.verlopen, "document is verlopen", "document is niet verlopen"),
        tekst(m.vervaldatum) ? `geldig tot ${tekst(m.vervaldatum)}` : null,
      ].filter((x): x is string => Boolean(x))
    : [];

  const c = obj(p.chip);
  const chip = c
    ? [
        jaNee(c.echt, "chip is echt (handtekening en keten kloppen)", "chip niet bevestigd als echt"),
        tekst(c.land) ? `land: ${tekst(c.land)}` : null,
        jaNee(c.nummerKlopt, "documentnummer op de chip klopt", "documentnummer op de chip klopt niet"),
        jaNee(c.naamKlopt, "naam op de chip klopt", "naam op de chip klopt niet"),
        c.andersDanFoto === true ? "chip hoort bij een ander document dan op de foto" : null,
        c.elders === true ? "deze chip is ook bij een ander account gebruikt" : null,
      ].filter((x): x is string => Boolean(x))
    : [];

  const overig = [
    tekst(p.werkrecht) ? `Werkrecht: ${WERKRECHT[String(p.werkrecht)] ?? String(p.werkrecht)}` : null,
    tekst(p.leeftijd) ? `Leeftijd: ${LEEFTIJD[String(p.leeftijd)] ?? String(p.leeftijd)}` : null,
    p.dubbelDocument === true ? "Dit document is al bij een ander account gebruikt" : null,
    p.viaTweedeToestel === true ? "Ingestuurd via een tweede toestel (verder op je telefoon)" : null,
    tekst(p.reason) ? `Reden: ${tekst(p.reason)}` : null,
  ].filter((x): x is string => Boolean(x));

  const stripeSessie = sessionId ?? tekst(p.sessionId);
  const stripe =
    provider === "STRIPE_IDENTITY" && stripeSessie
      ? {
          sessieId: stripeSessie,
          naamOpDocument: tekst(p.nameOnDocument),
          naamKlopt: typeof p.nameOk === "boolean" ? p.nameOk : null,
          reden: tekst(p.reason),
        }
      : null;

  // rawPayload.gezicht = { oordeel, score (cosinus 0-1), technisch, automatisch, ms, beweging: { oordeel, verschil } }; anders de kolom faceMatchScore
  const g = obj(p.gezicht);
  const bw = obj(g?.beweging);
  const bwVerschil = typeof bw?.verschil === "number" ? ` (draai ${Math.round(bw.verschil * 100)}%)` : "";
  const score = typeof g?.score === "number" ? g.score : typeof faceMatchScore === "number" ? faceMatchScore : null;
  const gezicht =
    g || score != null
      ? {
          oordeel: g ? (GEZICHT_OORDEEL[String(g.oordeel)] ?? String(g.oordeel ?? "onbekend")) : "score bekend",
          procent: score != null ? Math.round(score * 100) : null,
          technisch: g?.technisch === true,
          automatisch: g?.automatisch === true,
          beweging: bw ? `${BEWEGING_OORDEEL[String(bw.oordeel)] ?? String(bw.oordeel ?? "onbekend")}${bw.oordeel === "ok" || bw.oordeel === "niet-gedraaid" || bw.oordeel === "onnatuurlijk" ? bwVerschil : ""}` : null,
          reeks: reeksTekst(g?.reeks),
        }
      : null;

  const nietAutomatisch = Array.isArray(p.nietAutomatisch) ? (p.nietAutomatisch as unknown[]).map(tekst).filter((x): x is string => Boolean(x)).slice(0, 12) : null;
  const d = obj(p.document);
  const document = d ? { naam: tekst(d.naam), uitDeCode: d.uitDeCode === true, nummerEind: tekst(d.nummerEind) } : null;

  const automatischVia: string[] = [];
  if (g?.inTwijfelband === true && typeof score === "number") {
    automatischVia.push(
      `Het gezicht lijkt ${Math.round(score * 100)}% op de pasfoto: in de twijfelband (36,3% tot 42%). ZekerFlex keurde zelf goed omdat al het andere klopte: live camera, hoofd echt gedraaid, code op het document, documentnummer, naam, leeftijd, niet bij een ander account. Schakelaar: Beheer → Functies → id-gezicht-twijfelband.`,
    );
  }
  if (m?.naamLeesmarge === true) {
    automatischVia.push(
      "De naam in de code onderop het document (MRZ) week een leesfout af van de accountnaam (de naam heeft in de code geen controlecijfer). Dat telde als gelezen: de naam die de werker aanleverde klopte en de controlecijfers van de code kloppen.",
    );
  }
  if (m?.naamViaChip === true) {
    automatischVia.push(
      "De OCR las de naam in de code onderop het document (MRZ) verkeerd, maar de chip van hetzelfde document (door de overheid ondertekend, met hetzelfde documentnummer) geeft de naam van het account. De naam op de chip is exact en ging voor.",
    );
  }
  const herbeoordeeld = obj(p.herbeoordeeld);
  if (herbeoordeeld && tekst(herbeoordeeld.op)) {
    automatischVia.push(`Opnieuw automatisch beoordeeld op ${String(tekst(herbeoordeeld.op)).slice(0, 10)}, met de regels van dat moment.`);
  }

  const gezichtToelichting = gezichtToelichtingVan(g, p.gezichtLater);

  return {
    fotos,
    regels,
    ai,
    beeld: { aan: v?.available === true, samenvatting },
    mrz,
    chip,
    overig,
    stripe,
    gezicht,
    nietAutomatisch,
    document,
    fotoBron: [fotoBronTekst(p.bron), fotoMaatTekst(p.maat)].filter(Boolean).join(" · ") || null,
    automatischVia,
    aiToelichting: ai ? AI_TOELICHTING : null,
    gezichtToelichting,
  };
}

/** rawPayload.gezicht en rawPayload.gezichtLater (lib/onboarding/verify.ts, lib/onboarding/gezicht-later.ts) in zinnen voor de beoordelaar. */
export function gezichtToelichtingVan(g: Record<string, unknown> | null, gezichtLater: unknown = null): string[] {
  if (!g) return [];
  const later = obj(gezichtLater);
  const uit: string[] = [];
  const pct = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? Math.round(v * 100) : null);
  const probleem = g.probleem === "pasfoto" ? "de pasfoto op het document" : g.probleem === "selfie" ? "de selfie" : null;
  if (g.technisch === true) {
    uit.push(
      "De gezichtscontrole kon niet draaien (een storing, bijvoorbeeld tijdens een uitrol). Dat zegt niets over de persoon: het gezicht is niet beoordeeld. ZekerFlex meet het straks vanzelf opnieuw op dezelfde foto's (elke 15 minuten, hooguit 3 keer, binnen 2 dagen); daarna staat hier de echte uitslag.",
    );
    if (later && typeof later.pogingen === "number") uit.push(`Opnieuw gemeten: ${later.pogingen} van de 3 pogingen gebruikt.`);
  } else if (g.oordeel === "onbruikbaar" && probleem) {
    uit.push(`Op ${probleem} was geen bruikbaar gezicht te vinden (te klein, te donker, te onscherp of meer dan één gezicht). Dat is geen oordeel over de persoon: kijk zelf naar de foto's.`);
  }
  const basis = pct(g.scoreBasis);
  if (g.verbeterd === true && basis !== null) {
    uit.push(`Vergelijking met de verbeterde methode (vier bewerkingen van elk gezicht, gemiddeld). Met de oude methode was de score ${basis}%.`);
  }
  const tweede = pct(g.scoreTweedeSelfie);
  if (tweede !== null) uit.push(`De tweede selfie (hoofd gedraaid) lijkt ${tweede}% op de pasfoto. Dat telt niet mee in de score, het staat hier alleen ter informatie.`);
  if (typeof g.selfieOpnieuw === "number" && g.selfieOpnieuw > 0) {
    uit.push(`De werker maakte ${g.selfieOpnieuw === 1 ? "één keer" : `${g.selfieOpnieuw} keer`} op verzoek zelf een nieuwe selfie, omdat het gezicht niet genoeg leek op de pasfoto terwijl al het andere klopte.`);
  }
  if (later?.opgelost === true) uit.push("De gezichtscontrole draaide de eerste keer niet en is daarna vanzelf opnieuw gemeten.");
  return uit;
}

/** De foto-upload van een controle, of null (geen eigen controle, of al opgeruimd na 30 dagen). */
export function fotoUploadId(rawPayload: unknown, soort: FotoSoort): string | null {
  const ids = obj(obj(rawPayload)?.uploadIds);
  const id = ids?.[soort];
  return typeof id === "string" && id ? id : null;
}

/** De sessie in het Stripe-dashboard (daar staan de foto's van een Stripe-controle). */
export const stripeSessieUrl = (sessieId: string): string => `https://dashboard.stripe.com/identity/verification-sessions/${encodeURIComponent(sessieId)}`;
