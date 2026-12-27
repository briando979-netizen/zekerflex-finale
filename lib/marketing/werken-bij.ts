// ---------------------------------------------------------------------------
// Vacatures van ZekerFlex zelf (26 dec 2026, eigenaar: "maak een vacaturepagina, zo eentje die ook op Indeed staat").
// Dit voedt /werken-bij (het overzicht) en /werken-bij/<slug> (de vacature), inclusief de JobPosting voor Google
// Vacatures. De bedragen komen uit lib/sales-partner.ts (en die uit MODEL_C), zodat de vacature nooit iets anders belooft
// dan het salesdashboard uitbetaalt. Puur bestand (geen database, geen KV): pagina's en tests lezen hetzelfde.
// ---------------------------------------------------------------------------

import { SALES_PARTNER } from "@/lib/sales-partner";
import { vt } from "@/lib/i18n/site";

export interface Vacature {
  slug: string;
  titel: string;
  /** één zin voor het overzicht en de zoekresultaten */
  kort: string;
  /** de werkvorm zoals een werkzoeker hem leest */
  werkvorm: string;
  /** waar het werk is; alleen steden waar ZekerFlex genoeg werkers heeft, anders kan een bedrijf niemand vinden */
  plaatsen: readonly string[];
  /** helemaal vanuit huis (bellen): geen vaste plaats, de JobPosting wordt TELECOMMUTE binnen Nederland */
  thuiswerk?: boolean;
  /** wat je verdient, in gewone woorden */
  beloning: string;
  /** de datum waarop de vacature online kwam (JobPosting datePosted) */
  geplaatst: string;
  watGaJeDoen: readonly string[];
  watBiedenWij: readonly string[];
  watVragenWij: readonly string[];
}

const bedrag = `€ ${SALES_PARTNER.perLeadEur.toFixed(0)}`;

/** De provincie bij een plaats in de vacature (JobPosting addressRegion: Google wil zo veel mogelijk adresvelden). */
export const PROVINCIE: Readonly<Record<string, string>> = { Amsterdam: "Noord-Holland", Rotterdam: "Zuid-Holland" };

export const VACATURE_VERKOPER: Vacature = {
  slug: "verkoper",
  titel: vt("Verkoper (zzp)"),
  kort: vt("Breng zaken die mensen tekortkomen naar ZekerFlex en verdien {bedrag} per bedrijf dat {uren} uur laat werken. Eigen tijden, vanuit huis en langs de deur."),
  werkvorm: vt("Zzp, op commissie"),
  // 22 dec 2026 geteld: alleen in Amsterdam en Rotterdam staan genoeg werkers klaar (memory winststrategie-22dec)
  plaatsen: ["Amsterdam", "Rotterdam"],
  beloning: vt("{bedrag} per aangebracht bedrijf, exclusief btw"),
  geplaatst: "2026-12-26",
  watGaJeDoen: [
    vt("Je zoekt zaken die nu mensen zoeken: horeca, winkels, magazijnen, schoonmaak en evenementen."),
    vt("Je belt of loopt binnen en legt in een halve minuut uit hoe ZekerFlex werkt."),
    vt("Zegt de zaak ja, dan mail je vanuit je salesdashboard de uitnodiging. Het bedrijf staat dan op jouw naam."),
    vt("Je helpt het bedrijf met het plaatsen van de eerste dienst en belt na afloop even na."),
  ],
  watBiedenWij: [
    vt("{bedrag} per bedrijf dat jij aanbracht, eenmalig, zodra dat bedrijf {uren} goedgekeurde uren heeft laten werken."),
    vt("Je bepaalt zelf wanneer en hoeveel je werkt. Geen target en geen vaste uren."),
    vt("Een eigen salesdashboard met de pitch, een belscript, de uitnodiging per mail en per bedrijf de stand."),
    vt("Betaling binnen 14 dagen na je factuur. Geen kosten om te beginnen."),
  ],
  watVragenWij: [
    vt("Je werkt als zzp'er en stuurt aan het eind van de maand zelf je factuur."),
    vt("Je spreekt goed Nederlands en vindt het leuk om te bellen en langs te gaan."),
    vt("Je woont in of bij Amsterdam of Rotterdam, of je kent daar veel ondernemers."),
    vt("Ervaring met verkopen is mooi meegenomen, maar geen eis: je krijgt de pitch en een belscript."),
    vt("Je belooft alleen wat op zekerflex.com staat, en je stuurt geen massamail of ongevraagde berichten."),
  ],
};

