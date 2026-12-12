import { SignJWT, jwtVerify } from "jose";
import { env } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { recordAudit } from "@/lib/audit";
import { kvGet, kvSet } from "@/lib/storage/kv";
import { sendMail, mailShell, mailButton, escapeHtml } from "@/lib/mail";
import { CONTACTS } from "@/lib/seo";
import { UITNODIGING_GELDIG_DAGEN, isEmail, leesUitnodigingen, medewerkerMailTekst, normaliseerEmail, type MedewerkerUitnodiging, type RolTekst } from "@/lib/medewerkers/uitnodiging";

// ---------------------------------------------------------------------------
// Het KV- en mailwerk achter "medewerker uitnodigen" in Beheer (zie lib/medewerkers/uitnodiging.ts voor de opzet). Eén
// uitnodiger per rol (maakUitnodiger): verkopers (lib/sales-partners) en klantenservice (lib/klantenservice). De link in de
// mail is een getekende token (zelfde manier als lib/sales/invite.ts) naar de uitnodigingspagina van die rol; het aanzetten
// zelf hangt niet aan de token maar aan het e-mailadres op de wachtlijst: wie met dat adres een account maakt, krijgt de rol.
// ---------------------------------------------------------------------------

export interface RolConfig {
  /** korte sleutel: "verkoper", "klantenservice" (in de audit en de issuer van de token) */
  id: string;
  /** KV-sleutel van de wachtlijst: { [e-mailadres]: MedewerkerUitnodiging } */
  wachtlijstSleutel: string;
  /** de pagina uit de mail zonder account, bijvoorbeeld "/uitnodiging/verkoper" */
  uitnodigingPad: string;
  /** het dashboard, bijvoorbeeld "/partner" (de mail met account wijst naar /login?callbackUrl=<dit>) */
  dashboardPad: string;
  /** antwoorden op de mail komen hier binnen */
  antwoordAan: string;
  tekst: RolTekst;
  /** de rol aan- of uitzetten voor een gebruiker (met zijn eigen audit) */
  zet: (userId: string, aan: boolean, door: { userId: string }, nu: Date) => Promise<unknown>;
}

export interface MedewerkerToken {
  email: string;
  naam: string;
}

export type UitnodigUitkomst =
  /** had al een account: de rol staat nu aan */
  | { status: "partner"; gemaild: boolean }
  /** nog geen account: staat op de wachtlijst en kreeg de link */
  | { status: "uitgenodigd" };

const sleutel = (): Uint8Array => new TextEncoder().encode(env.AUTH_SECRET);
const basis = (): string => env.APP_BASE_URL.replace(/\/$/, "");

