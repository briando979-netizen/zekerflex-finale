// Teksten van de kleurenlegenda (components/app/ColorLegend.tsx). Nederlands is de standaard.

export type KleurSleutel = "do" | "plan" | "wait" | "trust" | "money" | "problem";

export const KLEUR_TEKSTEN: Record<string, { title: string; items: Record<KleurSleutel, [string, string]> }> = {
  nl: {
    title: "Wat betekenen de kleuren?",
    items: {
      do: ["Groen — doen", "Reageren, aannemen, bevestigen."],
      plan: ["Blauw — gepland", "Ingeplande klussen, agenda en tijden."],
      wait: ["Amber — wacht op jou", "Er is een actie van jou nodig, zoals uren invullen of goedkeuren."],
      trust: ["Violet — verificatie", "Identiteit, KVK en beveiliging."],
      money: ["Goud — geld", "Tarief, uitbetaling en verdiensten."],
      problem: ["Rood — probleem", "Geannuleerd, afgewezen of er gaat iets mis."],
    },
  },
  en: {
    title: "What do the colours mean?",
    items: {
      do: ["Green — do", "React, accept, confirm."],
      plan: ["Blue — scheduled", "Booked jobs, calendar and times."],
      wait: ["Amber — waiting for you", "You need to act, e.g. enter or approve hours."],
      trust: ["Violet — verification", "Identity, KVK and security."],
      money: ["Gold — money", "Rate, payout and earnings."],
      problem: ["Red — problem", "Cancelled, rejected or something's wrong."],
    },
  },
  pl: {
    title: "Co oznaczają kolory?",
    items: {
      do: ["Zielony — działaj", "Zgłoś się, przyjmij, potwierdź."],
      plan: ["Niebieski — zaplanowane", "Zaplanowane zlecenia, kalendarz i godziny."],
      wait: ["Bursztynowy — czeka na ciebie", "Potrzebne twoje działanie, np. wpisanie lub zatwierdzenie godzin."],
      trust: ["Fioletowy — weryfikacja", "Tożsamość, KVK i bezpieczeństwo."],
      money: ["Złoty — pieniądze", "Stawka, wypłata i zarobki."],
      problem: ["Czerwony — problem", "Anulowane, odrzucone lub coś nie tak."],
    },
  },
  ro: {
    title: "Ce înseamnă culorile?",
    items: {
      do: ["Verde — acțiune", "Aplică, acceptă, confirmă."],
      plan: ["Albastru — planificat", "Joburi programate, calendar și ore."],
      wait: ["Chihlimbar — așteaptă după tine", "E nevoie de o acțiune a ta, de ex. completarea sau aprobarea orelor."],
      trust: ["Violet — verificare", "Identitate, KVK și securitate."],
      money: ["Auriu — bani", "Tarif, plată și câștiguri."],
      problem: ["Roșu — problemă", "Anulat, respins sau ceva nu merge."],
    },
  },
  uk: {
    title: "Що означають кольори?",
    items: {
      do: ["Зелений — дія", "Відгукнутися, прийняти, підтвердити."],
      plan: ["Синій — заплановано", "Заплановані роботи, календар і час."],
      wait: ["Бурштиновий — чекає на тебе", "Потрібна твоя дія, напр. внести чи затвердити години."],
      trust: ["Фіолетовий — перевірка", "Особа, KVK і безпека."],
      money: ["Золотий — гроші", "Ставка, виплата і заробіток."],
      problem: ["Червоний — проблема", "Скасовано, відхилено або щось не так."],
    },
  },
};
