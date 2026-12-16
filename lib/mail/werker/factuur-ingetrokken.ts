// De mail "je factuur is ingetrokken" (16 dec 2026, lib/claims/factuur-intrekken.ts). Geen knop: er hoeft niets te gebeuren.
// Soort "annuleringsclaim-factuur": dezelfde soort als de factuur zelf, zodat hij net zo zeker aankomt.
import type { MailInput } from "@/lib/mail";
import { escapeHtml, shell, type MailTaal } from "@/lib/mail/vorm";
import { vulIn } from "@/lib/i18n/vul-in";
import { factuurIntrekkenTekst } from "@/lib/claims/factuur-intrekken-teksten";

const P = "margin:0 0 12px;font-size:15px;line-height:1.6;color:#3C4A42";

export function factuurIngetrokkenEmail(
  fullName: string,
  taal: MailTaal,
  v: { nummer: string; bedrag: string; klus: string },
): MailInput {
  const t = factuurIntrekkenTekst(taal);
  const first = fullName.split(" ")[0] || fullName;
  const subject = vulIn(t.subject, { nummer: v.nummer });
  const hoi = vulIn(t.hoi, { naam: first });
  const a1 = vulIn(t.alinea1, { bedrag: v.bedrag, klus: v.klus });
  return {
    to: "",
    subject,
    kind: "annuleringsclaim-factuur",
    text: `${hoi}\n\n${a1}\n\n${t.alinea2}\n\n${t.slot}`,
    html: shell(
      subject,
      `<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#3C4A42">${escapeHtml(hoi)}</p>
       <p style="${P}">${escapeHtml(a1)}</p>
       <p style="${P}">${escapeHtml(t.alinea2)}</p>
       <p style="margin:20px 0 0;font-size:15px;line-height:1.6;color:#3C4A42">${escapeHtml(t.slot)}</p>`,
      t.alinea2,
      taal,
    ),
  };
}
