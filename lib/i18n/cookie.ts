import type { BasisLocale } from "@/lib/i18n/config";
import { maakDomein } from "@/lib/i18n/domein";
import { COOKIE_LADERS } from "@/lib/i18n/gen/cookie-index";

// ---------------------------------------------------------------------------
// De cookiemelding (components/marketing/CookieConsent.tsx): het eerste wat een nieuwe bezoeker ziet, in de taal van zijn
// zf_locale-cookie. De vijf handgemaakte talen hier; een machinetaal (de, fr, …) komt uit lib/i18n/gen/cookie.<taal>.ts en laadt
// pas als iemand hem kiest (lib/i18n/domein.ts, 29 nov 2026). Puur: ook de client importeert dit.
// kort + beleidKort: de smalle balk op de telefoon (22 nov 2026, gebruikersonderzoek punt 13)
// ---------------------------------------------------------------------------

export interface CookieTekst {
  label: string;
  kort: string;
  beleidKort: string;
  body: string;
  policy: string;
  details: string;
  accept: string;
  settings: string;
  close: string;
}

export const COOKIE_DICTS: Record<BasisLocale, CookieTekst> = {
  nl: { label: "Cookiemelding", kort: "Alleen functionele cookies, geen tracking.", beleidKort: "Cookiebeleid", body: "We gebruiken alleen functionele cookies — nodig om in te loggen en je voorkeuren te onthouden. Geen advertentie- of trackingcookies.", policy: "Lees het volledige cookiebeleid", details: "Er is niets uit te zetten: we plaatsen geen cookies waarvoor toestemming nodig is. De enige cookies zijn je sessie, je taal-/weergavevoorkeur en deze cookiekeuze zelf. Wel meten we anoniem en zonder cookies hoe lang pagina's bekeken worden, zodat we de site kunnen verbeteren — zonder persoonsgegevens en zonder externe partijen.", accept: "Accepteren", settings: "Instellingen", close: "Sluiten" },
  en: { label: "Cookie notice", kort: "Functional cookies only, no tracking.", beleidKort: "Cookie policy", body: "We only use functional cookies — needed to log in and remember your preferences. No advertising or tracking cookies.", policy: "Read the full cookie policy", details: "There is nothing to switch off: we set no cookies that require consent. The only cookies are your session, your language/display preference and this cookie choice itself. We do measure anonymously, without cookies, how long pages are viewed to improve the site — no personal data, no third parties.", accept: "Accept", settings: "Settings", close: "Close" },
  pl: { label: "Informacja o plikach cookie", kort: "Tylko funkcjonalne pliki cookie, bez śledzenia.", beleidKort: "Polityka cookies", body: "Używamy wyłącznie funkcjonalnych plików cookie — potrzebnych do logowania i zapamiętania ustawień. Żadnych reklamowych ani śledzących.", policy: "Przeczytaj pełną politykę cookies", details: "Nie ma nic do wyłączenia: nie używamy plików cookie wymagających zgody. Jedyne pliki cookie to Twoja sesja, preferencja języka/wyglądu i ten wybór.", accept: "Akceptuję", settings: "Ustawienia", close: "Zamknij" },
  ro: { label: "Notificare despre cookie-uri", kort: "Doar cookie-uri funcționale, fără urmărire.", beleidKort: "Politica cookie", body: "Folosim doar cookie-uri funcționale — necesare pentru conectare și pentru a-ți reține preferințele. Fără cookie-uri de publicitate sau urmărire.", policy: "Citește politica completă de cookie-uri", details: "Nu e nimic de dezactivat: nu folosim cookie-uri care necesită consimțământ. Singurele cookie-uri sunt sesiunea, preferința de limbă/afișare și această alegere.", accept: "Accept", settings: "Setări", close: "Închide" },
  uk: { label: "Повідомлення про cookie", kort: "Лише функціональні cookie, без стеження.", beleidKort: "Політика cookie", body: "Ми використовуємо лише функціональні cookie — потрібні для входу та збереження налаштувань. Жодних рекламних чи відстежувальних.", policy: "Прочитати повну політику cookie", details: "Тут нічого вимикати: ми не встановлюємо cookie, що потребують згоди. Єдині cookie — твоя сесія, мова/вигляд і цей вибір.", accept: "Прийняти", settings: "Налаштування", close: "Закрити" },
};

export const COOKIE = maakDomein(COOKIE_DICTS, COOKIE_LADERS);
