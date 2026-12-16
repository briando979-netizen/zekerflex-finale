// ---------------------------------------------------------------------------
// Afzender en ontvanger op de factuur-pdf (lib/pdf/documents.ts), puur. Een factuur moet de naam en het adres van
// beide partijen noemen, het btw-identificatienummer van de afzender, en bij verlegde btw ook dat van de ontvanger
// (art. 35a Wet OB); het KVK-nummer hoort er volgens het Handelsregisterbesluit bij. De e-factuur haalt dezelfde
// gegevens op (lib/efactuur/factuur.ts). Wat ontbreekt, laten we weg: nooit een lege regel of een gok.
// ---------------------------------------------------------------------------

export interface FactuurPartij {
  naam: string;
  straat?: string | undefined;
  postcode?: string | undefined;
  plaats?: string | undefined;
  /** ISO-landcode; NL wordt niet afgedrukt */
  land?: string | undefined;
  kvk?: string | undefined;
  btw?: string | undefined;
}

/** De regels onder de naam: straat, postcode en plaats, KVK, btw-id (alleen wat bekend is). */
export function partijRegels(p: FactuurPartij): string[] {
  const regels: string[] = [];
  if (p.straat?.trim()) regels.push(p.straat.trim());
  const plaats = [p.postcode?.trim(), p.plaats?.trim()].filter(Boolean).join(" ");
  const land = p.land?.trim().toUpperCase();
  if (plaats) regels.push(land && land !== "NL" ? `${plaats} (${land})` : plaats);
  else if (land && land !== "NL") regels.push(land);
  // een plaatshouder-KVK ("vat-PL…") is geen KVK-nummer: geen KVK-regel, wel het btw-nummer erin
  const kvk = kvkOpFactuur(p.kvk);
  if (kvk) regels.push(`KVK ${kvk}`);
  const btw = p.btw?.trim() || btwUitPlaatshouder(p.kvk);
  if (btw) regels.push(`Btw-id ${btw.replace(/\s+/g, "").toUpperCase()}`);
  return regels;
}

/** "Hoofdstraat" + "12a" → "Hoofdstraat 12a" (het Handelsregister geeft ze los). */
export const straatMetNummer = (straat: string | null | undefined, nummer: string | null | undefined): string | undefined => {
  const s = [straat?.trim(), nummer?.trim()].filter(Boolean).join(" ");
  return s || undefined;
};

/**
 * Het KVK-nummer voor op de factuur: alleen een echt nummer. Een werker die zich met een EU-btw-nummer aanmeldde heeft geen
 * KVK-nummer maar een plaatshouder ("vat-PL5260250995", of "pending-…" zolang er niets is): die hoort nooit op een factuur
 * of in de e-factuur (16 dec 2026: "KVK vat-PL…" stond letterlijk op de factuur van een Poolse zzp'er).
 */
export function kvkOpFactuur(kvk: string | null | undefined): string | undefined {
  const s = (kvk ?? "").trim();
  return s && !/^(vat|pending)-/i.test(s) ? s : undefined;
}

/** Het btw-nummer dat in een plaatshouder-KVK ("vat-PL5260250995") zit; anders undefined. */
export function btwUitPlaatshouder(kvk: string | null | undefined): string | undefined {
  const m = /^vat-([A-Za-z0-9]{4,14})$/.exec((kvk ?? "").trim());
  return m?.[1]?.toUpperCase();
}

/** De velden van een werker (profiel, Handelsregister, fiscale gegevens) die de afzender op zijn factuur bepalen. */
export interface WerkerFactuurBron {
  kvkNumber: string | null;
  vatNumber: string | null;
  country: string;
  homePostalCode: string | null;
  fullName: string;
  /** de bedrijfsnaam die de werker zelf invulde bij Zakelijke gegevens (fiscale gegevens) */
  bedrijfsnaam?: string | null | undefined;
  companyRegistration?: {
    street: string | null;
    houseNumber: string | null;
    postalCode: string | null;
    city: string | null;
    country: string | null;
    tradeName: string | null;
    legalName: string | null;
  } | null | undefined;
  /** met de KOR rekent de werker geen btw: dan geen btw-id op de factuur */
  zonderBtw?: boolean | undefined;
}

/**
 * De afzender op de factuur die ZekerFlex namens een werker opmaakt (pdf en e-factuur). Naam: de handelsnaam of juridische naam
 * uit het Handelsregister, anders de bedrijfsnaam die de werker invulde, anders zijn eigen naam. Zonder echt KVK-nummer (een
 * zzp'er uit het buitenland met een EU-btw-nummer) geen KVK-regel maar het btw-nummer.
 */
export function werkerPartij(b: WerkerFactuurBron): FactuurPartij {
  const reg = b.companyRegistration;
  return {
    naam: reg?.tradeName?.trim() || reg?.legalName?.trim() || b.bedrijfsnaam?.trim() || b.fullName,
    straat: straatMetNummer(reg?.street, reg?.houseNumber),
    postcode: reg?.postalCode ?? b.homePostalCode ?? undefined,
    plaats: reg?.city ?? undefined,
    land: reg?.country ?? b.country,
    kvk: kvkOpFactuur(b.kvkNumber),
    btw: b.zonderBtw ? undefined : b.vatNumber?.trim() || btwUitPlaatshouder(b.kvkNumber),
  };
}
