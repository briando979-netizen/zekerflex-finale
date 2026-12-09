import { kvGet, kvSet } from "@/lib/storage/kv";
import { nl } from "@/lib/i18n/dictionaries";
import { shopTekstItems } from "@/lib/ontwerp/shop-teksten";
import { vt } from "@/lib/i18n/site";

// ---------------------------------------------------------------------------
// Bewerkbare site-teksten zonder code. Een register van tekst-sleutels met hun
// standaardwaarde; de eigenaar kan ze overschrijven (Admin → Huisstijl →
// Teksten). Overrides staan in de KeyValueStore; leeg of gelijk aan de default
// = geen override (dus exact de oorspronkelijke tekst).
// ---------------------------------------------------------------------------

export interface ContentItem {
  key: string;
  label: string;
  default: string;
  group?: string;
  multiline?: boolean;
}

export const CONTENT_REGISTRY: ContentItem[] = [
  // ─────────────────────────────────────────────────────────── Hero
  { key: "hero.eyebrow", group: "Homepage — hero", label: "Bovenregel", default: vt("Personeel · website · branchesoftware · administratie") },
  { key: "hero.titleLine1", group: "Homepage — hero", label: "Titel regel 1", default: vt("Personeel nodig?") },
  { key: "hero.titleLine2", group: "Homepage — hero", label: "Titel regel 2 (accent)", default: vt("Zeker van je mensen.") },
  {
    key: "hero.lead",
    group: "Homepage — hero",
    label: "Introtekst",
    default:
      vt("Eén plek voor je hele bedrijf: personeel als het druk is, een eigen website, software voor jouw branche en je administratie."),
    multiline: true,
  },
  { key: "hero.ctaPrimary", group: "Homepage — hero", label: "Knop 1 (klus plaatsen)", default: vt("Klus plaatsen") },
  { key: "hero.ctaSecondary", group: "Homepage — hero", label: "Knop 2 (prijzen)", default: vt("Bekijk de prijzen") },

  // ─────────────────────────────────────────────────────────── Trust band
  { key: "trust.label", group: "Homepage — vertrouwensbalk", label: "Label", default: vt("Gebouwd op") },

  // ─────────────────────────────────────────────────────────── Hoe het werkt
  { key: "how.eyebrow", group: "Homepage — hoe het werkt", label: "Bovenregel", default: vt("Hoe het werkt") },
  { key: "how.title", group: "Homepage — hoe het werkt", label: "Titel", default: vt("Van klus tot factuur in drie stappen") },
  { key: "how.lead", group: "Homepage — hoe het werkt", label: "Introtekst", default: vt("Geen mailwisselingen, geen losse facturen en geen gedoe met contracten."), multiline: true },

  // ─────────────────────────────────────────────────────────── Split: bedrijven
  { key: "emp.eyebrow", group: "Homepage — blok bedrijven", label: "Bovenregel", default: vt("Voor bedrijven") },
  { key: "emp.title", group: "Homepage — blok bedrijven", label: "Titel", default: vt("Betrouwbare mensen, precies wanneer je ze nodig hebt.") },
  { key: "emp.body", group: "Homepage — blok bedrijven", label: "Introtekst", default: vt("Zet een klus uit en ZekerFlex regelt de rest: de afspraken, het inchecken, de facturen en de regels."), multiline: true },

  // ─────────────────────────────────────────────────────────── Features
  { key: "feat.eyebrow", group: "Homepage — het platform", label: "Bovenregel", default: vt("Het platform") },
  { key: "feat.title", group: "Homepage — het platform", label: "Titel", default: vt("Alles wat flexibel werk betrouwbaar maakt, in één systeem") },

  // ─────────────────────────────────────────────────────────── Compliance
  { key: "comp.eyebrow", group: "Homepage — compliance", label: "Bovenregel", default: vt("Zeker zit het goed") },
  { key: "comp.title", group: "Homepage — compliance", label: "Titel", default: vt("Binnen de regels werken, zonder gedoe") },
  { key: "comp.lead", group: "Homepage — compliance", label: "Introtekst", default: vt("ZekerFlex controleert doorlopend of een samenwerking binnen de regels blijft, en grijpt in vóór het misgaat."), multiline: true },

  // ─────────────────────────────────────────────────────────── Testimonial
  {
    key: "quote.text",
    group: "Homepage — quote",
    label: "Citaat",
    default:
      // 10 dec 2026: hier stond een verzonnen uitspraak van een klant ("Merel, supermarktketen Amsterdam"). Er zijn nog geen
      // klanten met een uitspraak, dus dit is nu onze eigen belofte, zonder naam van iemand die niet bestaat.
      vt("Jij plaatst de dienst, kiest zelf wie er komt en keurt de uren goed. De factuur staat er daarna vanzelf."),
    multiline: true,
  },
  { key: "quote.author", group: "Homepage — quote", label: "Naam / functie", default: vt("Zo werkt ZekerFlex") },

  // ─────────────────────────────────────────────────────────── FAQ
  { key: "faq.eyebrow", group: "Homepage — veelgestelde vragen", label: "Bovenregel", default: vt("Veelgestelde vragen") },
  { key: "faq.title", group: "Homepage — veelgestelde vragen", label: "Titel", default: vt("Goed om te weten") },

  // ─────────────────────────────────────────────────────────── Slot-CTA
  { key: "cta.title", group: "Homepage — slot-oproep", label: "Titel", default: vt("Zet je eerste klus vandaag uit") },
  { key: "cta.lead", group: "Homepage — slot-oproep", label: "Introtekst", default: vt("Stel je klus zonder account samen en zie meteen wat hij kost. Geen abonnement en geen opstartkosten: je betaalt alleen voor gewerkte uren."), multiline: true },
  { key: "cta.primary", group: "Homepage — slot-oproep", label: "Knop 1", default: vt("Klus plaatsen") },
  { key: "cta.secondary", group: "Homepage — slot-oproep", label: "Knop 2", default: vt("Bekijk de prijzen") },

  // ─────────────────────────────────────────────────────────── Rekentools (/bedrijven)
  // 22 nov 2026: /voor-bedrijven is opgegaan in /bedrijven; zijn rekentools staan daar nu als blok, zijn andere teksten zijn weg
  { key: "tools.eyebrow", group: "Homepage — rekentools", label: "Bovenregel", default: vt("Reken het zelf uit") },
  { key: "tools.title", group: "Homepage — rekentools", label: "Titel", default: vt("Gratis rekentools voor werkgevers") },
  { key: "tools.intro", group: "Homepage — rekentools", label: "Introtekst", default: vt("Zonder account, en alles wordt in je eigen browser berekend.") },

  // ─────────────────────────────────────────────────────────── Voor freelancers (/voor-freelancers)
  { key: "vf.eyebrow", group: "Voor freelancers — hero", label: "Bovenregel", default: vt("Voor freelancers") },
  { key: "vf.title", group: "Voor freelancers — hero", label: "Titel", default: vt("Werk dat bij je past. Geld dat op tijd komt.") },
  { key: "vf.lead", group: "Voor freelancers — hero", label: "Introtekst", default: vt("Jij levert vakmanschap. Wij regelen de match, de overeenkomst, de factuur en de uitbetaling — zodat jij je op je werk kunt richten."), multiline: true },
  { key: "vf.cta1", group: "Voor freelancers — hero", label: "Knop 1", default: vt("Maak je profiel aan") },
  { key: "vf.cta2", group: "Voor freelancers — hero", label: "Knop 2", default: vt("Bekijk de stappen") },
  { key: "vf.got.eyebrow", group: "Voor freelancers — secties", label: "Wat je krijgt: bovenregel", default: vt("Wat je krijgt") },
  { key: "vf.got.title", group: "Voor freelancers — secties", label: "Wat je krijgt: titel", default: vt("Alles geregeld, behalve het werk zelf") },
  { key: "vf.how.eyebrow", group: "Voor freelancers — secties", label: "Zo werkt het: bovenregel", default: vt("Zo werkt het") },
  { key: "vf.how.title", group: "Voor freelancers — secties", label: "Zo werkt het: titel", default: vt("Van aanmelding tot eerste uitbetaling") },
  { key: "vf.faq.eyebrow", group: "Voor freelancers — secties", label: "Vragen: bovenregel", default: vt("Veelgestelde vragen") },
  { key: "vf.faq.title", group: "Voor freelancers — secties", label: "Vragen: titel", default: vt("Goed om te weten") },
  { key: "vf.cta.title", group: "Voor freelancers — slot-oproep", label: "Titel", default: vt("Klaar om aan de slag te gaan?") },
  { key: "vf.cta.body", group: "Voor freelancers — slot-oproep", label: "Tekst", default: vt("Je profiel staat in een paar minuten. Gratis, geen verplichtingen."), multiline: true },
  { key: "vf.cta.primary", group: "Voor freelancers — slot-oproep", label: "Knop 1", default: vt("Profiel aanmaken") },
  { key: "vf.cta.secondary", group: "Voor freelancers — slot-oproep", label: "Knop 2", default: vt("Voor bedrijven") },

  // ─────────────────────────────────────────────────────────── Prijzen (/prijzen)
  // Alleen tekst: de bedragen en de staffel komen uit lib/pricing/tiers.ts en zijn hier niet te wijzigen.
  { key: "pr.eyebrow", group: "Prijzen — hero", label: "Bovenregel", default: vt("Prijzen") },
  { key: "pr.title", group: "Prijzen — hero", label: "Titel", default: vt("Eerlijk en voorspelbaar") },
  { key: "pr.lead", group: "Prijzen — hero", label: "Introtekst", default: vt("Geen abonnement. Je betaalt alleen voor daadwerkelijk gewerkte uren; bij meer uren daalt je platformfee volgens een vaste, vooraf zichtbare staffel."), multiline: true },
  { key: "pr.fl.label", group: "Prijzen — kaarten", label: "Kaart freelancers: bovenregel", default: vt("Freelancers") },
  { key: "pr.fl.sub", group: "Prijzen — kaarten", label: "Kaart freelancers: onder de prijs", default: vt("Voor altijd. Meedoen kost je niets.") },
  { key: "pr.fl.knop", group: "Prijzen — kaarten", label: "Kaart freelancers: knop", default: vt("Profiel aanmaken") },
  { key: "pr.bv.label", group: "Prijzen — kaarten", label: "Kaart bedrijven: bovenregel", default: vt("Bedrijven") },
  { key: "pr.bv.badge", group: "Prijzen — kaarten", label: "Kaart bedrijven: label rechtsboven", default: vt("Populair") },
  { key: "pr.bv.sub", group: "Prijzen — kaarten", label: "Kaart bedrijven: onder de prijs", default: vt("Platformkosten per gewerkt uur. Alleen wanneer er iemand werkt — met staffelkorting bij veel uren."), multiline: true },
  { key: "pr.bv.knop", group: "Prijzen — kaarten", label: "Kaart bedrijven: knop", default: vt("Organisatie aanmelden") },
  { key: "pr.faq.eyebrow", group: "Prijzen — secties", label: "Vragen: bovenregel", default: vt("Veelgestelde vragen") },
  { key: "pr.faq.title", group: "Prijzen — secties", label: "Vragen: titel", default: vt("Over de kosten") },
  { key: "pr.cta.title", group: "Prijzen — slot-oproep", label: "Titel", default: vt("Begin vandaag") },
  { key: "pr.cta.body", group: "Prijzen — slot-oproep", label: "Tekst", default: vt("Aanmelden is gratis en kost een paar minuten. Je zit nergens aan vast."), multiline: true },
  { key: "pr.cta.primary", group: "Prijzen — slot-oproep", label: "Knop 1", default: vt("Account aanmaken") },
  { key: "pr.cta.secondary", group: "Prijzen — slot-oproep", label: "Knop 2", default: vt("Voor bedrijven") },

  // ─────────────────────────────────────────────────────────── Over ons (/over-ons)
  { key: "oo.eyebrow", group: "Over ons — hero", label: "Bovenregel", default: vt("Over ons") },
  { key: "oo.title", group: "Over ons — hero", label: "Titel", default: vt("Flexibel werk hoort eerlijk, snel en zeker te zijn.") },
  {
    key: "oo.verhaal1",
    group: "Over ons — ons verhaal",
    label: "Alinea 1",
    default:
      vt("ZekerFlex is ontstaan uit een simpele frustratie: flexibel werken in Nederland is omslachtig geworden. Zzp'ers wachten weken op hun geld en verdrinken in facturen. Werkgevers puzzelen met bezetting en lopen risico op de Wet DBA. En tussen beide partijen staat een groeiend aantal bemiddelaars die vooral zichzelf bedienen."),
    multiline: true,
  },
  {
    key: "oo.verhaal2",
    group: "Over ons — ons verhaal",
    label: "Alinea 2",
    default:
      vt("Wij bouwen het alternatief: één systeem dat de match maakt, de overeenkomst regelt, de uren verwerkt, de facturen opstelt en de uitbetaling laat kiezen — met de regels vanaf het begin ingebouwd, niet achteraf bedacht."),
    multiline: true,
  },
  {
    key: "oo.verhaal3",
    group: "Over ons — ons verhaal",
    label: "Alinea 3",
    default:
      vt("We bouwen ZekerFlex voor de Nederlandse arbeidsmarkt. Voor hosting, betalingen, e-mail en identiteitscontroles werken we met gespecialiseerde dienstverleners. Onze AI-assistent kan draaien op een eigen modelserver. We leggen in ons privacybeleid uit welke gegevens we gebruiken en met wie we die delen."),
    multiline: true,
  },
  { key: "oo.opr.eyebrow", group: "Over ons — de oprichter", label: "Bovenregel", default: vt("De oprichter") },
  { key: "oo.opr.title", group: "Over ons — de oprichter", label: "Titel", default: vt("Gebouwd door één persoon") },
  {
    key: "oo.opr.tekst",
    group: "Over ons — de oprichter",
    label: "Tweede alinea (de eerste, met de naam, staat vast)",
    default:
      vt("De overtuiging erachter is nuchter: flexibel werk hoort voor iedereen bereikbaar te zijn. Of je nu studeert, er een baan naast hebt, of je leven even anders loopt — je moet er werk bij kunnen pakken dat zich voegt naar jóuw agenda, snel uitbetaalt en je niet opzadelt met rompslomp. Dat is waar ZekerFlex voor is gebouwd: werk dat meebeweegt met je leven, niet andersom."),
    multiline: true,
  },
  { key: "oo.punten.eyebrow", group: "Over ons — secties", label: "Uitgangspunten: bovenregel", default: vt("Waar we voor staan") },
  { key: "oo.punten.title", group: "Over ons — secties", label: "Uitgangspunten: titel", default: vt("Drie uitgangspunten") },
  { key: "oo.werk.eyebrow", group: "Over ons — secties", label: "Werken bij ons: bovenregel", default: vt("Werken bij ons") },
  { key: "oo.werk.title", group: "Over ons — secties", label: "Werken bij ons: titel", default: vt("Bouw mee aan ZekerFlex") },
  {
    key: "oo.werk.intro",
    group: "Over ons — secties",
    label: "Werken bij ons: introtekst",
    default: vt("We hebben niet altijd een vacature openstaan, maar goede mensen zijn altijd welkom. Stuur een open sollicitatie — vertel wat je meebrengt en waar je energie van krijgt."),
    multiline: true,
  },
  { key: "oo.cta.title", group: "Over ons — slot-oproep", label: "Titel", default: vt("Doe mee") },
  { key: "oo.cta.body", group: "Over ons — slot-oproep", label: "Tekst", default: vt("Als freelancer of als werkgever — aanmelden is gratis."), multiline: true },
  { key: "oo.cta.primary", group: "Over ons — slot-oproep", label: "Knop 1", default: vt("Account aanmaken") },
  { key: "oo.cta.secondary", group: "Over ons — slot-oproep", label: "Knop 2", default: vt("Voor bedrijven") },

  // ─────────────────────────────────────────────────────────── Homepage: de lijsten en kaarten
  // Een lijst is één veld met één punt per regel (lijstRegels). De grote cijfers in de cijferbalk
  // (€ 3,50, € 0 …) staan niet in het register: bedragen komen uit lib/pricing/tiers.ts.
  { key: "trust.items", group: "Homepage — vertrouwensbalk", label: "Punten (één per regel)", default: [vt("KVK Handelsregister"), vt("Geverifieerde identiteit (KYC)"), vt("SEPA-uitbetaling"), vt("Wet DBA-monitor")].join("\n"), multiline: true },
  {
    key: "marquee.items",
    group: "Homepage — vertrouwensbalk",
    label: "Lopende band (één per regel)",
    default:
      [vt("Alleen betalen voor gewerkte uren"), vt("Software voor horeca en rijscholen"), vt("Een eigen website op je domein"), vt("Meer Google-reviews"), vt("Gebouwd voor flexibel werk in Nederland"), vt("Modelovereenkomst inbegrepen"), vt("Wet DBA-risicosignalering"), vt("Facturen namens de werker"), vt("Geen tussenpartijen"), vt("Facturen vanzelf na goedkeuring")].join("\n"),
    multiline: true,
  },
  { key: "how.s1.title", group: "Homepage — hoe het werkt", label: "Stap 1: titel", default: vt("Zet je klus uit") },
  { key: "how.s1.body", group: "Homepage — hoe het werkt", label: "Stap 1: tekst", default: vt("Kies de functie, de plek, de tijden, het aantal mensen en het uurtarief. Samenstellen kan zonder account; online zetten doe je met een gratis account."), multiline: true },
  { key: "how.s2.title", group: "Homepage — hoe het werkt", label: "Stap 2: titel", default: vt("Wij zoeken de juiste mensen") },
  { key: "how.s2.body", group: "Homepage — hoe het werkt", label: "Stap 2: tekst", default: vt("Je klus komt bij geverifieerde werkers in de buurt. Wie reageert, zie je op volgorde van reistijd, betrouwbaarheid en ervaring; jij kiest wie je inroostert."), multiline: true },
  { key: "how.s3.title", group: "Homepage — hoe het werkt", label: "Stap 3: titel", default: vt("Keur de uren goed, de factuur volgt") },
  { key: "how.s3.body", group: "Homepage — hoe het werkt", label: "Stap 3: tekst", default: vt("Je mensen checken in op locatie. Na de dienst keur je de uren met één klik goed en maakt ZekerFlex de factuur automatisch aan."), multiline: true },
  { key: "emp.points", group: "Homepage — blok bedrijven", label: "Voordelen (één per regel)", default: [vt("Je klus bij geverifieerde werkers in de buurt; jij kiest wie je inroostert"), vt("Uren goedkeuren met GPS check-in — facturen volgen vanzelf"), vt("Wet DBA-risico's zichtbaar vóór ze een probleem worden"), vt("Alleen betalen bij gebruik: € 3,50 platformkosten per gewerkt uur")].join("\n"), multiline: true },
  { key: "emp.cta", group: "Homepage — blok bedrijven", label: "Knop", default: vt("Plaats een klus") },
  { key: "cijfers.1", group: "Homepage — cijfers", label: "Onder cijfer 1 (€ 3,50)", default: vt("standaard platformkosten per gewerkt uur, lager bij volume") },
  { key: "cijfers.2", group: "Homepage — cijfers", label: "Onder cijfer 2 (€ 0)", default: vt("abonnement en opstartkosten") },
  { key: "cijfers.3", group: "Homepage — cijfers", label: "Onder cijfer 3 (GPS)", default: vt("check-in en urengoedkeuring op locatie") },
  { key: "cijfers.4", group: "Homepage — cijfers", label: "Onder cijfer 4 (1 klik)", default: vt("automatische factuur na goedkeuring") },
  { key: "feat.f1.title", group: "Homepage — het platform", label: "Kaart 1: titel", default: vt("Slimme matching") },
  { key: "feat.f1.body", group: "Homepage — het platform", label: "Kaart 1: tekst", default: vt("Wie reageert, zie je op volgorde van reistijd, beoordelingen en ervaring, niet op wie het eerst klikt."), multiline: true },
  { key: "feat.f2.title", group: "Homepage — het platform", label: "Kaart 2: titel", default: vt("Sjablonen voor vaste klussen") },
  { key: "feat.f2.body", group: "Homepage — het platform", label: "Kaart 2: tekst", default: vt("Een dienst die vaak terugkomt, zet je met een sjabloon in een paar tikken opnieuw uit."), multiline: true },
  { key: "feat.f3.title", group: "Homepage — het platform", label: "Kaart 3: titel", default: vt("Wet DBA-monitor") },
  { key: "feat.f3.body", group: "Homepage — het platform", label: "Kaart 3: tekst", default: vt("Urenconcentratie, opeenvolgende weken en omzetafhankelijkheid worden live bewaakt."), multiline: true },
  { key: "feat.f4.title", group: "Homepage — het platform", label: "Kaart 4: titel", default: vt("Automatische facturatie") },
  { key: "feat.f4.body", group: "Homepage — het platform", label: "Kaart 4: tekst", default: vt("De factuur van de werker en de platformfactuur maken we voor je aan, met de juiste btw."), multiline: true },
  { key: "feat.f5.title", group: "Homepage — het platform", label: "Kaart 5: titel", default: vt("GPS check-in") },
  { key: "feat.f5.body", group: "Homepage — het platform", label: "Kaart 5: tekst", default: vt("Werkers checken in met hun telefoon op de locatie. Checkt iemand ergens anders in, dan opent er vanzelf een dispuut over die uren."), multiline: true },
  { key: "feat.f6.title", group: "Homepage — het platform", label: "Kaart 6: titel", default: vt("Meldingen die kloppen") },
  { key: "feat.f6.body", group: "Homepage — het platform", label: "Kaart 6: tekst", default: vt("Je hoort het als iemand reageert, incheckt of afzegt, en verder niet."), multiline: true },
  { key: "comp.c1.title", group: "Homepage — compliance", label: "Kaart 1: titel", default: vt("Opdrachtsovereenkomst") },
  { key: "comp.c1.body", group: "Homepage — compliance", label: "Kaart 1: tekst", default: vt("ZekerFlex zet afspraken per relatie klaar. De feitelijke werkwijze blijft bepalend voor de beoordeling van de arbeidsrelatie."), multiline: true },
  { key: "comp.c2.title", group: "Homepage — compliance", label: "Kaart 2: titel", default: vt("KVK-validatie") },
  { key: "comp.c2.body", group: "Homepage — compliance", label: "Kaart 2: tekst", default: vt("Inschrijving en btw-nummer worden bij aanmelding gecontroleerd tegen het Handelsregister."), multiline: true },
  { key: "comp.c3.title", group: "Homepage — compliance", label: "Kaart 3: titel", default: vt("Identiteitsverificatie") },
  { key: "comp.c3.body", group: "Homepage — compliance", label: "Kaart 3: tekst", default: vt("Een werker kan pas een dienst bij je aannemen als zijn identiteit is gecontroleerd (KYC)."), multiline: true },
  { key: "comp.c4.title", group: "Homepage — compliance", label: "Kaart 4: titel", default: vt("Auditspoor") },
  { key: "comp.c4.body", group: "Homepage — compliance", label: "Kaart 4: tekst", default: vt("Elke gevoelige handeling wordt onwisbaar vastgelegd en is terug te zien voor beheerders."), multiline: true },
  // de voorpagina van de webshop (/shop): de standaard is de Nederlandse tekst uit het woordenboek (lib/ontwerp/shop-teksten.ts)
  ...shopTekstItems(nl),
];

