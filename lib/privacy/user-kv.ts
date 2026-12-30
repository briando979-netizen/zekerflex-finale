import { prisma } from "@/lib/prisma";

// ---------------------------------------------------------------------------
// Persoonsgegevens in de KeyValueStore (agenda, ritten, chatinstellingen,
// contacten, AI-geheugen, …). Veel modules bewaren per gebruiker een JSON-blok
// onder een sleutel met de userId erin; die vallen buiten de Prisma-modellen
// en dus buiten export.ts en anonymize.ts. Dit bestand dekt ze af:
//   - inzage (art. 15/20): elke rij waarvan de sleutel de userId bevat, met
//     inloggegevens en geheimen afgeschermd;
//   - verwijdering (art. 17): een vaste lijst sleutels zonder bewaarplicht.
//     Bewust een lijst en geen "alles met je userId": fiscale gegevens,
//     contracten en geldzaken (fiscal:, uitzend-contracts:, factoring-terms:,
//     advance-request:, bank-…) vallen onder een wettelijke bewaartermijn.
//     Sleutels die van een organisatie zijn en niet van één gebruiker staan hier
//     bewust niet (bijv. afspraken: met de klanten van een bedrijf, lib/afspraken):
//     die gaan weg met de organisatie, niet met één account (register: lib/privacy/org-kv.ts, wissen: org-wissen.ts).
// ---------------------------------------------------------------------------

