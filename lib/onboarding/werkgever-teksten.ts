import { nlOfEn } from "@/lib/i18n/config";
import { vulIn } from "@/lib/i18n/vul-in";
import type { OnboardingProgressTexts } from "@/components/app/OnboardingProgress";
import type { WerkgeverStapSleutel } from "@/lib/onboarding/voortgang";

// Teksten van de kaart "Jouw eerste klus" op het werkgever-startscherm: wat er na de grote checklist nog open staat (reacties
// bekijken, een freelancer kiezen). Nederlands en Engels, zoals de rest van de werkgeversapp. Er is geen stap voor het
// KVK-nummer: die controle komt pas bij het inplannen (lib/company/gecontroleerd.ts).

export type StapTeksten = Record<WerkgeverStapSleutel, { title: string; why: string }>;

/**
 * De kaart als gewone tekst met plaatshouders ({nog}, {totaal}, {min}, {n}), zodat de vertaalmotor hem in elke taal kan zetten
 * (26 dec 2026, lib/i18n/werkgeverklein.ts). kaartUitSjabloon maakt er de functies van die OnboardingProgress verwacht.
 */
export interface KaartSjabloon {
  title: string;
  sub: string;
  stepOf: string;
  minutes: string;
  /** bij 0 minuten: er valt niets te doen, wij melden ons */
  minutesNul: string;
  optional: string;
  start: string;
}

export function kaartUitSjabloon(s: KaartSjabloon): OnboardingProgressTexts {
  return {
    title: s.title,
    sub: (nog, totaal, min) => vulIn(s.sub, { nog, totaal, min }),
    stepOf: (n, totaal) => vulIn(s.stepOf, { n, totaal }),
    minutes: (min) => (min === 0 ? s.minutesNul : vulIn(s.minutes, { min })),
    optional: s.optional,
    start: s.start,
  };
}

export const WERKGEVER_KAART_SJABLOON: KaartSjabloon = {
  title: "Jouw eerste klus",
  sub: "Nog {nog} van {totaal} stappen, ongeveer {min} min.",
  stepOf: "Stap {n} van {totaal}",
  minutes: "± {min} min",
  minutesNul: "wij geven een seintje",
  optional: "tip",
  start: "Verder",
};

export const WERKGEVER_KAART: OnboardingProgressTexts = kaartUitSjabloon(WERKGEVER_KAART_SJABLOON);

export const WERKGEVER_STAPPEN: StapTeksten = {
  org: {
    title: "Vertel wat voor bedrijf je bent",
    why: "Zo laten we je bij een nieuwe klus de passende kandidaten zien.",
  },
  adres: {
    title: "Bevestig het adres van je werklocatie",
    why: "Freelancers zien waar ze komen werken, en we berekenen hun reistijd naar jouw adres.",
  },
  profiel: {
    title: "Bekijk je bedrijfsprofiel",
    why: "Bedrijfsnaam, contactgegevens en logo: zo zien freelancers meteen wie je bent.",
  },
  email: {
    title: "Bevestig je e-mailadres",
    why: "Zo weten we dat het jouw adres is. Zonder bevestiging sturen we geen meldingen over reacties en uren.",
  },
  klus: {
    title: "Zet je eerste klus uit",
    why: "Een klus plaatsen duurt een paar minuten. Hij staat meteen live en freelancers in jouw regio kunnen erop reageren.",
  },
  reacties: {
    title: "Bekijk de reacties op je klus",
    why: "Zodra een freelancer reageert, krijg je een melding. Je ziet wie het is, hoe vaak hij kwam opdagen en wat hij vraagt.",
  },
  kiezen: {
    title: "Kies een freelancer",
    why: "Kies wie je wilt inplannen. We vragen dan nog een paar bedrijfsgegevens, en je keuze wordt bewaard.",
  },
  afronden: {
    title: "Rond je start af",
    why: "Zodra je iemand hebt ingepland, is je start klaar.",
  },
};

export const WERKGEVER_KAART_SJABLOON_EN: KaartSjabloon = {
  title: "Your first job",
  sub: "{nog} of {totaal} steps to go, about {min} min.",
  stepOf: "Step {n} of {totaal}",
  minutes: "± {min} min",
  minutesNul: "we will let you know",
  optional: "tip",
  start: "Continue",
};

export const WERKGEVER_KAART_EN: OnboardingProgressTexts = kaartUitSjabloon(WERKGEVER_KAART_SJABLOON_EN);

export const WERKGEVER_STAPPEN_EN: StapTeksten = {
  org: {
    title: "Tell us what kind of company you are",
    why: "That way we show you the right candidates for a new job.",
  },
  adres: {
    title: "Confirm the address of your workplace",
    why: "Freelancers see where they will work, and we calculate their travel time to your address.",
  },
  profiel: {
    title: "Check your company profile",
    why: "Company name, contact details and logo: freelancers see right away who you are.",
  },
  email: {
    title: "Confirm your e-mail address",
    why: "That way we know it is your address. Without confirmation we send no messages about responses and hours.",
  },
  klus: {
    title: "Post your first job",
    why: "Posting a job takes a few minutes. It goes live straight away and freelancers in your area can respond to it.",
  },
  reacties: {
    title: "Look at the responses to your job",
    why: "As soon as a freelancer responds you get a message. You see who it is, how often they showed up and what they ask for.",
  },
  kiezen: {
    title: "Choose a freelancer",
    why: "Choose who you want to schedule. We then ask for a few company details, and your choice is kept.",
  },
  afronden: {
    title: "Finish your start",
    why: "Once you have scheduled someone, your start is complete.",
  },
};

/** De kaart in het Nederlands of Engels. Elke andere taal: werkgeverKaart() in lib/i18n/werkgeverklein-lader.ts (alleen de server). */
export function werkgeverKaartTeksten(locale: string): { kaart: OnboardingProgressTexts; stappen: StapTeksten } {
  return nlOfEn(locale) === "en" ? { kaart: WERKGEVER_KAART_EN, stappen: WERKGEVER_STAPPEN_EN } : { kaart: WERKGEVER_KAART, stappen: WERKGEVER_STAPPEN };
}