/** De punten van een lijsttekst (één per regel; lege regels tellen niet). */
export const lijstRegels = (waarde: string) =>
  waarde
    .split("\n")
    .map((r) => r.trim())
    .filter(Boolean);

/** Alle sleutels van één groep-voorvoegsel (bv. "vf." voor /voor-freelancers), voor getContentMap op die pagina. */
export const contentKeys = (prefix: string) => CONTENT_REGISTRY.filter((c) => c.key.startsWith(prefix)).map((c) => c.key);

const KEY = "content:overrides";
type Overrides = Record<string, string>;

function publicValue(key: string, value: string | undefined): string {
  const fallback = defaultFor(key);
  if (!value) return fallback;

  // Older CMS overrides can outlive a copy correction in the registry. Avoid
  // continuing to publish the specific hosting and DBA guarantees we removed.
  if (
    (key === "hero.eyebrow" && /lokaal gehost|100%.*nederland/i.test(value)) ||
    (key === "hero.lead" && /wet dba.?proof|goedgekeurde modelovereenkomst|volledig in nederland gehost/i.test(value)) ||
    // 22 nov 2026: geen belofte dat de beste kandidaat "direct" wordt toegewezen (het bedrijf kiest zelf)
    (key === "how.s2.body" && /direct toegewezen|beste match/i.test(value))
  ) {
    return fallback;
  }

  return value;
}

export async function getContentOverrides(): Promise<Overrides> {
  return (await kvGet<Overrides>(KEY).catch(() => null)) ?? {};
}

const defaultFor = (key: string) => CONTENT_REGISTRY.find((c) => c.key === key)?.default ?? "";

/** Alle geregistreerde teksten met de huidige waarde (override of standaard). */
export async function getContentValues(): Promise<Record<string, string>> {
  const o = await getContentOverrides();
  const out: Record<string, string> = {};
  for (const c of CONTENT_REGISTRY) out[c.key] = publicValue(c.key, o[c.key]);
  return out;
}

/** Alleen de gevraagde sleutels (voor een pagina). */
export async function getContentMap(keys: string[]): Promise<Record<string, string>> {
  const o = await getContentOverrides();
  const out: Record<string, string> = {};
  for (const k of keys) out[k] = publicValue(k, o[k]);
  return out;
}

export async function setContent(key: string, value: string): Promise<void> {
  if (!CONTENT_REGISTRY.some((c) => c.key === key)) return;
  const o = await getContentOverrides();
  const trimmed = value.trim();
  if (!trimmed || trimmed === defaultFor(key)) delete o[key];
  else o[key] = trimmed.slice(0, 2000);
  await kvSet(KEY, o);
}
