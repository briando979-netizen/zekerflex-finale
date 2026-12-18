// Machine-assisted translations: native-speaker review recommended.
// De mail om het wachtwoord opnieuw in te stellen, in de taal van de werker. Nederlands is letterlijk de oude tekst uit lib/mail/index.ts.
import type { MailInput } from "@/lib/mail";
import { vulIn } from "@/lib/i18n/vul-in";
import { button, escapeHtml, shell, type MailTaal } from "@/lib/mail/vorm";
import { metServerVertaling } from "@/lib/i18n/serverteksten-lader";

interface Teksten {
  onderwerp: string;
  begroeting: string;
  tekst: string;
  tekstNegeer: string;
  titel: string;
  htmlIntro: string;
  knop: string;
  nietWerkt: string;
  htmlNegeer: string;
}

export const WACHTWOORD_MAIL: Record<MailTaal, Teksten> = metServerVertaling({
  nl: {
    onderwerp: "Stel je ZekerFlex-wachtwoord opnieuw in",
    begroeting: "Hoi {naam},",
    tekst: "Je hebt gevraagd om je wachtwoord opnieuw in te stellen. Klik op de link hieronder; hij is 1 uur geldig.",
    tekstNegeer: "Heb je dit niet aangevraagd? Dan kun je deze mail negeren — je wachtwoord blijft ongewijzigd.",
    titel: "Wachtwoord opnieuw instellen",
    htmlIntro: "Hoi {naam}, je hebt gevraagd om je wachtwoord opnieuw in te stellen. De link is 1 uur geldig.",
    knop: "Wachtwoord opnieuw instellen",
    nietWerkt: "Werkt de knop niet? Kopieer deze link:",
    htmlNegeer: "Heb je dit niet aangevraagd? Negeer deze mail — je wachtwoord blijft ongewijzigd.",
  },
  en: {
    onderwerp: "Reset your ZekerFlex password",
    begroeting: "Hi {naam},",
    tekst: "You asked to reset your password. Click the link below; it is valid for 1 hour.",
    tekstNegeer: "Didn't request this? You can ignore this email — your password stays unchanged.",
    titel: "Reset your password",
    htmlIntro: "Hi {naam}, you asked to reset your password. The link is valid for 1 hour.",
    knop: "Reset password",
    nietWerkt: "Button not working? Copy this link:",
    htmlNegeer: "Didn't request this? Ignore this email — your password stays unchanged.",
  },
  pl: {
    onderwerp: "Ustaw nowe hasło do ZekerFlex",
    begroeting: "Cześć {naam},",
    tekst: "Poprosiłeś(-aś) o ustawienie nowego hasła. Kliknij link poniżej; jest ważny przez 1 godzinę.",
    tekstNegeer: "Nie prosiłeś(-aś) o to? Zignoruj tę wiadomość — Twoje hasło pozostanie bez zmian.",
    titel: "Ustaw nowe hasło",
    htmlIntro: "Cześć {naam}, poprosiłeś(-aś) o ustawienie nowego hasła. Link jest ważny przez 1 godzinę.",
    knop: "Ustaw nowe hasło",
    nietWerkt: "Przycisk nie działa? Skopiuj ten link:",
    htmlNegeer: "Nie prosiłeś(-aś) o to? Zignoruj tę wiadomość — Twoje hasło pozostanie bez zmian.",
  },
  ro: {
    onderwerp: "Setează din nou parola ZekerFlex",
    begroeting: "Salut {naam},",
    tekst: "Ai cerut resetarea parolei. Apasă pe linkul de mai jos; este valabil 1 oră.",
    tekstNegeer: "Nu ai cerut tu asta? Poți ignora acest e-mail — parola ta rămâne neschimbată.",
    titel: "Setează din nou parola",
    htmlIntro: "Salut {naam}, ai cerut resetarea parolei. Linkul este valabil 1 oră.",
    knop: "Setează din nou parola",
    nietWerkt: "Butonul nu funcționează? Copiază acest link:",
    htmlNegeer: "Nu ai cerut tu asta? Ignoră acest e-mail — parola ta rămâne neschimbată.",
  },
  uk: {
    onderwerp: "Встанови новий пароль ZekerFlex",
    begroeting: "Привіт, {naam}!",
    tekst: "Ти попросив(ла) скинути пароль. Натисни на посилання нижче; воно дійсне 1 годину.",
    tekstNegeer: "Ти цього не запитував(ла)? Тоді просто ігноруй цей лист — твій пароль залишиться без змін.",
    titel: "Встанови новий пароль",
    htmlIntro: "Привіт, {naam}! Ти попросив(ла) скинути пароль. Посилання дійсне 1 годину.",
    knop: "Встановити новий пароль",
    nietWerkt: "Кнопка не працює? Скопіюй це посилання:",
    htmlNegeer: "Ти цього не запитував(ла)? Ігноруй цей лист — твій пароль залишиться без змін.",
  },
}, (d) => d.mail?.wachtwoord);

