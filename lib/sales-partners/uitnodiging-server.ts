import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { recordAudit } from "@/lib/audit";
import { sendMail, mailShell, mailButton, escapeHtml } from "@/lib/mail";
import { CONTACTS } from "@/lib/seo";
import { inviteUrl, signEmployerInvite, verifyEmployerInvite } from "@/lib/sales/invite";
import { koppelNaAanmelding, markeerUitgenodigd, vindRegistratie } from "@/lib/sales-partners/store";
import type { PartnerBedrijf } from "@/lib/sales-partners/model";

// ---------------------------------------------------------------------------
// De uitnodiging die een sales partner vanuit zijn dashboard aan een geregistreerd bedrijf mailt (12 dec 2026, opdracht
// eigenaar: "een uitnodiging sturen per mail"). Dezelfde getekende link als de buitendienst (lib/sales/invite.ts →
// /uitnodiging/bedrijf → /register met de gegevens ingevuld), met daarin wie het bedrijf registreerde. Meldt het bedrijf
// zich via die link aan, dan koppelt app/register/actions.ts de registratie vanzelf (koppelNaAanmelding): de partner ziet
// de status "Aangemeld" zonder dat het beheer iets hoeft te doen. Antwoorden op de mail komen bij uitzendbureau@.
// ---------------------------------------------------------------------------

/** zo lang wacht een partner minstens vóór hij hetzelfde bedrijf opnieuw mag mailen */
export const HERINNERING_NA_MS = 3 * 24 * 60 * 60 * 1000;

export async function verstuurUitnodiging(partner: { userId: string; naam: string }, bedrijfId: string, nu: Date = new Date()): Promise<PartnerBedrijf> {
  const b = await vindRegistratie(partner.userId, bedrijfId);
  if (!b) throw AppError.notFound("Deze registratie bestaat niet (meer).");
  if (b.afgewezenOp) throw AppError.precondition("Deze registratie is afgewezen.");
  if (b.tenantId) throw AppError.precondition("Dit bedrijf heeft al een account op ZekerFlex.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email)) throw AppError.precondition("Het e-mailadres van de contactpersoon klopt niet.");
  if (b.uitgenodigdOp && nu.getTime() - Date.parse(b.uitgenodigdOp) < HERINNERING_NA_MS) {
    throw AppError.precondition("Je hebt dit bedrijf net uitgenodigd. Wacht drie dagen voor een herinnering.");
  }
  // hetzelfde slot als de kolom: een bedrijf dat al een account heeft (zelfde KvK-nummer), krijgt geen uitnodiging
  if (b.kvk && (await prisma.tenant.findFirst({ where: { kvkNumber: b.kvk }, select: { id: true } }))) {
    throw AppError.precondition("Een bedrijf met dit KvK-nummer heeft al een account op ZekerFlex. Vraag het beheer om te koppelen.");
  }

  const token = await signEmployerInvite({
    leadId: `partner:${b.id}`,
    companyName: b.bedrijfsnaam,
    ...(b.kvk ? { kvkNumber: b.kvk } : {}),
    contactName: b.contactnaam,
    contactEmail: b.email,
    repName: partner.naam,
    partnerUserId: partner.userId,
    partnerBedrijfId: b.id,
  });
  const url = inviteUrl(token);
  const voornaam = b.contactnaam.trim().split(/\s+/)[0] ?? b.contactnaam;

  const res = await sendMail({
    to: b.email,
    replyTo: CONTACTS.uitzendbureau,
    kind: "sales-invite",
    subject: `Je ZekerFlex-account voor ${b.bedrijfsnaam} staat klaar`,
    text:
      `Hoi ${voornaam},\n\n${partner.naam} van ZekerFlex heeft alvast een account voor ${b.bedrijfsnaam} klaargezet. ` +
      `Rond je aanmelding af via deze link; je bedrijfsgegevens zijn al ingevuld:\n${url}\n\n` +
      `Zo werkt het: je plaatst een dienst, werkers reageren, jij kiest wie het wordt en keurt na afloop de uren goed. ` +
      `Geen abonnement en geen vaste kosten: je betaalt alleen per gewerkt uur, achteraf.\n\n` +
      `De link is 14 dagen geldig. Vragen? Antwoord op deze mail.\n\nMet vriendelijke groet,\nZekerFlex`,
    html: mailShell(
      "Je account staat klaar",
      `<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#3C4A42">Hoi ${escapeHtml(voornaam)}, ${escapeHtml(partner.naam)} van ZekerFlex heeft alvast een account voor <strong>${escapeHtml(b.bedrijfsnaam)}</strong> klaargezet.</p>
       <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#3C4A42">Rond je aanmelding in een paar minuten af; je bedrijfsgegevens zijn al ingevuld. Daarna plaats je een dienst, werkers reageren, jij kiest wie het wordt en keurt na afloop de uren goed. Geen abonnement en geen vaste kosten: je betaalt alleen per gewerkt uur, achteraf.</p>
       <p style="margin:0 0 20px">${mailButton(url, "Aanmelding afronden")}</p>
       <p style="margin:0;font-size:12px;color:#667469">De link is 14 dagen geldig. Werkt de knop niet? Kopieer: <br><span style="word-break:break-all">${escapeHtml(url)}</span></p>`,
    ),
  });
  if (!res.delivered) {
    logger.warn("partner-uitnodiging niet afgeleverd", { partnerId: partner.userId, bedrijfId, transport: res.transport, error: res.error ?? null });
    throw AppError.precondition("De mail kon niet verstuurd worden. Controleer het e-mailadres en probeer het later opnieuw.");
  }
  const bijgewerkt = await markeerUitgenodigd(partner.userId, bedrijfId, nu);
  await recordAudit({
    category: "ADMIN",
    action: "salespartner.bedrijf.uitgenodigd",
    actorUserId: partner.userId,
    actorLabel: "user",
    summary: `Sales partner mailde "${b.bedrijfsnaam}" een account-uitnodiging`,
    targetType: "user",
    targetId: partner.userId,
  });
  return bijgewerkt;
}

/**
 * Na het aanmelden van een bedrijf (app/register/actions.ts): kwam het via de uitnodigingslink van een sales partner, koppel
 * dan de registratie aan het nieuwe account. Gooit nooit; het aanmelden gaat altijd door.
 */
export async function koppelUitnodigingNaAanmelden(token: unknown, tenant: { id: string; naam: string }): Promise<boolean> {
  if (typeof token !== "string" || !token) return false;
  try {
    const invite = await verifyEmployerInvite(token);
    if (!invite?.partnerUserId || !invite.partnerBedrijfId) return false;
    return await koppelNaAanmelding(invite.partnerUserId, invite.partnerBedrijfId, tenant);
  } catch (err) {
    logger.warn("partner-uitnodiging koppelen na aanmelden mislukt", { tenantId: tenant.id, error: (err as Error).message });
    return false;
  }
}
