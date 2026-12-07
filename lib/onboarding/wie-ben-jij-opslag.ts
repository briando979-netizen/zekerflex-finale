import { normaliseerTelefoon } from "@/lib/spoed/regels";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { getFiscal, setFiscal } from "@/lib/fiscal/store";
import { kvDelete, kvGet, kvSet } from "@/lib/storage/kv";
import { naamIsVast, updatePersonalInfo } from "@/lib/profile/personal";
import { schoonOpleiding, type Opleiding } from "@/lib/onboarding/opleiding";
import { featureEnabled } from "@/lib/flags";
import { JONGEREN_VLAG } from "@/lib/jongeren/vlag";
import {
  MIN_LEEFTIJD,
  MIN_LEEFTIJD_JONGEREN,
  controleerPersoon,
  isLandnummer,
  persoonKlaar,
  splitNaam,
  splitTelefoon,
  telefoonNaarE164,
  voegNaam,
  type PersoonGegevens,
} from "@/lib/onboarding/wie-ben-jij";

// ---------------------------------------------------------------------------
// Opslag van "Hey! Wie ben jij?" (stap 1 van /dashboard/verificatie), zonder
// schemawijziging:
//  - naam: User.fullName (voornaam en achternaam apart in het scherm, samengesteld
//    opgeslagen); een naam die met een identiteitsbewijs is bevestigd, blijft vast
//    (lib/profile/personal.ts), zoals nu;
//  - telefoon: User.phone als E.164 (de spoedoproepen en sms lezen dit nummer);
//  - geboortedatum: de fiscale gegevens (lib/fiscal/store.ts, birthDate);
//  - opleiding: KV "werker-opleiding:<userId>" (optioneel, nooit een eis voor de poort).
// ---------------------------------------------------------------------------

const opleidingSleutel = (userId: string) => `werker-opleiding:${userId}`;

export interface WieBenJijStand extends PersoonGegevens {
  opleiding: Opleiding | null;
  /** de naam is met een identiteitsbewijs bevestigd en staat vast */
  naamVast: boolean;
  /** stap 1 is af: naam, geboortedatum (oud genoeg) en telefoon kloppen */
  klaar: boolean;
  /** de ondergrens voor de geboortedatum: 18, of 13 als de vlag `jongeren-werk` aan staat */
  minLeeftijd: number;
}

/** De ondergrens voor aanmelden: 18 jaar, of 13 met de vlag `jongeren-werk` (lib/jongeren/poort.ts bewaakt daarna elke dienst). */
export async function minLeeftijdNu(): Promise<number> {
  return (await featureEnabled(JONGEREN_VLAG).catch(() => false)) ? MIN_LEEFTIJD_JONGEREN : MIN_LEEFTIJD;
}

export async function leesWieBenJij(userId: string): Promise<WieBenJijStand> {
  const [user, fiscal, opleiding, minLeeftijd] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { fullName: true, phone: true, kycStatus: true } }),
    getFiscal(userId).catch(() => null),
    kvGet<unknown>(opleidingSleutel(userId)).catch(() => null),
    minLeeftijdNu(),
  ]);
  const { voornaam, achternaam } = splitNaam(user?.fullName);
  const tel = splitTelefoon(user?.phone);
  const gegevens: PersoonGegevens = {
    voornaam,
    achternaam,
    geboortedatum: fiscal?.birthDate ?? "",
    landnummer: tel.landnummer,
    telefoon: tel.nummer,
  };
  return {
    ...gegevens,
    opleiding: schoonOpleiding(opleiding),
    naamVast: user ? await naamIsVast(userId, user.kycStatus) : false,
    klaar: persoonKlaar(gegevens, new Date(), minLeeftijd),
    minLeeftijd,
  };
}

/** De opleiding alleen (het profiel, /dashboard/profiel); null = niet ingevuld. */
export async function leesOpleiding(userId: string): Promise<Opleiding | null> {
  return schoonOpleiding(await kvGet<unknown>(opleidingSleutel(userId)).catch(() => null));
}

/**
 * De opleiding los bewaren of wissen (null), vanuit het profiel (13 nov 2026: niet meer in stap 1, "veel te veel
 * vragen"). Optioneel en nooit een eis. Iets onleesbaars is een fout; geeft de bewaarde stand terug.
 */
