// ---------------------------------------------------------------------------
// "Opnieuw automatisch beoordelen" (16 dec 2026, eigenaar: "ik moet tegenwoordig heel vaak zelf handmatig verifiëren"):
// een ID-controle die bij de eigen controle op "wacht op een mens" kwam, nog eens door de automaat halen met de regels van nu
// (lib/onboarding/auto-redenen.ts), zonder de foto's opnieuw te lezen. Puur bestand; de database-kant staat in
// lib/onboarding/id-opnieuw-server.ts.
//
// Wat hier gebruikt wordt is alleen wat de controle zelf bewaarde (rawPayload van lib/onboarding/verify.ts): de controles
// (naam, nummerformaat, geldigheid, geboortedatum), de uitslag van de code (MRZ), het gezicht (score, hoofddraai, live beelden),
// de herkomst (tweede toestel, dubbel gebruik) en het oordeel van de tekst-AI. Ontbreekt iets wat de automaat nodig heeft
// (een oudere controle zonder gezicht of live beelden), dan blijft het bij een mens: nooit raden. De automaat keurt hier alleen
// GOED, hij wijst nooit af en maakt niets slechter dan het was.
// ---------------------------------------------------------------------------

import { idHardeAfwijzing, redenenNietAutomatisch, gezichtInTwijfelband, type AutoFeiten } from "@/lib/onboarding/auto-redenen";

export interface OpnieuwContext {
  documentType: string | null;
  /** de naam van het account nu */
  accountNaam: string;
  /** wanneer het document verloopt (de controle bewaart die); null = onbekend */
  verlooptOp: Date | null;
  /** de vlag id-gezicht-automatisch nu */
  gezichtAutomatischAan: boolean;
  /** de vlag id-gezicht-twijfelband nu */
  gezichtTwijfelbandAan: boolean;
  nu: Date;
}

export type OpnieuwUitslag =
  /** alles klopt met de regels van nu: de automaat keurt goed */
  | { besluit: "goedkeuren"; versoepeling: { gezichtTwijfelband: boolean; naamLeesmarge: boolean; chipZelfdeDocument: boolean } }
  /** blijft bij een mens, met de redenen die nu nog gelden */
  | { besluit: "blijft"; redenen: string[] }
  /** niet te beoordelen (oudere controle, andere soort, al beslist) */
  | { besluit: "overslaan"; reden: string };

const obj = (v: unknown): Record<string, unknown> | null => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null);
const tekst = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v.trim() : null);

/** De uitslag van één bewaarde controle: de regel met dit label, of undefined. */
function controleVan(checks: unknown, label: string): { ok: boolean } | undefined {
  if (!Array.isArray(checks)) return undefined;
  for (const c of checks) {
    const r = obj(c);
    if (r && r.label === label) return { ok: r.ok === true };
  }
  return undefined;
}

/** Het label van de controle "Telefoon koos 'dit is niet mijn account'" (lib/onboarding/verify.ts), begin van het label. */
function telefoonGeweigerd(checks: unknown): boolean {
  if (!Array.isArray(checks)) return false;
  return checks.some((c) => {
    const r = obj(c);
    return r !== null && typeof r.label === "string" && r.label.startsWith("Geen 'dit is niet mijn account'") && r.ok === false;
  });
}

/** Is de bewaarde controle een eigen controle (foto's) die bij de beoordeling kwam? Anders valt er niets opnieuw te beoordelen. */
export function isWachtendeEigenControle(provider: string, decisionStatus: string | null, status: string): boolean {
  return provider === "AI_LOCAL" && decisionStatus === "in_review" && status === "PENDING";
}