/** Sleutels (prefix + userId) die bij een verwijderverzoek direct weg mogen. */
export const ERASABLE_KV_PREFIXES = [
  // "Herinner me hieraan" op een chatbericht: welk bericht en wanneer (lib/messaging/herinnering.ts, chat-herinnering:<userId>:<berichtId>)
  "chat-herinnering:",
  // de toestemming van een ouder of voogd voor een jongere onder de 16, met naam en mailadres (lib/jongeren/vlag.ts, jongeren-ouder:<userId>)
  "jongeren-ouder:",
  // de bedrijven die een sales partner registreerde, met de contactgegevens (lib/sales-partners/store.ts, salespartner:<userId>)
  "salespartner:",
  // de berichten op je eigen werknummer (lib/telefoon-berichten/sleutel.ts, telefoon:berichten:<userId>:<lijn>)
  "telefoon:berichten:",
  // de verwijzing van een medewerker naar de horecazaak waar hij werkt (lib/horeca-personeel/store.ts, horeca:medewerker:<userId>)
  "horeca:medewerker:",
  "agenda:",
  // apparaatcodes van de iPhone-app (lib/notifications/push/apns.ts)
  "apns:",
  // het moment waarvoor sessies zijn ingetrokken na een wachtwoordherstel (lib/auth/sessie-intrekken.ts)
  "sessie-vanaf:",
  "agenda-ref:",
  "agenda-mail-state:",
  "agenda-mail-scan:",
  "auth-2fa:",
  // de eenmalige melding "uitzendovereenkomst bijgewerkt" (lib/agreements/uitzend-melding.ts)
  "uitzend-v2-melding:",
  // de eenmalige melding "kies je branches" aan werkers van 6 tot 9 november (lib/onboarding/branches-melding.ts)
  "branches-melding:",
  // de eenmalige mail "je ID-controle werkt weer" (16 dec 2026, lib/onboarding/id-herstel-melding.ts)
  "id-herstel-melding:",
  // de eenmalige herinnering "maak je account af" aan iedereen die nog niet klaar is (27 dec 2026, lib/onboarding/afmaak-ronde.ts)
  "afmaak-ronde:",
  // de eenmalige nieuwsbrief over de aanbrengbonus (16 dec 2026, lib/newsletter/aanbrengbonus-melding.ts)
  "nieuwsbrief-aanbrengbonus:",
  // de eenmalige nieuwsbrief over het verhoogde minimum-uurtarief € 16,50 (19 dec 2026, lib/newsletter/tarief-melding.ts)
  "nieuwsbrief-tarief1650:",
  // de eenmalige tip aan uitzendkrachten over KVK, btw-nummer en KOR (30 dec 2026, lib/newsletter/btw-tip-melding.ts)
  "nieuwsbrief-btwtip:",
  "badge-push:",
  "brain-mem:",
  "chat-bewaard:",
  // de plek van een lopende live locatie in de chat (lib/messaging/store.ts, chat-live:<userId>:<gesprek>:<bericht>)
  "chat-live:",
  // berichten die iemand later wil versturen (lib/messaging/gepland.ts, chat-gepland:<userId>:<id>)
  "chat-gepland:",
  // je status in de chat, 24 uur (lib/messaging/status.ts, chat-status:<userId>); de foto valt onder Upload
  "chat-status:",
  // de eigen AI-gesprekken van een beheerder (lib/mijn-ai/opslag.ts: mijn-ai-lijst:<userId>, mijn-ai:<userId>:<id>)
  "mijn-ai-lijst:",
  "mijn-ai:",
  "chat-prefs:",
  "chat-settings:",
  "chip-lezing:",
  "chip-sessie:",
  "companion:ctx:",
  "contacts:",
  // de live reeks van de selfies tijdens de ID-scan, alleen getallen (lib/kyc/gezicht/reeks-opslag.ts)
  "gezicht-live:",
  // hoe vaak een werker zelf opnieuw een selfie maakte voor de ID-controle, alleen een getal (lib/kyc/gezicht/herkansing.ts)
  "id-selfie-opnieuw:",
  // een KVK-controle die wacht op tegoed bij KVKBase (lib/kvk/tegoed-opslag.ts): het nummer en wanneer opnieuw
  "kvk-wacht:werker:",
  // het nummer waar de herkansing op opgaf (lib/kvk/tegoed-opslag.ts)
  "kvk-opgegeven:werker:",
  // een KVK-controle die de beheerder met de hand deed (lib/kvk/handmatig-server.ts): nummer, zijn naam en zijn reden
  "kvk-handmatig:werker:",
  // de werker vroeg zelf om een KVK-controle met de hand (lib/kvk/verzoek-server.ts): nummer, reden en tijdstip
  "kvk-verzoek:werker:",
  "id-overdracht:",
  "id-overdracht-merk:",
  "id-overdracht-ander:",
  "iban-wijziging:",
  "klus-concept:",
  "mail-tools:",
  "mailbox-connection:",
  "mailbox-sent:",
  "mrz-lezing:",
  // het eigen wifi-wachtwoord (lib/netwerk/store.ts, netwerk-wifi-ww:<userId>; 16 nov: ontbrak bij wissen en export)
  "netwerk-wifi-ww:",
  "nfc-fob-user:",
  "spoed-uit:",
  "spoed-wacht:",
  "notif-dismissed:",
  "onboarding-reminder:",
  "os:",
  "passkey-toevoegen:",
  "passport:public:",
  "prefs:",
  "profile-user:",
  "ritten:",
  "ritten-eigen:",
  "user-birthday:",
  "verdiendoel:",
  "volgt:",
  // opleidingsniveau en studierichting uit "Wie ben jij?" (lib/onboarding/wie-ben-jij-opslag.ts)
  "werker-opleiding:",
  "werker-bekend-via:",
  "wa-chat:",
  "wa-contacts:",
  "wa-msgs:",
  "werker-agenda:",
  "werker-agenda-taal:",
  // de branches die een werker bij de start koos (lib/worker/branche-store.ts)
  "werker-branches:",
  "werker-zoeklocatie:",
  // werkervaring (lib/werker/ervaring-store.ts) en de eenmalige melding "ID geverifieerd" (lib/onboarding/id-geverifieerd.ts)
  "werker-ervaring:",
  "werker-id-melding:",
  // de mail "aanmelding compleet" (lib/onboarding/aanmelding-compleet.ts): open en gemeld
  "werker-aanmelding:",
  "werker-taal:",
  // 12 nov (tests/kv-avg-bewaker.test.ts, besluit 86): per gebruiker en zonder bewaarplicht.
  // de teller van de profielherinnering (lib/notifications/worker-push.ts)
  "push-profile:",
  // welk ZekerFlex-mailadres bij de gebruiker hoort (lib/mail/zf-accounts.ts)
  "zfmail:user:",
  // de bedrijven die iemand voorstelde via "Introduceer een bedrijf" (lib/introducties/kv.ts, introducties:<userId>); de lead
  // zelf is een sales-lead en volgt de regels van sales (onderdrukken, verwijderen)
  "introducties:",
  // de community (22 nov 2026, lib/community/store.ts): daggrens, losse foto's en eigen berichten, en een uitsluiting door
  // beheer. De berichten zelf staan onder het onderwerp; die wist en toont lib/community/avg.ts (anonymize.ts, export.ts)
  "community-gebruiker:",
  "community-uitsluiting:",
  // welke klussen een werker opende, zodat hij één keer meetelt bij "N werkers bekeken" (lib/shifts/bekeken.ts,
  // klus-bekeken:<userId>:<shiftId>); het aantal per klus (klus-bekeken-n:) zegt niet wie en blijft staan
  "klus-bekeken:",
  // de lijst persoonlijke uitnodigingen van een werker (9 dec 2026, lib/uitnodigingen/store.ts, klus-uitnodiging:werker:<userId>);
  // de records zelf staan per klus met de werker achteraan (ERASABLE_KV_ACHTERAAN hieronder)
  "klus-uitnodiging:werker:",
  // de keuze "reactie automatisch intrekken" per klus (9 dec 2026, lib/shifts/auto-intrekken.ts, reactie-intrekken:<userId>:<shiftId>)
  "reactie-intrekken:",
  // welke soorten pushmeldingen een werker uit zette (9 dec 2026, lib/notifications/push-voorkeur.ts, push-voorkeur:<userId>)
  "push-voorkeur:",
  // de bedrijven die een werker aanbracht voor de aanbrengbonus (10 dec 2026, lib/rewards/aanbrengbonus-server.ts,
  // aanbreng:<userId>:<tenantId>); een uitbetaling staat daarnaast in het auditlog (bewaarplicht), niet alleen hier
  "aanbreng:",
  // de machtiging om te factureren die een werker introk of opnieuw gaf (16 dec 2026, lib/machtiging/store.ts, machtiging:<userId>);
  // het moment van intrekken en opnieuw geven staat daarnaast in het auditlog (bewaarplicht)
  "machtiging:",
] as const;