// 27 dec 2026 (eigenaar: "zo eentje als salesprofessionals.eu"): dezelfde opdracht, alleen bellen, vanuit heel Nederland.
// Bellen naar zaken in Amsterdam en Rotterdam kan overal vandaan (startuitleg in het belpakket voor verkopers).
export const VACATURE_TELEFONISCH: Vacature = {
  slug: "telefonisch-verkoper",
  titel: vt("Telefonisch verkoper (zzp, vanuit huis)"),
  kort: vt("Bel vanuit huis zaken in Amsterdam en Rotterdam die mensen tekortkomen en verdien {bedrag} per bedrijf dat {uren} uur laat werken. Eigen tijden, geen target."),
  werkvorm: vt("Zzp, op commissie"),
  plaatsen: [],
  thuiswerk: true,
  beloning: vt("{bedrag} per aangebracht bedrijf, exclusief btw"),
  geplaatst: "2026-12-27",
  watGaJeDoen: [
    vt("Je zoekt zaken in Amsterdam en Rotterdam die nu mensen zoeken: vacatures voor bijbanen, een drukke periode, een nieuwe vestiging."),
    vt("Je registreert de zaak in je salesdashboard en belt met de pitch van 30 seconden."),
    vt("Je vraagt naar een echte dienst: welke dag, hoeveel mensen, van hoe laat tot hoe laat. Zegt de zaak ja, dan mail je vanuit je dashboard de uitnodiging."),
    vt("Na de eerste dienst bel je na: is het gelukt en zijn de uren goedgekeurd?"),
  ],
  watBiedenWij: VACATURE_VERKOPER.watBiedenWij,
  watVragenWij: [
    vt("Je werkt als zzp'er en stuurt aan het eind van de maand zelf je factuur."),
    vt("Je spreekt goed Nederlands en vindt het leuk om te bellen."),
    vt("Je hebt een telefoon en een laptop, tablet of telefoon met internet."),
    vt("Ervaring met verkopen is mooi meegenomen, maar geen eis: je krijgt de pitch en een belscript."),
    vt("Je belt alleen bedrijven, nooit particulieren, en geen eenmanszaak die in het Bel-me-niet-register staat. Je belooft alleen wat op zekerflex.com staat."),
  ],
};

export const VACATURES: readonly Vacature[] = [VACATURE_VERKOPER, VACATURE_TELEFONISCH];

/**
 * De dag waarop de vacatureteksten voor het laatst echt veranderden: de lastmod van /werken-bij en de vacatures in de
 * sitemap. Google haalt een pagina sneller opnieuw op als die datum nieuwer is; zet hem dus alleen vooruit bij een echte
 * wijziging van de tekst of de JobPosting, nooit elke dag (dan gelooft Google de datum niet meer).
 */
export const WERKEN_BIJ_GEWIJZIGD = "2026-12-27";

/** Waar je werkt, zoals de vacaturekaart en de feiten bovenaan het laten zien. */
export function vacaturePlaats(v: Vacature): string {
  return v.thuiswerk ? vt("Vanuit huis, heel Nederland") : v.plaatsen.join(" · ");
}

/** De invulling van {bedrag} en {uren} in de vacatureteksten. */
export const VACATURE_WAARDEN = { bedrag, uren: SALES_PARTNER.naGewerkteUren } as const;

/** Zet {bedrag} en {uren} in een Nederlandse vacaturezin (voor de JobPosting, die altijd Nederlands is). */
export function vulVacature(zin: string): string {
  return zin.replace(/\{bedrag\}/g, VACATURE_WAARDEN.bedrag).replace(/\{uren\}/g, String(VACATURE_WAARDEN.uren));
}

export function vacaturePad(v: Vacature): string {
  return `/werken-bij/${v.slug}`;
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

const lijst = (kop: string, regels: readonly string[]) =>
  `<p><strong>${escapeHtml(kop)}</strong></p><ul>${regels.map((r) => `<li>${escapeHtml(vulVacature(r))}</li>`).join("")}</ul>`;

/**
 * schema.org JobPosting: zo komt de vacature in Google Vacatures. Geen baseSalary (er is geen vast loon), wel de
 * commissie als incentiveCompensation. Geen validThrough: de vacature loopt door tot hij uit de lijst gaat.
 */
export function vacatureJsonLd(v: Vacature, siteUrl: string): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: v.titel,
    description:
      `<p>${escapeHtml(vulVacature(v.kort))}</p>` +
      lijst("Wat ga je doen", v.watGaJeDoen) +
      lijst("Wat bieden wij", v.watBiedenWij) +
      lijst("Wat vragen wij", v.watVragenWij),
    datePosted: v.geplaatst,
    employmentType: ["CONTRACTOR", "PART_TIME"],
    hiringOrganization: { "@type": "Organization", name: "ZekerFlex", sameAs: siteUrl, logo: `${siteUrl}/icons/icon-512.png` },
    // vanuit huis: Google wil dan TELECOMMUTE plus het land waar je mag wonen, in plaats van een adres
    ...(v.thuiswerk
      ? { jobLocationType: "TELECOMMUTE", applicantLocationRequirements: { "@type": "Country", name: "NL" } }
      : {
          jobLocation: v.plaatsen.map((plaats) => ({
            "@type": "Place",
            address: {
              "@type": "PostalAddress",
              addressLocality: plaats,
              ...(Object.hasOwn(PROVINCIE, plaats) ? { addressRegion: PROVINCIE[plaats] } : {}),
              addressCountry: "NL",
            },
          })),
        }),
    // de vacature zegt zichtbaar "Ervaring met verkopen is mooi meegenomen, maar geen eis" (zo staat het ook in het belpakket);
    // Google kent daarvoor de waarde "no requirements". Geen educationRequirements: daar zegt de vacature niets over.
    experienceRequirements: "no requirements",
    incentiveCompensation: vulVacature(v.beloning),
    directApply: true,
    url: `${siteUrl}${vacaturePad(v)}`,
    identifier: { "@type": "PropertyValue", name: "ZekerFlex", value: `vacature-${v.slug}` },
  };
}
