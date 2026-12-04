// ---------------------------------------------------------------------------
// Privacymasker: e-mailadressen, IBAN's, telefoonnummers en BSN's gaan nooit leesbaar naar een AI van buiten (de gratis
// rij of Gemini, lib/ai/client.ts). Vóór het versturen vervangt het masker ze door een plaatshouder ([[EMAIL-1]],
// [[IBAN-1]], [[TEL-1]], [[BSN-1]]); in het antwoord zet het de echte waarde terug. Dezelfde waarde krijgt binnen één
// vraag steeds dezelfde plaatshouder, zodat het model ze uit elkaar kan houden. Puur bestand: geen opslag, geen log.
//
// Een plaatshouder heeft geen spaties: zo valt hij in een stroom (chatStream knipt op spaties) nooit in twee stukken.
// Geen lookbehind in de patronen (Safari vóór 16.4, tests/regex-safari.test.ts), ook al draait dit op de server.
// ---------------------------------------------------------------------------

export type MaskerSoort = "EMAIL" | "IBAN" | "TEL" | "BSN";

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g;
/** Adressen van ZekerFlex zelf zijn geen persoonsgegevens en helpen het model (support-, privacy- en info-adres). */
const EIGEN_DOMEIN = /@(?:[a-z0-9-]+\.)*zekerflex\.(?:com|nl)$/i;

/** Landcode, controlegetal en dan groepjes van vier (met of zonder spatie), met een korter laatste groepje. */
const IBAN = /\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){2,7}(?: ?[A-Z0-9]{1,3})?\b/gi;

/** Begint met +, 00 of 0; daarna cijfers met spaties, streepjes of "(0)". Of het echt een nummer is, beslist telGeldig. */
const TEL = /(?:\+|\b0)\d[\d ()-]{6,18}\d\b/g;
/** Een datum ("04-12-2026 10:00") lijkt op een nummer met streepjes: nooit maskeren. */
const DATUM = /\b\d{1,2}-\d{1,2}-\d{2,4}\b/;

/** Negen cijfers, of 1234.56.789 / 1234 56 789; telt alleen als de elfproef klopt. */
const BSN = /\b(?:\d{9}|\d{4}[. ]\d{2}[. ]\d{3})\b/g;

const PLAATS = /\[\[?\s*(EMAIL|IBAN|TEL|BSN)[-_ ]?(\d+)\s*\]?\]/gi;

/** Mod-97-controle van een IBAN (ISO 13616); spaties tellen niet. */
export function ibanGeldig(ruw: string): boolean {
  const iban = ruw.replace(/\s+/g, "").toUpperCase();
  if (iban.length < 15 || iban.length > 34 || !/^[A-Z]{2}\d{2}[A-Z0-9]+$/.test(iban)) return false;
  const omgedraaid = iban.slice(4) + iban.slice(0, 4);
  let rest = 0;
  for (const teken of omgedraaid) {
    const waarde = teken >= "A" ? String(teken.charCodeAt(0) - 55) : teken;
    for (const cijfer of waarde) rest = (rest * 10 + Number(cijfer)) % 97;
  }
  return rest === 1;
}

/** De elfproef van een BSN: 9×c1 + 8×c2 + … + 2×c8 − c9 is deelbaar door 11 (en niet allemaal nullen). */
export function bsnGeldig(ruw: string): boolean {
  const c = ruw.replace(/\D/g, "");
  if (c.length !== 9 || /^0+$/.test(c)) return false;
  let som = 0;
  for (let i = 0; i < 8; i++) som += Number(c[i] ?? 0) * (9 - i);
  som -= Number(c[8] ?? 0);
  return som % 11 === 0;
}

/** Een Nederlands nummer heeft 10 cijfers (06…, 020…); met +31 of 0031 ervoor 11. Buitenlands met + of 00: 10–15. */
export function telGeldig(ruw: string): boolean {
  if (DATUM.test(ruw)) return false;
  const zonderNul = ruw.replace(/\(0\)/g, "");
  let cijfers = zonderNul.replace(/\D/g, "");
  const internationaal = ruw.startsWith("+") || ruw.startsWith("00");
  if (!internationaal) return cijfers.length === 10 && /^0[1-9]/.test(cijfers);
  if (ruw.startsWith("00")) cijfers = cijfers.slice(2);
  if (cijfers.startsWith("31")) return cijfers.length === 11;
  return cijfers.length >= 10 && cijfers.length <= 15;
}

/**
 * Het langste geldige telefoonnummer vooraan een kandidaat: "06 12345678 1 keer" → "06 12345678". De kandidaat pakt
 * gretig alles wat op een nummer lijkt; korter maken gebeurt op de grenzen tussen groepjes.
 */
function telVooraan(kandidaat: string): string | null {
  let rest = kandidaat;
  for (;;) {
    if (telGeldig(rest)) return rest;
    const knip = Math.max(rest.lastIndexOf(" "), rest.lastIndexOf("-"));
    if (knip <= 0) return null;
    rest = rest.slice(0, knip).replace(/[\s(-]+$/, "");
    if (!/\d$/.test(rest)) return null;
  }
}

export class Masker {
  private readonly plaatsVan = new Map<string, string>();
  private readonly waardeVan = new Map<string, string>();
  private readonly teller: Record<MaskerSoort, number> = { EMAIL: 0, IBAN: 0, TEL: 0, BSN: 0 };

  /** Hoeveel verschillende waarden er verborgen zijn (alleen het aantal; voor het logboek). */
  get aantal(): number {
    return this.waardeVan.size;
  }

  private plaatshouder(soort: MaskerSoort, waarde: string): string {
    const bestaand = this.plaatsVan.get(waarde);
    if (bestaand) return bestaand;
    this.teller[soort] += 1;
    const p = `[[${soort}-${this.teller[soort]}]]`;
    this.plaatsVan.set(waarde, p);
    this.waardeVan.set(p, waarde);
    return p;
  }

  /** De tekst met plaatshouders in plaats van e-mailadressen, IBAN's, telefoonnummers en BSN's. */
  verberg(tekst: string): string {
    if (!tekst) return tekst;
    let uit = tekst.replace(EMAIL, (m) => (EIGEN_DOMEIN.test(m) ? m : this.plaatshouder("EMAIL", m)));
    uit = uit.replace(IBAN, (m) => (ibanGeldig(m) ? this.plaatshouder("IBAN", m) : m));
    uit = uit.replace(TEL, (m) => {
      const nummer = telVooraan(m);
      return nummer ? this.plaatshouder("TEL", nummer) + m.slice(nummer.length) : m;
    });
    uit = uit.replace(BSN, (m) => (bsnGeldig(m) ? this.plaatshouder("BSN", m) : m));
    return uit;
  }

  /** Zet de echte waarden terug. Een plaatshouder die het model zelf verzon (of verbouwde tot iets onbekends) blijft staan. */
  toon(tekst: string): string {
    if (!tekst || this.waardeVan.size === 0) return tekst;
    return tekst.replace(PLAATS, (m, soort: string, n: string) => this.waardeVan.get(`[[${soort.toUpperCase()}-${n}]]`) ?? m);
  }
}
