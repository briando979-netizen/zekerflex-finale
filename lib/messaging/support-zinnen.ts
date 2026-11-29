import { BASIS_LOCALES, type BasisLocale } from "@/lib/i18n/config";

// ---------------------------------------------------------------------------
// De vaste zinnen van de supportchat (lib/messaging/support-ai.ts), in de taal van de gebruiker: de server zet ze als bericht
// in het gesprek, dus ze volgen de bewaarde app-taal (lib/i18n/worker-locale.ts). Een machinetaal krijgt het Engels, zoals de
// rest van de chat zolang zijn vertaling er niet is. De antwoorden zelf schrijft de assistent in de taal van de vraag.
// ---------------------------------------------------------------------------

export interface SupportZinnen {
  /** systeemregel bovenaan een nieuw supportgesprek */
  welkom: string;
  /** antwoord op alleen een groet */
  groet: string;
  /** de vraag gaat naar een medewerker */
  doorgezet: string;
  /** systeemregel: een medewerker heeft het overgenomen */
  overgenomen: string;
  /** systeemregel: de assistent antwoordt weer */
  teruggegeven: string;
}

const ZINNEN: Record<BasisLocale, SupportZinnen> = {
  nl: {
    welkom: "Je chat met ZekerFlex Support. Onze assistent antwoordt meteen. Wil je liever een medewerker spreken? Zeg het gerust.",
    groet: "Hoi! Waarmee kan ik je helpen? Vraag gerust iets over je klussen, uren, uitbetalingen of je account.",
    doorgezet: "Ik zet je vraag door naar een medewerker van ZekerFlex. Je krijgt hier antwoord, zo snel mogelijk.",
    overgenomen: "Een medewerker van ZekerFlex helpt je nu verder.",
    teruggegeven: "De assistent beantwoordt je vragen weer. Wil je een medewerker spreken? Zeg het gerust.",
  },
  en: {
    welkom: "You're chatting with ZekerFlex Support. Our assistant answers right away. Would you rather talk to a team member? Just say so.",
    groet: "Hi! How can I help you? Feel free to ask about your jobs, hours, payouts or your account.",
    doorgezet: "I'm passing your question on to a ZekerFlex team member. You'll get an answer here as soon as possible.",
    overgenomen: "A ZekerFlex team member is now helping you.",
    teruggegeven: "The assistant is answering your questions again. Want to talk to a team member? Just say so.",
  },
  pl: {
    welkom: "Rozmawiasz z ZekerFlex Support. Nasz asystent odpowiada od razu. Wolisz porozmawiać z pracownikiem? Po prostu napisz.",
    groet: "Cześć! W czym mogę pomóc? Zapytaj o swoje zlecenia, godziny, wypłaty lub konto.",
    doorgezet: "Przekazuję Twoje pytanie pracownikowi ZekerFlex. Odpowiedź dostaniesz tutaj tak szybko, jak to możliwe.",
    overgenomen: "Teraz pomaga Ci pracownik ZekerFlex.",
    teruggegeven: "Asystent znowu odpowiada na Twoje pytania. Chcesz porozmawiać z pracownikiem? Po prostu napisz.",
  },
  ro: {
    welkom: "Vorbești cu ZekerFlex Support. Asistentul nostru răspunde imediat. Preferi să vorbești cu un angajat? Spune-ne.",
    groet: "Salut! Cu ce te pot ajuta? Întreabă despre lucrările, orele, plățile sau contul tău.",
    doorgezet: "Îți transmit întrebarea unui angajat ZekerFlex. Primești răspunsul aici, cât mai repede posibil.",
    overgenomen: "Acum te ajută un angajat ZekerFlex.",
    teruggegeven: "Asistentul îți răspunde din nou la întrebări. Vrei să vorbești cu un angajat? Spune-ne.",
  },
  uk: {
    welkom: "Ти в чаті з ZekerFlex Support. Наш асистент відповідає одразу. Хочеш поговорити зі співробітником? Просто напиши.",
    groet: "Привіт! Чим можу допомогти? Питай про свої роботи, години, виплати чи акаунт.",
    doorgezet: "Передаю твоє питання співробітнику ZekerFlex. Відповідь прийде сюди якнайшвидше.",
    overgenomen: "Тепер тобі допомагає співробітник ZekerFlex.",
    teruggegeven: "Асистент знову відповідає на твої питання. Хочеш поговорити зі співробітником? Просто напиши.",
  },
};

export function supportZinnen(taal: string): SupportZinnen {
  return (BASIS_LOCALES as readonly string[]).includes(taal) ? ZINNEN[taal as BasisLocale] : ZINNEN.en;
}
