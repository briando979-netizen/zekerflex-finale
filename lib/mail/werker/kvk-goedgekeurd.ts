// De mail "je KVK-nummer is goedgekeurd" (16 dec 2026): een beheerder keurde de KVK-controle van een werker met de hand goed
// (lib/kvk/handmatig-server.ts), dus hij kan nu klussen aannemen. Eén korte mail in de app-taal van de werker, met een knop
// naar de klussen. Soort "kvk-goedgekeurd": over het eigen account, dus altijd bezorgd (geen optionele categorie, zie
// lib/mail/categories.ts). In de vijf handgemaakte talen; een machinetaal krijgt Engels, zoals de mail "je ID-controle werkt weer".
import type { MailInput } from "@/lib/mail";
import { BASIS_LOCALES, type BasisLocale } from "@/lib/i18n/config";
import { vulIn } from "@/lib/i18n/vul-in";
import { button, escapeHtml, shell, type MailTaal } from "@/lib/mail/vorm";

export interface KvkGoedgekeurdTekst {
  subject: string;
  hoi: string;
  alinea1: string;
  alinea2: string;
  knop: string;
}

export const KVK_GOEDGEKEURD_MAIL: Record<BasisLocale, KvkGoedgekeurdTekst> = {
  nl: {
    subject: "Je KVK-nummer is goedgekeurd",
    hoi: "Hoi {naam},",
    alinea1: "Je KVK-nummer is gecontroleerd en goedgekeurd.",
    alinea2: "Je kunt nu klussen aannemen.",
    knop: "Bekijk klussen",
  },
  en: {
    subject: "Your KVK number has been approved",
    hoi: "Hi {naam},",
    alinea1: "Your KVK number has been checked and approved.",
    alinea2: "You can now take on jobs.",
    knop: "View jobs",
  },
  pl: {
    subject: "Twój numer KVK został zatwierdzony",
    hoi: "Cześć {naam},",
    alinea1: "Twój numer KVK został sprawdzony i zatwierdzony.",
    alinea2: "Teraz możesz przyjmować zlecenia.",
    knop: "Zobacz zlecenia",
  },
  ro: {
    subject: "Numărul tău KVK a fost aprobat",
    hoi: "Salut {naam},",
    alinea1: "Numărul tău KVK a fost verificat și aprobat.",
    alinea2: "Acum poți accepta joburi.",
    knop: "Vezi joburile",
  },
  uk: {
    subject: "Твій номер KVK схвалено",
    hoi: "Привіт, {naam}!",
    alinea1: "Твій номер KVK перевірено й схвалено.",
    alinea2: "Тепер ти можеш брати роботи.",
    knop: "Переглянути роботи",
  },
};

/** Waar de knop (en de push) naartoe gaat: de klussen. */
export const KVK_GOEDGEKEURD_PAD = "/dashboard/klussen";

/** De tekst voor deze taal: een van de vijf handgemaakte talen, anders Engels. */
export function kvkGoedgekeurdTekst(taal: MailTaal): KvkGoedgekeurdTekst {
  return (BASIS_LOCALES as readonly string[]).includes(taal) ? KVK_GOEDGEKEURD_MAIL[taal as BasisLocale] : KVK_GOEDGEKEURD_MAIL.en;
}

const P = "margin:0 0 16px;font-size:15px;line-height:1.6;color:#3C4A42";

export function kvkGoedgekeurdEmail(fullName: string, appUrl: string, taal: MailTaal): MailInput {
  const t = kvkGoedgekeurdTekst(taal);
  const first = fullName.split(" ")[0] || fullName;
  const hoi = vulIn(t.hoi, { naam: first });
  const href = `${appUrl.replace(/\/+$/, "")}${KVK_GOEDGEKEURD_PAD}`;
  return {
    to: "",
    subject: t.subject,
    kind: "kvk-goedgekeurd",
    text: `${hoi}\n\n${t.alinea1} ${t.alinea2}\n\n${t.knop}: ${href}`,
    html: shell(
      t.subject,
      `<p style="${P}">${escapeHtml(hoi)}</p>
       <p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#3C4A42">${escapeHtml(t.alinea1)} ${escapeHtml(t.alinea2)}</p>
       <p style="margin:0">${button(href, escapeHtml(t.knop))}</p>`,
      t.alinea2,
      taal,
    ),
  };
}
