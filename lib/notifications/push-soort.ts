// ---------------------------------------------------------------------------
// Pushmeldingen per soort (9 dec 2026, ronde 2): een werker zet bij Account → Pushmeldingen soorten meldingen uit.
// Elke push aan een werker heeft een "tag" (data.tag, bv. "geo-<klus>"); het deel vóór het id bepaalt hier de soort.
// Eén centrale, pure tabel: lib/notifications/localized-push.ts filtert ermee, het accountscherm toont de soorten, en
// tests/push-soort.test.ts eist dat elke tag die de code verstuurt hier staat (een soort, of bewust "altijd").
//
// "altijd" = gaat altijd door, ook als de werker iets uit zette: inloggen en account, ID en werkrecht, uitbetaling die
// mislukt of vastzit, een klus die het bedrijf annuleert of verzet, uitgekozen of ingepland worden, chat en bellen, en
// alles wat geen keuze heeft. Een onbekende tag is ook "altijd": liever een melding te veel dan een belangrijke kwijt.
// ---------------------------------------------------------------------------

/** De soorten die een werker kan uitzetten, in de volgorde van het scherm. */
export const PUSH_SOORTEN = ["nieuweKlussen", "gevolgdeBedrijven", "nietUitgekozen", "vervanging", "uren", "herinneringen"] as const;
export type PushSoort = (typeof PUSH_SOORTEN)[number];
export type PushSoortOfAltijd = PushSoort | "altijd";

export function isPushSoort(v: unknown): v is PushSoort {
  return typeof v === "string" && (PUSH_SOORTEN as readonly string[]).includes(v);
}

/**
 * Voorvoegsel van de tag → soort. Ook de tags van pushes aan bedrijven en beheer staan erin (als "altijd"): die gaan
 * niet langs het filter (sendUserPush), maar zo blijft de lijst volledig en ziet de test een nieuwe tag meteen.
 */
export const PUSH_TAG_SOORT = {
  // ── nieuwe klussen ──
  geo: "nieuweKlussen", // klus in de buurt (lib/notifications/geo-push.ts)
  alert: "nieuweKlussen", // eigen zoekopdracht (lib/matching/job-alerts.ts)
  spoed: "nieuweKlussen", // stand-by en spoedoproep (lib/matching/standby.ts, lib/spoed/oproep.ts); sms staat apart (SpoedKanaalToggle)
  // ── klussen van bedrijven die je volgt ──
  volg: "gevolgdeBedrijven", // lib/worker/follows.ts
  // ── niet uitgekozen ──
  declined: "nietUitgekozen", // het bedrijf koos iemand anders (lib/notifications/worker-push.ts)
  notchosen: "nietUitgekozen", // de klus begon zonder keuze (lib/offers/expire.ts)
  // ── vervanging en reservebank ──
  reserve: "vervanging", // op de reservebank gezet, plek vrij, vervanger gezocht (lib/reservebank/store.ts)
  // ── gewerkte uren afhandelen ──
  end: "uren", // dienst zit erop, dien je uren in
  uren: "uren", // herinnering uren invullen (lib/autopilot/actions.ts); de mijlpaal "uren-<jaar>" is type ADMIN = altijd
  goedgekeurd: "uren",
  controle: "uren",
  uitspraak: "uren",
  correctie: "uren",
  uitbetaald: "uren",
  // ── klusherinneringen ──
  day: "herinneringen",
  soon: "herinneringen",
  start: "herinneringen",
  laat: "herinneringen", // nog niet ingecheckt (lib/notifications/afhandel-ronde.ts)
  "afzeg-bijna": "herinneringen", // nog ±6 uur kosteloos afzeggen (lib/shifts/afzeg-seintje.ts)

  // ── altijd: veiligheid, account, geld en wijzigingen aan je eigen klus ──
  tijd: "altijd", // het bedrijf verzette je klus
  geannuleerd: "altijd", // het bedrijf annuleerde je klus
  "naar-huis": "altijd", // het bedrijf stuurde je eerder naar huis (uren en geld, lib/timesheets/naar-huis.ts)
  selected: "altijd", // je bent uitgekozen
  vervanging: "altijd", // jij neemt een klus over (lib/replacements/reassign.ts)
  noshow: "altijd",
  claim: "altijd",
  tegenbod: "altijd", // het bedrijf paste je tegenbod aan of trok het in
  verified: "altijd", // het bedrijf is gecontroleerd, je reactie kan bevestigd worden
  uitnodiging: "altijd", // persoonlijke uitnodiging van een bedrijf
  "auto-ingetrokken": "altijd", // je eigen instelling "reactie automatisch intrekken"
  "uitbetaling-mislukt": "altijd",
  "payout-incomplete": "altijd",
  "payout-bedrijf": "altijd",
  "id-afgewezen": "altijd",
  "id-geverifieerd": "altijd",
  "kvk-goedgekeurd": "altijd", // de KVK-controle is met de hand goedgekeurd (lib/kvk/goedgekeurd-melding.ts)
  werkrecht: "altijd",
  "doc-verloopt": "altijd",
  "uitzend-v2": "altijd",
  "onboarding-reminder": "altijd",
  "profile-nudge": "altijd",
  "branches-melding": "altijd",
  "zf-test": "altijd",
  call: "altijd",
  thread: "altijd",
  herinnering: "altijd", // "Herinner me hieraan" op een chatbericht: zelf gevraagd (lib/messaging/herinnering.ts)
  afspraak: "altijd",
  telefoonlijn: "altijd",
  welkom: "altijd",
  favoriet: "altijd", // een bedrijf zette je bij zijn favorieten
  badge: "altijd",
  beoordeling: "altijd",
  btw: "altijd",
  kor: "altijd",
  spreiding: "altijd",
  // pushes aan bedrijven en beheer (sendUserPush, niet gefilterd)
  approve: "altijd",
  dagrapport: "altijd",
  unfilled: "altijd",
  factuur: "altijd",
  ingecheckt: "altijd",
  reactie: "altijd",
  vacature: "altijd", // een werker reageerde op een vacature van het bedrijf (lib/vacatures/melding.ts)
  niemand: "altijd",
  "geen-werker": "altijd", // tegoed omdat er voor de eerste klus niemand is gevonden (lib/garantie/geen-werker-db.ts)
  beoordeel: "altijd",
  morgen: "altijd",
  "bedrijf-gecontroleerd": "altijd",
  toegang: "altijd",
  genomen: "altijd", // een werker nam de klus (lib/notifications/employer-push.ts)
  afgezegd: "altijd", // een werker zegde af (app/api/me/assignments/[assignmentId]/cancel/route.ts)
  ziek: "altijd", // ziekmelding van een uitzendkracht (lib/uitzend/ziekmelding.ts)
  "vaste-schil": "altijd", // lib/pools/vaste-schil.ts
  "rooster-conflict": "altijd", // lib/rooster/uitvoeren.ts
  bank: "altijd", // lib/bank/notify.ts
  aanbrengbonus: "altijd", // je verdiende de aanbrengbonus (lib/rewards/aanbrengbonus-server.ts): geld dat je toekomt
  // beheer
  ops: "altijd",
  bouwer: "altijd",
  "kvk-verzoek": "altijd",
  social: "altijd", // ook social-reacties-… (lib/social)
  video: "altijd",
  gesprek: "altijd", // sollicitatiegesprek over een half uur (lib/sollicitaties/herinnering.ts)
} as const satisfies Record<string, PushSoortOfAltijd>;

