import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { env } from "@/lib/env";
import { sendMail } from "@/lib/mail";
import { recordAudit } from "@/lib/audit";
import { getFiscal } from "@/lib/fiscal/store";
import { kvGet, kvSet } from "@/lib/storage/kv";
import { amsterdamDayKey } from "@/lib/time/amsterdam";
import { leeftijdOp } from "@/lib/kyc/werkrecht";
import { klasseVan } from "@/lib/jongeren/regels";
import { ouderSleutel } from "@/lib/jongeren/vlag";
import { NAAM, controleerOuder, leesOuderToestemming, linkBruikbaar, regelsVoorOuder, toestemmingGeldt, type OuderToestemming } from "@/lib/jongeren/ouder-kern";

// ---------------------------------------------------------------------------
// Toestemming van een ouder of voogd vragen, tonen en bevestigen (7 dec 2026). De regels staan in ouder-kern.ts.
//
// De link in de mail is "/ouder#<userId>.<code>": de code staat achter het hekje, dus nooit in een serverlog; de pagina
// stuurt hem in de body naar /api/ouder. Met dezelfde link kan de ouder de toestemming later weer intrekken.
// Bewijs: wie, wanneer en vanaf welk adres staat in het auditspoor (zonder de code en zonder het mailadres).
// ---------------------------------------------------------------------------

const hash = (code: string) => createHash("sha256").update(code).digest("hex");
const gelijk = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

async function lees(userId: string): Promise<OuderToestemming | null> {
  return leesOuderToestemming(await kvGet<unknown>(ouderSleutel(userId)).catch(() => null));
}

/** De klasse van de jongere vandaag: alleen 13, 14 en 15 jaar hebben toestemming nodig. */
async function kindKlasse(userId: string, nu: Date): Promise<"13-14" | "15" | null> {
  const geboren = (await getFiscal(userId)).birthDate;
  if (!geboren) return null;
  const leeftijd = leeftijdOp(geboren, amsterdamDayKey(nu));
  if (leeftijd === null) return null;
  const k = klasseVan(leeftijd);
  return k === "13-14" || k === "15" ? k : null;
}

export type OuderStatus = "niet-nodig" | "geen" | "gevraagd" | "verlopen" | "bevestigd" | "ingetrokken";

export interface OuderStand {
  status: OuderStatus;
  /** de naam van de ouder zoals de jongere hem invulde */
  naam: string | null;
  /** het mailadres, afgeschermd ("o…@voorbeeld.nl") */
  email: string | null;
}

const afgeschermd = (email: string) => email.replace(/^(.).*(@.*)$/, "$1…$2");

/** De stand voor de jongere zelf (zijn gegevens in de app). */
export async function ouderStand(userId: string, nu = new Date()): Promise<OuderStand> {
  if (!(await kindKlasse(userId, nu))) return { status: "niet-nodig", naam: null, email: null };
  const t = await lees(userId);
  if (!t) return { status: "geen", naam: null, email: null };
  const status: OuderStatus = t.ingetrokken ? "ingetrokken" : t.bevestigd ? "bevestigd" : linkBruikbaar(t, nu) ? "gevraagd" : "verlopen";
  return { status, naam: t.naam, email: afgeschermd(t.email) };
}

/** De jongere vraagt toestemming aan: bewaart naam en adres van de ouder en stuurt de mail met de link. */
export async function vraagOuderToestemming(userId: string, naam: string, email: string, nu = new Date()): Promise<OuderStand> {
  const klasse = await kindKlasse(userId, nu);
  if (!klasse) throw AppError.precondition("Toestemming van een ouder is alleen nodig als je 13, 14 of 15 jaar bent. Vul eerst je geboortedatum in.");
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { fullName: true, email: true } });
  if (!user) throw AppError.notFound("Account niet gevonden.");
  const fout = controleerOuder(naam, email, user.email);
  if (fout) throw AppError.validation(fout);
  const huidig = await lees(userId);
  if (toestemmingGeldt(huidig)) throw AppError.conflict("Je ouder of voogd heeft al toestemming gegeven.");
  // ingetrokken blijft ingetrokken: een nieuwe aanvraag (misschien naar een ander adres) mag dat niet stil ongedaan maken
  if (huidig?.ingetrokken) throw AppError.conflict("Je ouder of voogd heeft de toestemming ingetrokken. Stuur ons een bericht als dat niet klopt.");

  const code = randomBytes(24).toString("base64url");
  const rij: OuderToestemming = { naam: naam.trim(), email: email.trim().toLowerCase(), codeHash: hash(code), gevraagd: nu.toISOString(), bevestigd: null, bevestigdNaam: null, ingetrokken: null };
  await kvSet(ouderSleutel(userId), rij);

  const voornaam = (user.fullName ?? "").trim().split(/\s+/)[0] || "Uw kind";
  const link = `${env.APP_BASE_URL.replace(/\/+$/, "")}/ouder#${userId}.${code}`;
  const regels = regelsVoorOuder(klasse).map((r) => `- ${r}`).join("\n");
  const tekst = (adres: string) =>
    [
      `Beste ${rij.naam},`,
      "",
      `${voornaam} heeft zich aangemeld bij ZekerFlex om een bijbaan te vinden en heeft u opgegeven als ouder of voogd. Omdat ${voornaam} jonger is dan 16 jaar, mag dat alleen met uw toestemming.`,
      "",
      "Wat mag er op deze leeftijd (de app bewaakt deze grenzen zelf):",
      regels,
      "",
      "Toestemming geven of weigeren doet u hier:",
      adres,
      "",
      "De link is 14 dagen geldig. Bewaar deze mail: met dezelfde link kunt u de toestemming later weer intrekken.",
      "Kent u deze persoon niet, of wilt u geen toestemming geven? Dan hoeft u niets te doen. Zonder uw toestemming wordt er niemand ingepland.",
      "",
      "Vragen? Mail info@zekerflex.com.",
      "",
      "ZekerFlex",
    ].join("\n");
  await sendMail({
    to: rij.email,
    kind: "jongeren-ouder",
    subject: `${voornaam} wil werken via ZekerFlex: uw toestemming is nodig`,
    text: tekst(link),
    // in de eigen postbus (Beheer, Mail) staat de mail zonder de code: wie die postbus leest, kan niet namens de ouder bevestigen
    bewaarTekst: tekst("[de persoonlijke link staat alleen in de verstuurde mail]"),
  });
  await recordAudit({ category: "SECURITY", action: "jongeren.ouder.gevraagd", summary: "Toestemming van een ouder of voogd aangevraagd", actorUserId: userId, targetType: "user", targetId: userId }).catch(() => undefined);
  return ouderStand(userId, nu);
}