/**
 * Voorvoegsels waar de gebruiker ACHTERAAN de sleutel staat: "<voorvoegsel>…:<userId>" (13 nov 2026, besluit 86). Nu de
 * eenmalige pushmarkeringen push-sent:<kanaal>:<klus>:<werker> (lib/notifications/push-eenmalig.ts) en
 * push-sent:geo:<klus>:<werker> (geo-push): alleen een tijd, maar de werker-id in de sleutel is een gegeven per persoon.
 * De inzage vindt ze al (exportUserKv: de userId als los segment); bij het wissen gaan ze mee via erasableKvWhere.
 * Sinds 28 nov ook belgie-dimona:<klus>:<werker> (lib/belgie/klus.ts): het Dimona-bevestigingsnummer dat een Belgisch bedrijf
 * bij een werker invulde (nooit een rijksregisternummer).
 * Sinds 9 dec ook klus-uitnodiging:klus:<klus>:<werker> (lib/uitnodigingen/store.ts): een persoonlijke uitnodiging van een
 * bedrijf voor een klus, met de status (open, gereageerd, afgewezen, ingetrokken).
 * Sinds 9 dec ook zaak:<id>:<gebruiker> (lib/zaken/store.ts): een zaak van de klantenservice met het onderwerp van de vraag,
 * de meting, het oordeel en het cijfer van de klant; en cadeaubon:<kwartaal>:<werker> (lib/rewards/cadeaubon.ts): de
 * toegekende bon met de code.
 * Sinds 21 dec ook vacature-reactie:<vacature>:<werker> (lib/vacatures/opslag.ts): de reactie van een werker op een vacature, met
 * zijn naam (voornaam en eerste letter), woonplaats en motivatie. Let op: het bedrag per reactie staat alleen hier; het automatisch
 * factureren (een latere stap) moet de factuurregel dus zelf bewaren (bewaarplicht) voordat een werker zijn account wist.
 */
