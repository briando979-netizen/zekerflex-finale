// De eenmalige nieuwsbrief over de aanbrengbonus (16 dec 2026, lib/newsletter/aanbrengbonus-melding.ts): € 30 voor een werker die een
// nieuw bedrijf aanbrengt, zodra dat bedrijf 8 goedgekeurde uren heeft. Soort "nieuwsbrief": niet-essentieel (de categorie
// Nieuwsbrief in de voorkeuren), met de afmeldlink voor accounthouders van de bestaande nieuwsbrief (lib/newsletter/mail.ts,
// newsletterBroadcastEmail: ondertekende "u."-code, een link in de mail en List-Unsubscribe). Bedrag, uren en dagen komen uit
// de regeling zelf (lib/rewards/aanbrengbonus.ts), nooit als los getal in de tekst.
import type { MailInput } from "@/lib/mail";
import { env } from "@/lib/env";
import { button, escapeHtml, shell, type MailTaal } from "@/lib/mail/vorm";
import { vulIn } from "@/lib/i18n/vul-in";
import { aanbrengbonusMailTekst, type AanbrengbonusMailTekst } from "@/lib/newsletter/aanbrengbonus-teksten";
import { unsubscribeApiUrl, unsubscribeUrl } from "@/lib/newsletter/mail";
import { AANBRENG_PAGINA, AANBRENGBONUS_CENTEN, DREMPEL_MINUTEN, UITBETAAL_DAGEN, bedragTekst } from "@/lib/rewards/aanbrengbonus";

const P = "margin:0 0 12px;font-size:15px;line-height:1.6;color:#3C4A42";

/** De waarden die in de tekst worden ingevuld, uit de regeling zelf. */
export function aanbrengbonusWaarden(naam: string): Record<string, string | number> {
  return { naam, bedrag: bedragTekst(AANBRENGBONUS_CENTEN), uren: DREMPEL_MINUTEN / 60, dagen: UITBETAAL_DAGEN };
}

/** Het onderwerp in het Nederlands (de campagne in Beheer → Nieuwsbrief). */
export function aanbrengbonusOnderwerpNl(): string {
  return vulIn(aanbrengbonusMailTekst("nl").subject, aanbrengbonusWaarden(""));
}

/** De Nederlandse tekst zonder persoonlijke gegevens, voor de campagne in Beheer → Nieuwsbrief (de link staat er als aanduiding). */
export function aanbrengbonusVoorbeeldTekstNl(): string {
  const t = aanbrengbonusMailTekst("nl");
  const w = aanbrengbonusWaarden("[voornaam]");
  return [
    vulIn(t.hoi, w),
    vulIn(t.intro, w),
    `${t.stappenKop}\n${t.stappen.map((s, i) => `${i + 1}. ${vulIn(s, w)}`).join("\n")}`,
    `${t.linkKop}: [persoonlijke link van de werker]`,
    `${t.knop}: ${env.APP_BASE_URL.replace(/\/+$/, "")}${AANBRENG_PAGINA}`,
    `${t.goedKop}\n${t.regels.map((r) => `- ${vulIn(r, w)}`).join("\n")}`,
    t.slot,
    "Elke werker krijgt deze mail in zijn eigen taal (Nederlands, Engels, Pools, Roemeens of Oekraïens; andere talen Engels), met zijn eigen link en een afmeldlink.",
  ].join("\n\n");
}

function tekstVersie(t: AanbrengbonusMailTekst, w: Record<string, string | number>, link: string, href: string, afmeldUrl: string): string {
  return [
    vulIn(t.hoi, w),
    vulIn(t.intro, w),
    `${t.stappenKop}\n${t.stappen.map((s, i) => `${i + 1}. ${vulIn(s, w)}`).join("\n")}`,
    `${t.linkKop}:\n${link}`,
    `${t.knop}: ${href}`,
    `${t.goedKop}\n${t.regels.map((r) => `- ${vulIn(r, w)}`).join("\n")}`,
    t.slot,
    `—\n${t.waarom}\n${t.afmelden}: ${afmeldUrl}`,
  ].join("\n\n");
}

/**
 * De mail aan één werker. `link` is zijn persoonlijke link (APP_BASE_URL + /tip/<code>), `afmeldToken` de ondertekende
 * afmeldcode voor accounthouders (accountOptOutToken in lib/newsletter/audience.ts). Namen en de link zijn ge-escaped.
 */
export function aanbrengbonusEmail(opts: { email: string; fullName: string; link: string; afmeldToken: string; taal: MailTaal }): MailInput {
  const t = aanbrengbonusMailTekst(opts.taal);
  const first = opts.fullName.split(" ")[0] || opts.fullName;
  const w = aanbrengbonusWaarden(first);
  const subject = vulIn(t.subject, w);
  const href = `${env.APP_BASE_URL.replace(/\/+$/, "")}${AANBRENG_PAGINA}`;
  const afmeldUrl = unsubscribeUrl(opts.afmeldToken);
  const intro = vulIn(t.intro, w);
  const html = shell(
    escapeHtml(subject),
    `<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#3C4A42">${escapeHtml(vulIn(t.hoi, w))}</p>
       <p style="${P}">${escapeHtml(intro)}</p>
       <p style="margin:18px 0 6px;font-size:15px;font-weight:700;color:#17211C">${escapeHtml(t.stappenKop)}</p>
       <ol style="margin:0 0 16px;padding-left:20px;font-size:15px;line-height:1.7;color:#3C4A42">${t.stappen.map((s) => `<li>${escapeHtml(vulIn(s, w))}</li>`).join("")}</ol>
       <p style="margin:0 0 6px;font-size:15px;font-weight:700;color:#17211C">${escapeHtml(t.linkKop)}</p>
       <p style="margin:0 0 18px;padding:10px 12px;background:#F4F5F1;border-radius:8px;font-size:14px;line-height:1.5;word-break:break-all"><a href="${escapeHtml(opts.link)}" style="color:#0F6B4A;font-weight:600">${escapeHtml(opts.link)}</a></p>
       <p style="margin:0 0 20px">${button(escapeHtml(href), escapeHtml(t.knop))}</p>
       <p style="margin:0 0 6px;font-size:15px;font-weight:700;color:#17211C">${escapeHtml(t.goedKop)}</p>
       <ul style="margin:0 0 16px;padding-left:20px;font-size:14px;line-height:1.6;color:#3C4A42">${t.regels.map((r) => `<li style="margin-bottom:6px">${escapeHtml(vulIn(r, w))}</li>`).join("")}</ul>
       <p style="${P}">${escapeHtml(t.slot)}</p>
       <p style="margin:22px 0 0;border-top:1px solid #E6E7E1;padding-top:14px;font-size:12px;color:#667469">${escapeHtml(t.waarom)} <a href="${escapeHtml(afmeldUrl)}" style="color:#667469">${escapeHtml(t.afmelden)}</a>.</p>`,
    intro,
    opts.taal,
  );
  return {
    to: opts.email,
    from: env.MAIL_NIEUWSBRIEF_FROM,
    replyTo: env.MAIL_REPLY_TO,
    kind: "nieuwsbrief",
    listUnsubscribe: unsubscribeApiUrl(opts.afmeldToken),
    subject,
    text: tekstVersie(t, w, opts.link, href, afmeldUrl),
    html,
  };
}