async function metCode(userId: string, code: string): Promise<OuderToestemming | null> {
  if (!/^[A-Za-z0-9_-]{8,64}$/.test(userId) || !/^[A-Za-z0-9_-]{20,80}$/.test(code)) return null;
  const t = await lees(userId);
  return t && gelijk(t.codeHash, hash(code)) ? t : null;
}

export interface VoorOuder {
  status: "open" | "bevestigd" | "ingetrokken" | "verlopen";
  /** voornaam van de jongere */
  voornaam: string;
  ouderNaam: string;
  regels: string[];
}

/** Wat de ouder op de pagina ziet; null als de link niet klopt. */
export async function leesVoorOuder(userId: string, code: string, nu = new Date()): Promise<VoorOuder | null> {
  const t = await metCode(userId, code);
  if (!t) return null;
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { fullName: true } });
  if (!user) return null;
  const klasse = (await kindKlasse(userId, nu)) ?? "13-14";
  const status: VoorOuder["status"] = t.ingetrokken ? "ingetrokken" : t.bevestigd ? "bevestigd" : linkBruikbaar(t, nu) ? "open" : "verlopen";
  return { status, voornaam: (user.fullName ?? "").trim().split(/\s+/)[0] || "Uw kind", ouderNaam: t.naam, regels: regelsVoorOuder(klasse) };
}

/** De ouder bevestigt met zijn eigen naam. */
export async function bevestigOuder(userId: string, code: string, naam: string, ip: string | null, nu = new Date()): Promise<VoorOuder> {
  const t = await metCode(userId, code);
  if (!t) throw AppError.notFound("Deze link is niet (meer) geldig.");
  if (!linkBruikbaar(t, nu)) throw AppError.conflict(t.bevestigd ? "U heeft al toestemming gegeven." : "Deze link is verlopen. Vraag uw kind om een nieuwe aan te vragen.");
  const schoon = naam.trim();
  if (!NAAM.test(schoon) || !/\s/.test(schoon)) throw AppError.validation("Vul uw voornaam en achternaam in.");
  await kvSet(ouderSleutel(userId), { ...t, bevestigd: nu.toISOString(), bevestigdNaam: schoon } satisfies OuderToestemming);
  await recordAudit({ category: "SECURITY", action: "jongeren.ouder.bevestigd", summary: "Een ouder of voogd gaf toestemming voor werk door een jongere onder de 16", actorLabel: "ouder", ipAddress: ip, targetType: "user", targetId: userId }).catch(() => undefined);
  const uit = await leesVoorOuder(userId, code, nu);
  if (!uit) throw AppError.notFound("Deze link is niet (meer) geldig.");
  return uit;
}

/** De ouder trekt de toestemming in: vanaf dat moment wordt de jongere nergens meer ingepland. */
export async function trekOuderToestemmingIn(userId: string, code: string, ip: string | null, nu = new Date()): Promise<VoorOuder> {
  const t = await metCode(userId, code);
  if (!t) throw AppError.notFound("Deze link is niet (meer) geldig.");
  if (!t.ingetrokken) {
    await kvSet(ouderSleutel(userId), { ...t, ingetrokken: nu.toISOString() } satisfies OuderToestemming);
    // een mens kijkt naar diensten die al gepland stonden: die blijven niet stil staan
    await recordAudit({ category: "SECURITY", action: "jongeren.ouder.ingetrokken", severity: "warning", summary: "Een ouder of voogd trok de toestemming in: controleer of deze jongere nog diensten heeft staan", actorLabel: "ouder", ipAddress: ip, targetType: "user", targetId: userId }).catch(() => undefined);
  }
  const uit = await leesVoorOuder(userId, code, nu);
  if (!uit) throw AppError.notFound("Deze link is niet (meer) geldig.");
  return uit;
}
