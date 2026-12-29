import { createPrivateKey, X509Certificate } from "node:crypto";

// ---------------------------------------------------------------------------
// Apple Wallet: het pascertificaat uit de omgeving. Een .pkpass wordt ondertekend met een "Pass Type ID
// Certificate" (RSA) en het tussencertificaat van Apple (WWDR); de .p8-sleutels voor inloggen, push en de kaart
// kunnen dat niet. Ontbreekt er iets, is het onleesbaar, hoort de sleutel niet bij het certificaat of is het
// certificaat verlopen, dan geeft walletConfig() null en bestaat de knop niet. De vlag 'apple-wallet' komt
// daar bovenop. De sleutel wordt nooit gelogd.
//
//   APPLE_PASS_TYPE_ID   bv. pass.com.zekerflex.werkpas
//   APPLE_PASS_CERT_PEM  het certificaat (PEM, of base64 daarvan)
//   APPLE_PASS_KEY_PEM   de bijbehorende privésleutel, zonder wachtwoord (PEM of base64)
//   APPLE_WWDR_PEM       het WWDR-tussencertificaat van Apple (PEM of base64)
//   APPLE_TEAM_ID        de Team ID (bestaat al)
// ---------------------------------------------------------------------------

export interface WalletConfig {
  teamId: string;
  passTypeId: string;
  certificaat: string;
  sleutel: string;
  wwdr: string;
}

/** PEM (met echte of geschreven \n) of base64 daarvan, zelfde leesvorm als lib/apple/sleutel.ts leesP8. */
function leesPem(waarde: string | undefined, soort: "CERTIFICATE" | "PRIVATE KEY"): string {
  const s = (waarde ?? "").trim();
  const begin = `${soort}-----`;
  if (s.includes(begin)) return s.replace(/\\n/g, "\n");
  const pem = Buffer.from(s, "base64").toString("utf8");
  return pem.includes(begin) ? pem : "";
}

export function walletConfig(nu: number = Date.now()): WalletConfig | null {
  const teamId = process.env.APPLE_TEAM_ID?.trim();
  const passTypeId = process.env.APPLE_PASS_TYPE_ID?.trim();
  const certificaat = leesPem(process.env.APPLE_PASS_CERT_PEM, "CERTIFICATE");
  const sleutel = leesPem(process.env.APPLE_PASS_KEY_PEM, "PRIVATE KEY");
  const wwdr = leesPem(process.env.APPLE_WWDR_PEM, "CERTIFICATE");
  if (!teamId || !passTypeId || !certificaat || !sleutel || !wwdr) return null;
  try {
    const cert = new X509Certificate(certificaat);
    const tussen = new X509Certificate(wwdr);
    if (!cert.checkPrivateKey(createPrivateKey(sleutel))) return null;
    // verkeerde WWDR-generatie: Wallet weigert de pas dan zonder melding, dus liever geen knop
    if (!cert.checkIssued(tussen) || !cert.verify(tussen.publicKey)) return null;
    if (Date.parse(cert.validTo) <= nu || Date.parse(tussen.validTo) <= nu) return null;
  } catch {
    return null;
  }
  return { teamId, passTypeId, certificaat, sleutel, wwdr };
}