export function maakUitnodiger(cfg: RolConfig) {
  const issuer = `zekerflex.${cfg.id}-uitnodiging`;

  async function tekenToken(p: MedewerkerToken): Promise<string> {
    return new SignJWT({ email: p.email, naam: p.naam })
      .setProtectedHeader({ alg: "HS256", typ: "JWT" })
      .setIssuedAt()
      .setIssuer(issuer)
      .setExpirationTime(`${UITNODIGING_GELDIG_DAGEN}d`)
      .sign(sleutel());
  }

  async function leesToken(token: string | undefined): Promise<MedewerkerToken | null> {
    if (!token) return null;
    try {
      const { payload } = await jwtVerify(token, sleutel(), { issuer });
      const email = normaliseerEmail(payload.email);
      if (!email) return null;
      return { email, naam: typeof payload.naam === "string" ? payload.naam : "" };
    } catch {
      return null;
    }
  }

  const uitnodigingUrl = (token: string): string => `${basis()}${cfg.uitnodigingPad}?token=${encodeURIComponent(token)}`;

  async function leesWachtlijst(): Promise<Record<string, MedewerkerUitnodiging>> {
    try {
      return leesUitnodigingen(await kvGet<unknown>(cfg.wachtlijstSleutel));
    } catch {
      return {};
    }
  }

  const schrijfWachtlijst = (set: Record<string, MedewerkerUitnodiging>): Promise<void> => kvSet(cfg.wachtlijstSleutel, set);

  async function mail(email: string, naam: string, url: string, heeftAccount: boolean): Promise<boolean> {
    const m = medewerkerMailTekst(cfg.tekst, { naam, url, heeftAccount });
    const res = await sendMail({
      to: email,
      replyTo: cfg.antwoordAan,
      kind: `${cfg.id}-uitnodiging`,
      subject: m.subject,
      text: m.text,
      html: mailShell(
        m.kop,
        `<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#3C4A42">${escapeHtml(m.alinea1)}</p>
         <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#3C4A42">${escapeHtml(m.alinea2)}</p>
         <p style="margin:0 0 20px">${mailButton(url, m.knop)}</p>
         <p style="margin:0;font-size:12px;color:#667469">Werkt de knop niet? Kopieer: <br><span style="word-break:break-all">${escapeHtml(url)}</span></p>`,
      ),
    });
    if (!res.delivered) logger.warn(`${cfg.id}-uitnodiging niet afgeleverd`, { heeftAccount, transport: res.transport, error: res.error ?? null });
    return res.delivered;
  }

  /**
   * Beheer nodigt iemand uit op e-mailadres. Met een account: meteen de rol plus een mail naar het dashboard (mislukt de
   * mail, dan heeft hij de rol toch; de uitkomst zegt het). Zonder account: eerst de mail, pas als die weg is op de
   * wachtlijst. Opnieuw aanroepen voor iemand op de wachtlijst mailt de link nog eens.
   */
  async function nodigUit(invoer: { email: string; naam?: string }, door: { userId: string }, nu: Date = new Date()): Promise<UitnodigUitkomst> {
    const email = normaliseerEmail(invoer.email);
    const naam = (invoer.naam ?? "").trim().slice(0, 120);
    if (!isEmail(email)) throw AppError.validation("Vul een geldig e-mailadres in.");

    const user = await prisma.user.findUnique({ where: { email }, select: { id: true, fullName: true } });
    if (user) {
      await cfg.zet(user.id, true, door, nu);
      const gemaild = await mail(email, naam || user.fullName, `${basis()}/login?callbackUrl=${encodeURIComponent(cfg.dashboardPad)}`, true);
      return { status: "partner", gemaild };
    }

    const gemaild = await mail(email, naam, uitnodigingUrl(await tekenToken({ email, naam })), false);
    if (!gemaild) throw AppError.precondition("De uitnodiging kon niet gemaild worden. Controleer het e-mailadres en probeer het later opnieuw.");

    const set = await leesWachtlijst();
    const bestaand = set[email];
    set[email] = { naam: naam || bestaand?.naam || "", door: door.userId, op: bestaand?.op ?? nu.toISOString(), gemaildOp: nu.toISOString() };
    await schrijfWachtlijst(set);
    await recordAudit({
      category: "ADMIN",
      action: `${cfg.id}.uitgenodigd`,
      actorUserId: door.userId,
      actorLabel: "user",
      summary: bestaand ? `${cfg.tekst.rol} opnieuw uitgenodigd per mail (nog geen account)` : `${cfg.tekst.rol} uitgenodigd per mail (nog geen account)`,
      targetType: "user",
      targetId: door.userId,
    });
    return { status: "uitgenodigd" };
  }

  /** Het beheer trekt een uitnodiging in: de link in de mail doet dan niets meer. Geeft terug of er iets op de lijst stond. */
  async function trekIn(rawEmail: string, door: { userId: string }): Promise<boolean> {
    const email = normaliseerEmail(rawEmail);
    const set = await leesWachtlijst();
    if (!Object.hasOwn(set, email)) return false;
    delete set[email];
    await schrijfWachtlijst(set);
    await recordAudit({
      category: "ADMIN",
      action: `${cfg.id}.uitnodiging.ingetrokken`,
      actorUserId: door.userId,
      actorLabel: "user",
      summary: `Uitnodiging voor een ${cfg.tekst.rol} ingetrokken`,
      targetType: "user",
      targetId: door.userId,
    });
    return true;
  }

  /**
   * Na het aanmaken van een account (app/register/actions.ts) of bij het openen van de uitnodigingspagina met een account:
   * staat dit e-mailadres op de wachtlijst, dan krijgt de gebruiker de rol en gaat hij van de lijst. Gooit nooit.
   */
  async function activeerNaAanmelden(userId: string, rawEmail: string, nu: Date = new Date()): Promise<boolean> {
    const email = normaliseerEmail(rawEmail);
    if (!email) return false;
    try {
      const set = await leesWachtlijst();
      const w = set[email];
      if (!w) return false;
      await cfg.zet(userId, true, { userId: w.door }, nu);
      delete set[email];
      await schrijfWachtlijst(set);
      return true;
    } catch (err) {
      logger.warn(`${cfg.id} aanzetten na aanmelden mislukt`, { userId, error: (err as Error).message });
      return false;
    }
  }

  return { tekenToken, leesToken, uitnodigingUrl, leesWachtlijst, nodigUit, trekIn, activeerNaAanmelden };
}

export type Uitnodiger = ReturnType<typeof maakUitnodiger>;

/** het vaste antwoordadres voor medewerkersmail: de sales-/HR-mailbox */
export const MEDEWERKERS_ANTWOORD = CONTACTS.uitzendbureau;