export const ERASABLE_KV_ACHTERAAN = ["push-sent:", "belgie-dimona:", "klus-uitnodiging:klus:", "zaak:", "cadeaubon:", "vacature-reactie:"] as const;

type KvWaar =
  | { key: { startsWith: string } }
  | { key: { equals: string } }
  | { AND: [{ key: { startsWith: string } }, { key: { endsWith: string } }] };

/**
 * Hele waarde afschermen: dit zijn (versleutelde) inloggegevens, en interne beheernotities (kvk-handmatig:, 22 nov 2026: de
 * naam van de beheerder en zijn reden horen niet in de export aan de gebruiker; die rij wordt wel gewist met het account).
 */
const SECRET_KEY_PREFIXES = ["auth-2fa:", "mailbox-connection:", "kvk-handmatig:"];
/** Woorden in een veldnaam (camelCase/snake_case) die op een geheim wijzen, op welke diepte ook. */
const SECRET_WORDS = new Set(["password", "passwd", "pwd", "secret", "token", "sealed", "cipher", "ciphertext", "totp", "otp", "hash", "pin", "privatekey", "apikey", "ssh", "credentials"]);
const HIDDEN = "[afgeschermd]";

/** "smtpPassword", "access_token", "apiKey", "bsnHash" → geheim; "passport", "footprint" niet. */
export function isSecretField(name: string): boolean {
  const words = name
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  return words.some((w, i) => SECRET_WORDS.has(w) || SECRET_WORDS.has(w + (words[i + 1] ?? "")));
}

export function redactSecrets(value: unknown, depth = 0): unknown {
  if (depth > 12) return HIDDEN;
  if (Array.isArray(value)) return value.map((v) => redactSecrets(v, depth + 1));
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = isSecretField(k) ? HIDDEN : redactSecrets(v, depth + 1);
    }
    return out;
  }
  return value;
}

/** Of deze sleutel bij deze gebruiker hoort (userId als los segment, niet als deel van een ander id). */
export function keyBelongsTo(key: string, userId: string): boolean {
  return key.split(":").includes(userId);
}

export async function exportUserKv(userId: string): Promise<{ key: string; updatedAt: Date; value: unknown }[]> {
  if (!userId) return [];
  const rows = await prisma.keyValueStore.findMany({
    where: { key: { contains: userId } },
    select: { key: true, value: true, updatedAt: true },
    orderBy: { key: "asc" },
    take: 5000,
  });
  const eigen = rows
    .filter((r) => keyBelongsTo(r.key, userId))
    .map((r) => ({
      key: r.key,
      updatedAt: r.updatedAt,
      value: SECRET_KEY_PREFIXES.some((p) => r.key.startsWith(p)) ? HIDDEN : redactSecrets(r.value),
    }));
  // ZekerFlex Mail staat onder het adres, niet onder de userId (lib/mail/zf-accounts.ts); zonder het wachtwoord.
  // Dynamisch geladen, zodat de mailmodule (TransIP) niet meekomt in alles wat deze lijst gebruikt.
  const mail = await import("@/lib/mail/zf-accounts").then((m) => m.zfMailVoorInzage(userId)).catch(() => null);
  return mail ? [...eigen, { ...mail, value: redactSecrets(mail.value) }] : eigen;
}

/** Prisma-filter voor de sleutels die een verwijderverzoek meteen wist. */
export function erasableKvWhere(userId: string): { OR: KvWaar[] } {
  return {
    OR: [
      ...ERASABLE_KV_PREFIXES.flatMap((p): KvWaar[] => [{ key: { equals: `${p}${userId}` } }, { key: { startsWith: `${p}${userId}:` } }]),
      // de gebruiker achteraan: "push-sent:…:<userId>" (met de dubbele punt ervoor, dus "u1" raakt "u12" niet)
      ...ERASABLE_KV_ACHTERAAN.map((p): KvWaar => ({ AND: [{ key: { startsWith: p } }, { key: { endsWith: `:${userId}` } }] })),
    ],
  };
}
