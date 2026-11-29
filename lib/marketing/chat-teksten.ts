import { vt } from "@/lib/i18n/site";
import { DEMO_DATUM_ZINNEN } from "@/lib/marketing/demo-teksten";

// ---------------------------------------------------------------------------
// De vaste zinnen van de chatassistent op de openbare site (29 nov 2026): de begroeting, de snelle vragen, de meldingen en het
// afsprakenpaneel. Wat de AI zelf antwoordt, wordt niet vertaald. ChatWidget is een clientonderdeel (useSiteT()); de layout
// (server) vertaalt deze zinnen via <SiteZinnen> en geeft ze als gewone data mee (lib/i18n/site.ts). Puur bestand.
// ---------------------------------------------------------------------------

export const CHAT_TEKSTEN = {
  begroeting: vt("Hoi! 👋 Ik ben de ZekerFlex-assistent. Zoek je werk of personeel, heb je een vraag over uitbetalen of aanmelden? Vraag maar raak — ik antwoord meteen."),
  naSluiten: vt("Het gesprek met onze collega is afgesloten. Heb je nog een vraag? Stel hem gerust: de assistent helpt je meteen verder."),
  geenVoorbeeldChat: vt("Je bekijkt de site nu als voorbeeldaccount (Bekijk als). Daarin kun je niet chatten. Stop Bekijk als in het beheer, of open de site in een privévenster."),
  teVeelBerichten: vt("Je stuurt veel berichten achter elkaar. Wacht even en probeer het dan opnieuw."),
  nietBereikbaar: vt("De assistent is even niet bereikbaar. Probeer het zo opnieuw."),
  geenAntwoord: vt("Sorry, ik kon geen antwoord ophalen. Probeer het zo nog eens."),
  chatSluiten: vt("Chat sluiten"),
  chatOpenen: vt("Chat openen"),
  assistent: vt("ZekerFlex-assistent"),
  collegaChat: vt("Een collega van ZekerFlex chat nu met je"),
  antwoordtDirect: vt("Antwoordt direct · een collega kan meelezen"),
  chatberichten: vt("Chatberichten"),
  nuttig: vt("Nuttig"),
  nietNuttig: vt("Niet nuttig"),
  bedankt: vt("bedankt"),
  opnieuw: vt("Opnieuw"),
  lieverBellen: vt("Liever bellen?"),
  bedoelJe: vt("Bedoel je"),
  belafspraakPlannen: vt("Belafspraak plannen"),
  planAfspraakTitel: vt("Plan een belafspraak of demo"),
  vraagPlaceholder: vt("Stel je vraag…"),
  vraagLabel: vt("Stel je vraag"),
  versturen: vt("Versturen"),
  // het afsprakenpaneel
  planAfspraak: vt("Plan een afspraak"),
  sluiten: vt("sluiten"),
  belMijTerug: vt("Bel mij terug"),
  demoOnline: vt("Demo (online)"),
  naam: vt("Je naam"),
  email: vt("E-mail"),
  telefoonBellen: vt("Telefoonnummer (voor de belafspraak)"),
  telefoonOptioneel: vt("Telefoon (optioneel)"),
  datum: vt("Datum"),
  kiesDag: vt("Kies een dag…"),
  tijd: vt("Tijd"),
  tijdKies: vt("Tijd…"),
  onderwerp: vt("Waar gaat het over? (optioneel)"),
  akkoord: vt("Ik ga ermee akkoord dat ZekerFlex contact met me opneemt over deze afspraak."),
  bezig: vt("Bezig…"),
  planBelafspraak: vt("Plan belafspraak"),
  planDemo: vt("Plan demo"),
  vulAllesIn: vt("Vul je naam, e-mail, datum, tijd en akkoord in."),
  telefoonNodig: vt("Voor een belafspraak hebben we je telefoonnummer nodig."),
  afspraakMislukt: vt("Het lukte niet om de afspraak vast te leggen. Probeer het zo nog eens."),
  verbindingWeg: vt("De verbinding viel weg. Probeer het zo nog eens."),
  belafspraakGenoteerd: vt("Belafspraak genoteerd voor {wanneer}. Je krijgt een bevestiging per e-mail met een knop om hem in je agenda te zetten."),
  demoGenoteerd: vt("Demo genoteerd voor {wanneer}. Je krijgt een bevestiging per e-mail met een knop om hem in je agenda te zetten."),
} as const;

/** De snelle vragen onder de begroeting (worden bij een klik zelf als vraag verstuurd). */
export const CHAT_SUGGESTIES = [
  vt("Ik zoek werk"),
  vt("Ik zoek personeel"),
  vt("Hoe snel word ik uitbetaald?"),
  vt("Kan ik zonder KVK werken?"),
  vt("Wat kost ZekerFlex voor bedrijven?"),
] as const;

/** De herkenning tijdens het typen: het woord in de vraag (Nederlandse trefwoorden), de knop en de vraag die hij verstuurt. */
export const CHAT_INTENTS: readonly { re: RegExp; label: string; ask: string }[] = [
  { re: /uitbetaal|betaald|geld|wanneer.*betaal|loon/i, label: vt("Uitbetaling"), ask: vt("Hoe snel word ik uitbetaald?") },
  { re: /prijs|kost|tarief|fee|commissie|abonnement/i, label: vt("Prijzen"), ask: vt("Wat kost ZekerFlex?") },
  { re: /\bdba\b|schijnzelfstand|modelovereenkomst/i, label: vt("Wet DBA"), ask: vt("Hoe zit het met de Wet DBA?") },
  { re: /aanmeld|registr|account|begin|inschrijv|flexwerker|zzp|uitzend/i, label: vt("Aanmelden"), ask: vt("Hoe meld ik me aan?") },
  { re: /match|klus|shift|vind.*werk|dienst/i, label: vt("Matching & klussen"), ask: vt("Hoe werkt matching?") },
  { re: /btw|kvk|factuur|facturatie|kleineondernemers|kor/i, label: vt("Btw & facturatie"), ask: vt("Heb ik een btw-nummer nodig?") },
  { re: /veilig|privacy|gegevens|avg|data/i, label: vt("Privacy & veiligheid"), ask: vt("Is mijn data veilig?") },
  { re: /contact|hulp|bereik|mail|telefoon/i, label: vt("Contact"), ask: vt("Hoe kan ik contact opnemen?") },
  { re: /uren|inchecken|uitchecken/i, label: vt("Uren & inchecken"), ask: vt("Hoe vul ik mijn uren in?") },
];

/** Alle zinnen van de chat bij elkaar, voor <SiteZinnen> in de layout. */
export const CHAT_ZINNEN: readonly string[] = [
  ...Object.values(CHAT_TEKSTEN),
  ...CHAT_SUGGESTIES,
  ...CHAT_INTENTS.flatMap((i) => [i.label, i.ask]),
  // de dagen en maanden in de keuzelijst van de afspraak
  ...DEMO_DATUM_ZINNEN,
];