export async function bewaarOpleiding(userId: string, invoer: unknown): Promise<Opleiding | null> {
  if (invoer === null) {
    await kvDelete(opleidingSleutel(userId));
    return null;
  }
  const schoon = schoonOpleiding(invoer);
  if (!schoon) throw AppError.validation("Kies een opleiding uit de lijst.");
  await kvSet(opleidingSleutel(userId), { ...schoon, bijgewerkt: new Date().toISOString() });
  return schoon;
}

export interface WieBenJijInvoer extends PersoonGegevens {
  /** undefined = laten staan, null = wissen */
  opleiding?: Opleiding | null | undefined;
}

/** Controleert met dezelfde regels als het scherm en bewaart; geeft de bewaarde stand terug. */
export async function bewaarWieBenJij(userId: string, invoer: WieBenJijInvoer): Promise<WieBenJijStand> {
  // het scherm stuurt sinds 7 dec 2026 geen nummer meer mee (het hoort bij "Account aanmaken"): leeg = laten staan
  const metNummer = invoer.telefoon.trim().length > 0;
  if (metNummer && !isLandnummer(invoer.landnummer)) throw AppError.validation("Kies een landnummer uit de lijst.", { veld: "telefoon" });
  const minLeeftijd = await minLeeftijdNu();
  const fouten = controleerPersoon(invoer, new Date(), minLeeftijd);
  const eerste = Object.entries(fouten)[0];
  if (eerste) {
    const [veld, reden] = eerste;
    const bericht =
      reden === "onder18" ? `Je moet minimaal ${minLeeftijd} jaar zijn om via ZekerFlex te werken.` : "Controleer de ingevulde gegevens.";
    throw AppError.validation(bericht, { veld, reden });
  }
  const telefoon = metNummer ? telefoonNaarE164(invoer.landnummer, invoer.telefoon) : null;
  if (metNummer && !telefoon) throw AppError.validation("Vul een geldig telefoonnummer in.", { veld: "telefoon", reden: "telefoon" });

  const user = await prisma.user.findUnique({ where: { id: userId }, select: { fullName: true, kycStatus: true, phone: true } });
  if (!user) throw AppError.notFound("Account niet gevonden.");
  // wie nog geen (geldig) nummer heeft, geeft het hier één keer: Google- en Apple-aanmeldingen en oudere accounts
  if (!telefoon && !normaliseerTelefoon(user.phone)) throw AppError.validation("Vul een geldig telefoonnummer in.", { veld: "telefoon", reden: "telefoon" });
  // een bevestigde naam blijft staan: alleen telefoon en geboortedatum worden dan bijgewerkt
  const vast = await naamIsVast(userId, user.kycStatus);
  // Na een goedgekeurde ID-controle staat de geboortedatum vast (7 dec 2026): de regels voor jongeren (lib/jongeren/poort.ts)
  // rekenen ermee, dus hij mag daarna niet stil veranderen. Klopt hij niet, dan past een medewerker hem aan.
  const huidig = (await getFiscal(userId).catch(() => null))?.birthDate ?? null;
  if (minLeeftijd < MIN_LEEFTIJD && user.kycStatus === "VERIFIED" && huidig && huidig !== invoer.geboortedatum) {
    throw AppError.validation("Je geboortedatum staat vast sinds je ID-controle. Klopt hij niet? Stuur ons een bericht, dan passen we hem aan.", { veld: "geboortedatum", reden: "vast" });
  }
  await updatePersonalInfo(userId, { fullName: vast ? user.fullName : voegNaam(invoer.voornaam, invoer.achternaam), phone: telefoon ?? user.phone ?? "" });
  await setFiscal(userId, { birthDate: invoer.geboortedatum });

  if (invoer.opleiding === null) await kvDelete(opleidingSleutel(userId)).catch(() => undefined);
  else if (invoer.opleiding) {
    const schoon = schoonOpleiding(invoer.opleiding);
    if (schoon) await kvSet(opleidingSleutel(userId), { ...schoon, bijgewerkt: new Date().toISOString() });
  }
  return leesWieBenJij(userId);
}