export function passwordResetEmailT(fullName: string, link: string, taal: MailTaal): MailInput {
  const t = WACHTWOORD_MAIL[taal];
  const first = fullName.split(" ")[0] || fullName;
  const e = escapeHtml;
  return {
    to: "",
    subject: t.onderwerp,
    kind: "wachtwoord-reset",
    text: `${vulIn(t.begroeting, { naam: first })}\n\n${t.tekst}\n\n${link}\n\n${t.tekstNegeer}`,
    html: shell(
      t.titel,
      `<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#3C4A42">${vulIn(t.htmlIntro, { naam: e(first) })}</p>
       <p style="margin:0 0 20px">${button(link, t.knop)}</p>
       <p style="margin:0;font-size:12px;color:#667469">${t.nietWerkt}<br><span style="word-break:break-all">${e(link)}</span></p>
       <p style="margin:16px 0 0;font-size:12px;color:#667469">${t.htmlNegeer}</p>`,
      undefined,
      taal,
    ),
  };
}

// De mail als iemand "wachtwoord vergeten" doet terwijl het account geen wachtwoord
// heeft (aangemeld met Google): dan werkt een herstellink niet zoals verwacht. We
// sturen uitleg "je logt in met Google" + een link om alsnog een wachtwoord in te
// stellen (de herstel-token zet ook een wachtwoord als er nog geen was).
export const GEEN_WACHTWOORD_MAIL: Record<MailTaal, Teksten> = metServerVertaling({
  nl: {
    onderwerp: "Inloggen bij ZekerFlex met Google",
    begroeting: "Hoi {naam},",
    tekst: "Je vroeg om je wachtwoord opnieuw in te stellen, maar je account heeft geen wachtwoord: je hebt je aangemeld met Google. Open de ZekerFlex-app en tik op 'Inloggen met Google' — dan ben je meteen binnen. Wil je ook met een eigen wachtwoord kunnen inloggen? Stel er dan hier een in; de link is 1 uur geldig.",
    tekstNegeer: "Heb je dit niet aangevraagd? Negeer deze mail — er verandert niets aan je account.",
    titel: "Inloggen met Google",
    htmlIntro: "Hoi {naam}, je vroeg om je wachtwoord opnieuw in te stellen, maar je account heeft geen wachtwoord: je logt in met Google. Open de app en tik op 'Inloggen met Google'. Wil je ook een eigen wachtwoord? Stel er hier een in (1 uur geldig).",
    knop: "Stel een wachtwoord in",
    nietWerkt: "Werkt de knop niet? Kopieer deze link:",
    htmlNegeer: "Heb je dit niet aangevraagd? Negeer deze mail — er verandert niets aan je account.",
  },
  en: {
    onderwerp: "Signing in to ZekerFlex with Google",
    begroeting: "Hi {naam},",
    tekst: "You asked to reset your password, but your account doesn't have one: you signed up with Google. Open the ZekerFlex app and tap 'Sign in with Google' to get straight in. Want to log in with a password too? Set one using the link below; it is valid for 1 hour.",
    tekstNegeer: "Didn't request this? Ignore this email — nothing changes on your account.",
    titel: "Sign in with Google",
    htmlIntro: "Hi {naam}, you asked to reset your password, but your account has none: you sign in with Google. Open the app and tap 'Sign in with Google'. Want a password too? Set one here (valid 1 hour).",
    knop: "Set a password",
    nietWerkt: "Button not working? Copy this link:",
    htmlNegeer: "Didn't request this? Ignore this email — nothing changes on your account.",
  },
  pl: {
    onderwerp: "Logowanie do ZekerFlex przez Google",
    begroeting: "Cześć {naam},",
    tekst: "Poprosiłeś(-aś) o zmianę hasła, ale Twoje konto nie ma hasła: rejestracja odbyła się przez Google. Otwórz aplikację ZekerFlex i naciśnij 'Zaloguj się przez Google', aby od razu wejść. Chcesz logować się także hasłem? Ustaw je linkiem poniżej; jest ważny 1 godzinę.",
    tekstNegeer: "Nie prosiłeś(-aś) o to? Zignoruj tę wiadomość — nic się nie zmienia na Twoim koncie.",
    titel: "Zaloguj się przez Google",
    htmlIntro: "Cześć {naam}, poprosiłeś(-aś) o zmianę hasła, ale Twoje konto go nie ma: logujesz się przez Google. Otwórz aplikację i naciśnij 'Zaloguj się przez Google'. Chcesz też hasło? Ustaw je tutaj (ważne 1 godzinę).",
    knop: "Ustaw hasło",
    nietWerkt: "Przycisk nie działa? Skopiuj ten link:",
    htmlNegeer: "Nie prosiłeś(-aś) o to? Zignoruj tę wiadomość — nic się nie zmienia na Twoim koncie.",
  },
  ro: {
    onderwerp: "Autentificare la ZekerFlex cu Google",
    begroeting: "Salut {naam},",
    tekst: "Ai cerut resetarea parolei, dar contul tău nu are una: te-ai înregistrat cu Google. Deschide aplicația ZekerFlex și apasă 'Conectează-te cu Google' ca să intri direct. Vrei să te poți autentifica și cu o parolă? Setează una cu linkul de mai jos; este valabil 1 oră.",
    tekstNegeer: "Nu ai cerut tu asta? Ignoră acest e-mail — nu se schimbă nimic la contul tău.",
    titel: "Conectează-te cu Google",
    htmlIntro: "Salut {naam}, ai cerut resetarea parolei, dar contul nu are una: te conectezi cu Google. Deschide aplicația și apasă 'Conectează-te cu Google'. Vrei și o parolă? Setează una aici (valabil 1 oră).",
    knop: "Setează o parolă",
    nietWerkt: "Butonul nu funcționează? Copiază acest link:",
    htmlNegeer: "Nu ai cerut tu asta? Ignoră acest e-mail — nu se schimbă nimic la contul tău.",
  },
  uk: {
    onderwerp: "Вхід до ZekerFlex через Google",
    begroeting: "Привіт, {naam}!",
    tekst: "Ти попросив(ла) скинути пароль, але твій акаунт не має пароля: ти зареєструвався(лася) через Google. Відкрий застосунок ZekerFlex і натисни 'Увійти через Google', щоб одразу зайти. Хочеш входити ще й паролем? Встанови його за посиланням нижче; воно дійсне 1 годину.",
    tekstNegeer: "Ти цього не запитував(ла)? Ігноруй цей лист — у твоєму акаунті нічого не зміниться.",
    titel: "Увійти через Google",
    htmlIntro: "Привіт, {naam}! Ти попросив(ла) скинути пароль, але акаунт його не має: ти входиш через Google. Відкрий застосунок і натисни 'Увійти через Google'. Хочеш також пароль? Встанови його тут (дійсне 1 годину).",
    knop: "Встановити пароль",
    nietWerkt: "Кнопка не працює? Скопіюй це посилання:",
    htmlNegeer: "Ти цього не запитував(ла)? Ігноруй цей лист — у твоєму акаунті нічого не зміниться.",
  },
}, () => undefined);

export function geenWachtwoordEmailT(fullName: string, link: string, taal: MailTaal): MailInput {
  const t = GEEN_WACHTWOORD_MAIL[taal];
  const first = fullName.split(" ")[0] || fullName;
  const e = escapeHtml;
  return {
    to: "",
    subject: t.onderwerp,
    kind: "wachtwoord-geen",
    text: `${vulIn(t.begroeting, { naam: first })}\n\n${t.tekst}\n\n${link}\n\n${t.tekstNegeer}`,
    html: shell(
      t.titel,
      `<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#3C4A42">${vulIn(t.htmlIntro, { naam: e(first) })}</p>
       <p style="margin:0 0 20px">${button(link, t.knop)}</p>
       <p style="margin:0;font-size:12px;color:#667469">${t.nietWerkt}<br><span style="word-break:break-all">${e(link)}</span></p>
       <p style="margin:16px 0 0;font-size:12px;color:#667469">${t.htmlNegeer}</p>`,
      undefined,
      taal,
    ),
  };
}