const VOORVOEGSELS = Object.keys(PUSH_TAG_SOORT).sort((a, b) => b.length - a.length);

/** Het voorvoegsel van een tag zoals de tabel het kent ("uitbetaling-mislukt-p1" → "uitbetaling-mislukt"), of null. */
export function tagVoorvoegsel(tag: string): string | null {
  for (const v of VOORVOEGSELS) if (tag === v || tag.startsWith(`${v}-`)) return v;
  return null;
}

/** De soort van een push uit zijn data. Zonder tag, met type ADMIN (mijlpalen) of met een onbekende tag: "altijd". */
export function pushSoortVan(data: { tag?: string; type?: string } | undefined): PushSoortOfAltijd {
  const tag = data?.tag;
  if (!tag || data?.type === "ADMIN") return "altijd";
  const v = tagVoorvoegsel(tag);
  return v ? PUSH_TAG_SOORT[v as keyof typeof PUSH_TAG_SOORT] : "altijd";
}

/** Wat een werker bewaart: per soort aan (true) of uit (false). Ontbreekt een soort, dan staat hij aan. */
export type PushVoorkeuren = Partial<Record<PushSoort, boolean>>;

/** Alleen geldige soorten met een echte aan/uit; de rest valt weg. */
export function schoonVoorkeuren(v: unknown): PushVoorkeuren {
  const uit: PushVoorkeuren = {};
  if (!v || typeof v !== "object") return uit;
  for (const [k, w] of Object.entries(v as Record<string, unknown>)) if (isPushSoort(k) && typeof w === "boolean") uit[k] = w;
  return uit;
}

/** Mag deze soort naar deze werker? "altijd" altijd; anders alleen als hij hem niet uit zette. */
export function soortAan(voorkeuren: PushVoorkeuren | null | undefined, soort: PushSoortOfAltijd): boolean {
  return soort === "altijd" || voorkeuren?.[soort] !== false;
}