/** Beoordeel een bewaarde controle opnieuw met de regels van nu. Zie de uitleg bovenaan. */
export function beoordeelOpnieuw(rawPayload: unknown, ctx: OpnieuwContext): OpnieuwUitslag {
  const raw = obj(rawPayload);
  const gezicht = obj(raw?.gezicht);
  const beweging = obj(gezicht?.beweging);
  const mrz = obj(raw?.mrz);
  if (!raw || !gezicht || !beweging || !Array.isArray(raw.checks)) return { besluit: "overslaan", reden: "te weinig bewaard (oudere controle)" };
  if (ctx.documentType === null) return { besluit: "overslaan", reden: "geen documentsoort bewaard" };

  const checks = raw.checks;
  const naamVoorkantOk = controleVan(checks, "Naam komt overeen")?.ok === true;
  const nummerFormaatOk = controleVan(checks, "Documentnummer")?.ok === true;
  const geldigBewaard = controleVan(checks, "Geldigheid document")?.ok === true;
  // het document kan sinds de controle verlopen zijn
  const geldigOk = geldigBewaard && (ctx.verlooptOp === null || ctx.verlooptOp.getTime() > ctx.nu.getTime());
  const geboorte = controleVan(checks, "Geboortedatum");

  const mrzGeldig = mrz?.geldig === true;
  // De naam in de code geldt zoals de controle zelf bepaalde (mrz.naamKlopt, met of zonder leesmarge). De naam uit de code wordt
  // bewust niet bewaard (geen persoonsgegevens in de uitslag), dus hier valt niets opnieuw te vergelijken: zo blijft een echt
  // andere naam altijd bij een mens, en een leesfout die de controle al toeliet blijft toegelaten.
  const chip = obj(raw.chip);
  // 25 dec 2026 (zoals lib/onboarding/verify.ts, chipZelfdeDocument): een echte chip waarvan het nummer, net als dat van de code op
  // de foto, het opgegeven nummer is, hoort bij hetzelfde document. Een andere naam in de code was dan een leesfout van de OCR: de
  // naam op de chip (exact, door de overheid ondertekend) gaat voor, en "de chip hoort bij een ander document" vervalt.
  const chipZelfdeDocument = chip?.echt === true && chip.nummerKlopt === true && mrzGeldig && mrz?.nummerKlopt === true;
  const naamViaChip = mrz?.naamKlopt !== true && chipZelfdeDocument && chip?.naamKlopt === true;
  const chipVerschilVervalt = chip?.andersDanFoto === true && chipZelfdeDocument;
  const mrzNaamOk = mrz?.naamKlopt === true || naamViaChip;
  const naamLeesmarge = mrz?.naamLeesmarge === true;

  const vision = obj(raw.vision);
  const visionDoc = obj(vision?.document);
  const visionFace = obj(vision?.face);
  const zorgen = (o: Record<string, unknown> | null): number => (Array.isArray(o?.concerns) ? (o.concerns as unknown[]).length : 0);
  const beeldBeschikbaar = vision?.available === true && visionDoc !== null && visionFace !== null;
  const beeldmodelOk = beeldBeschikbaar && visionDoc.plausible === true && visionFace.samePerson === true && visionFace.looksLive === true;
  const beeldcontrole: NonNullable<AutoFeiten["beeldcontrole"]> =
    vision?.available === true
      ? visionDoc?.plausible === false || visionFace?.samePerson === false || visionFace?.looksLive === false || zorgen(visionDoc) > 0 || zorgen(visionFace) > 0
        ? "bevinding"
        : "ok"
      : tekst(vision?.model)
        ? "onbereikbaar"
        : "uit";

  const ai = obj(raw.ai);
  const aiVerdict = ai?.verdict === "approved" || ai?.verdict === "rejected" ? ai.verdict : "needs_review";
  const aiZeker = aiVerdict === "approved" && typeof ai?.confidence === "number" && ai.confidence >= 0.65;

  const reeks = obj(gezicht.reeks);
  const werkrecht = raw.werkrecht === "vrij" || raw.werkrecht === "controle" ? raw.werkrecht : null;
  const leeftijd = raw.leeftijd === "volwassen" || raw.leeftijd === "minderjarig" || raw.leeftijd === "te-jong" ? raw.leeftijd : null;
  const score = typeof gezicht.score === "number" ? gezicht.score : null;

  const feiten: AutoFeiten = {
    // de KVK telt niet mee voor de identiteit (lib/onboarding/auto-redenen.ts)
    kvkOk: true,
    naamOk: naamVoorkantOk || mrzNaamOk,
    nummerFormaatOk,
    geldigOk,
    rijbewijs: ctx.documentType === "DRIVERS_LICENSE",
    mrzGeldig,
    mrzNummerOk: mrz?.nummerKlopt === true,
    mrzNaamOk,
    chipFotoVerschil: chip?.andersDanFoto === true && !chipVerschilVervalt,
    werkrecht,
    leeftijd,
    // een bewaarde controle "Geboortedatum" die niet klopte; was hij er niet, dan is er niets vergeleken (zoals bij de eerste beoordeling)
    geboortedatumAnders: geboorte?.ok === false,
    viaTweedeToestel: raw.viaTweedeToestel === true,
    telefoonGeweigerd: telefoonGeweigerd(checks),
    dubbelDocument: raw.dubbelDocument === true,
    zegelElders: chip?.elders === true,
    gezichtAutomatischAan: ctx.gezichtAutomatischAan,
    gezichtOordeel: typeof gezicht.oordeel === "string" ? gezicht.oordeel : "onbruikbaar",
    gezichtScore: score,
    bewegingOordeel: typeof beweging.oordeel === "string" ? beweging.oordeel : "niet-beoordeeld",
    beeldmodelOk,
    aiVerdict,
    aiZeker,
    liveBeelden: typeof reeks?.beelden === "number" ? reeks.beelden : 0,
    gezichtTwijfelbandAan: ctx.gezichtTwijfelbandAan,
    beeldcontrole,
  };

  // een afwijzing van de eigen controle (verlopen, een chip die niet klopt) is nooit iets voor de automaat om goed te keuren
  const chipVals = chip?.handtekeningOk === true && chip.ketenOk === false;
  if (idHardeAfwijzing({ geldigOk: feiten.geldigOk, chipVals, bedrijfStatus: "ONBEKEND", gezichtZekerAnders: false })) {
    return { besluit: "blijft", redenen: [chipVals ? "de chip is niet door de overheid van dit land ondertekend" : "het document is verlopen of de datum is ongeldig"] };
  }
  const redenen = redenenNietAutomatisch(feiten);
  if (redenen.length > 0) return { besluit: "blijft", redenen };
  return {
    besluit: "goedkeuren",
    versoepeling: {
      gezichtTwijfelband: feiten.gezichtOordeel !== "zelfde" && gezichtInTwijfelband(feiten),
      naamLeesmarge,
      chipZelfdeDocument: naamViaChip || chipVerschilVervalt,
    },
  };
}
