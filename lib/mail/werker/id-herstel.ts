// De mail "je ID-controle werkt weer" (16 dec 2026, lib/onboarding/id-herstel-melding.ts). Geen bijlage: wat er gebeurde, drie
// stappen en een knop naar de verificatie. Soort "onboarding-reminder": dezelfde soort als de andere herinneringen aan een
// aanmelding die nog niet af is.
import type { MailInput } from "@/lib/mail";
import { button, escapeHtml, shell, type MailTaal } from "@/lib/mail/vorm";
import { vulIn } from "@/lib/i18n/vul-in";
import { idHerstelTekst } from "@/lib/onboarding/id-herstel-teksten";
import { herinneringHref } from "@/lib/onboarding/herinnering-teksten";

const P = "margin:0 0 12px;font-size:15px;line-height:1.6;color:#3C4A42";

export function idHerstelEmail(fullName: string, appUrl: string, taal: MailTaal, soort: "algemeen" | "persoonlijk"): MailInput {
  const t = idHerstelTekst(soort, taal);
  const first = fullName.split(" ")[0] || fullName;
  const href = `${appUrl.replace(/\/+$/, "")}${herinneringHref("identiteit")}`;
  const hoi = vulIn(t.hoi, { naam: first });
  return {
    to: "",
    subject: t.subject,
    kind: "onboarding-reminder",
    text: `${hoi}\n\n${t.alinea1}\n\n${t.alinea2}\n${t.stappen.map((s, i) => `${i + 1}. ${s}`).join("\n")}\n\n${href}\n\n${t.slot}`,
    html: shell(
      t.subject,
      `<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#3C4A42">${escapeHtml(hoi)}</p>
       <p style="${P}">${escapeHtml(t.alinea1)}</p>
       <p style="${P}">${escapeHtml(t.alinea2)}</p>
       <ol style="margin:0 0 20px;padding-left:20px;font-size:15px;line-height:1.7;color:#3C4A42">${t.stappen.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}</ol>
       <p style="margin:0">${button(href, escapeHtml(t.knop))}</p>
       <p style="margin:20px 0 0;font-size:15px;line-height:1.6;color:#3C4A42">${escapeHtml(t.slot)}</p>`,
      t.alinea1,
      taal,
    ),
  };
}
