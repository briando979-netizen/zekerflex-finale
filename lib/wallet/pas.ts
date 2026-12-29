import { createHash } from "node:crypto";

// ---------------------------------------------------------------------------
// De inhoud van de werkpas voor Apple Wallet (puur): pass.json en manifest.json.
// Velden volgens Apple's Wallet Passes-documentatie (Pass, Pass.Barcodes, "Building a pass").
//
// Op de pas staan alleen de naam, de referentie ZF-PAS-… en, als delen aan staat, een QR met de openbare
// paspoortlink. Bewust niets anders: geen BSN, documentnummer, geboortedatum, nationaliteit, foto, IBAN, adres
// of telefoon, en geen wisselende cijfers (de pas wordt niet bijgewerkt: er is geen webdienst).
// ---------------------------------------------------------------------------

export const WERKPAS_TITEL = "Werkpaspoort ZekerFlex";

export interface WerkpasGegevens {
  naam: string;
  /** ZF-PAS-xxxxxxxx (lib/passport/seal.ts) */
  referentie: string;
  /** de openbare paspoortlink, alleen als delen aan staat; anders null en komt er geen QR op de pas */
  paspoortUrl: string | null;
}

export function maakPasJson(gegevens: WerkpasGegevens, ids: { passTypeId: string; teamId: string }) {
  const { naam, referentie, paspoortUrl } = gegevens;
  const qr = paspoortUrl
    ? "De QR-code opent je openbare werkpaspoort. Zet je delen uit, dan opent hij niets meer."
    : "Deze pas heeft geen QR-code, omdat delen uit stond. Zet delen aan en voeg de pas opnieuw toe voor een QR-code.";
  return {
    formatVersion: 1,
    passTypeIdentifier: ids.passTypeId,
    teamIdentifier: ids.teamId,
    // dezelfde referentie = dezelfde pas: opnieuw toevoegen vervangt de oude
    serialNumber: referentie,
    organizationName: "ZekerFlex",
    description: WERKPAS_TITEL,
    logoText: WERKPAS_TITEL,
    backgroundColor: "rgb(14, 92, 74)", // --brand-500 (app/globals.css)
    foregroundColor: "rgb(255, 255, 255)",
    labelColor: "rgb(198, 233, 222)", // --brand-100
    generic: {
      primaryFields: [{ key: "naam", label: "Naam", value: naam }],
      secondaryFields: [{ key: "referentie", label: "Referentie", value: referentie }],
      backFields: [{ key: "uitleg", label: "Over deze pas", value: `De pas wordt niet vanzelf bijgewerkt. ${qr}` }],
    },
    ...(paspoortUrl
      ? { barcodes: [{ format: "PKBarcodeFormatQR", message: paspoortUrl, messageEncoding: "iso-8859-1", altText: referentie }] }
      : {}),
  };
}

export interface PasBestand {
  naam: string;
  inhoud: Uint8Array;
}

/** manifest.json: per bestand in de pas de SHA-1 van de inhoud. */
export function maakManifest(bestanden: readonly PasBestand[]): string {
  return JSON.stringify(Object.fromEntries(bestanden.map((b) => [b.naam, createHash("sha1").update(b.inhoud).digest("hex")])));
}
