import { vt } from "@/lib/i18n/site";
import { getSiteT } from "@/lib/i18n/server";
import type { Metadata } from "next";
import { Fragment, type ReactNode } from "react";
import { zichtbareSecties } from "@/lib/ontwerp/vaste-paginas";
import { getPaginaIndeling } from "@/lib/ontwerp/vaste-paginas-store";
import Link from "next/link";
import { Section, SectionHead } from "@/components/marketing/primitives";
import { FotoKolom, HeroMetFoto } from "@/components/marketing/HeroMetFoto";
import { paginaFoto } from "@/lib/marketing/fotos";
import { canonical, CONTACTS, GOOGLE_PROFIEL, SITE } from "@/lib/seo";
import { COMMUNITY_URL } from "@/lib/hulp/hulpjes";
import { BEDRIJF } from "@/lib/marketing/bedrijfsgegevens";

const TITLE = "Contact — ZekerFlex";
const DESCRIPTION =
  "Neem contact op met ZekerFlex: algemene vragen, support, sales, partners/API-toegang, privacy, beveiliging of pers. Of vraag direct een demo aan.";

export const metadata: Metadata = {
  // de merknaam staat al in TITLE: absoluut, anders zet de sjabloon er nog eens " · ZekerFlex" achter (29 nov 2026)
  title: { absolute: TITLE },
  description: DESCRIPTION,
  ...canonical("/contact", { title: TITLE, description: DESCRIPTION }),
};

const CHANNELS: { label: string; email: string; body: string }[] = [
  { label: vt("Algemeen"), email: CONTACTS.general, body: vt("Voor alle vragen die nergens anders onder vallen.") },
  { label: vt("Support"), email: CONTACTS.support, body: vt("Al een account? Vragen over je dienst, uitbetaling of verificatie.") },
  { label: vt("Sales"), email: CONTACTS.sales, body: vt("Personeel inhuren, een demo plannen of een offerte op maat.") },
  { label: vt("Partners & API"), email: CONTACTS.partners, body: vt("Een integratie bouwen op onze publieke API, of een API-sleutel aanvragen.") },
  { label: vt("Privacy"), email: CONTACTS.privacy, body: vt("Vragen over je gegevens, een verzoek tot inzage of verwijdering.") },
  { label: vt("Beveiliging"), email: CONTACTS.security, body: vt("Een kwetsbaarheid melden of een beveiligingsvraag.") },
  { label: vt("Pers"), email: CONTACTS.pers, body: vt("Persvragen en mediaverzoeken.") },
  { label: vt("Werken bij ons"), email: CONTACTS.werkenbij, body: vt("Open sollicitatie — zie ook /over-ons.") },
];

export default async function ContactPage() {
  const tx = await getSiteT();
  // de onderdelen onder de kop: volgorde en zichtbaarheid uit de Site-ontwerper (Pagina's); zonder eigen indeling exact de standaard
  const onderdelen: Record<string, ReactNode> = {
    email: (
      <Section tone="paper">
        <SectionHead eyebrow={tx("E-mail")} title={tx("Kies het juiste onderwerp")} />
        <div className="mt-10 grid gap-5 sm:grid-cols-2">
          {CHANNELS.map((c) => (
            <div key={c.email} className="card p-5">
              <h3 className="font-display text-base font-semibold text-ink">{tx(c.label)}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-neutralx-600">{tx(c.body)}</p>
              <a href={`mailto:${c.email}`} className="mt-3 inline-block text-sm font-semibold text-brand-700 hover:underline">
                {c.email}
              </a>
            </div>
          ))}
        </div>
      </Section>
    ),
    direct: (
      <Section tone="soft">
        <SectionHead
          eyebrow={tx("Liever direct praten")}
          title={tx("Plan een demo of dien een klacht in")}
          intro={tx("Voor werkgevers die willen zien hoe het platform werkt, of voor een formele klacht, hebben we een directe route.")}
        />
        <div className="mt-8 flex flex-wrap gap-4">
          <a href={SITE.phoneHref} className="btn-primary">
            📞 {tx("Bel ons: {nummer}", { nummer: SITE.phone })}
          </a>
          <Link href="/demo" className="btn-ghost">
            {tx("Vraag een demo aan")}
          </Link>
          <a href={`mailto:${CONTACTS.klachten}`} className="btn-ghost">
            {tx("Klacht indienen ({mail})", { mail: CONTACTS.klachten })}
          </a>
          <Link href={COMMUNITY_URL} className="btn-ghost">
            {tx("Praat mee in de ZekerFlex community")}
          </Link>
        </div>
      </Section>
    ),
    google: (
      <Section tone="paper">
        <SectionHead
          eyebrow={tx("Op Google")}
          title={tx("Al met ZekerFlex gewerkt?")}
          intro={tx("Vertel op Google hoe het ging. Je review helpt andere bedrijven en flexkrachten om ons te vinden, ook als er iets beter kan.")}
        />
        <div className="mt-8 flex flex-wrap gap-4">
          <a href={GOOGLE_PROFIEL.review} target="_blank" rel="noopener noreferrer" className="btn-primary">
            {tx("Schrijf een review op Google")}
          </a>
          <a href={GOOGLE_PROFIEL.kaart} target="_blank" rel="noopener noreferrer" className="btn-ghost">
            {tx("Bekijk ons op Google Maps")}
          </a>
        </div>
      </Section>
    ),
  };
  const zichtbaar = zichtbareSecties("contact", await getPaginaIndeling("contact"));
  return (
    <>
      <div className="hero-ink text-white">
      <div className="shell grid items-center gap-10 py-20 md:py-24 lg:grid-cols-[1.15fr_0.85fr]">
        <div>
          <p className="eyebrow text-brand-mint">{tx("Contact")}</p>
          <h1 className="mt-4 max-w-2xl text-balance font-display text-4xl font-bold leading-tight md:text-5xl">
            {tx("Waar kunnen we mee helpen?")}
          </h1>
          <p className="mt-6 max-w-xl text-lg text-white/70">
            {tx("{naam} is een bedrijf van {bedrijf}. Hieronder het juiste adres per onderwerp — zo komt je vraag meteen bij de juiste persoon terecht.", { naam: SITE.name, bedrijf: "Zekerflex, Inc. (Delaware, VS)" })}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <a
              href={SITE.phoneHref}
              className="inline-flex items-center gap-2.5 rounded-full bg-brand-mint px-6 py-3.5 font-display text-lg font-bold text-ink shadow-lift transition hover:brightness-95"
            >
              <span aria-hidden>📞</span> {SITE.phone}
            </a>
            <span className="text-sm text-white/60">{tx("Neem contact op — onze assistent neemt 24/7 op.")}</span>
          </div>
        </div>
        <FotoKolom foto={paginaFoto("contact")} />
        </div>
      </div>

      {zichtbaar.map((id) => (
        <Fragment key={id}>{onderdelen[id]}</Fragment>
      ))}

      {/* De officiële bedrijfsgegevens (25 dec 2026: uit de voettekst hierheen, eigenaar "zelfde als Temper"). Het KvK-nummer
          moet op de site te vinden zijn, dus dit blok staat er altijd en valt niet uit te zetten in de Site-ontwerper.
          Bewust zonder woonadres: alleen wat in de openbare registers staat (lib/marketing/bedrijfsgegevens.ts). */}
      <Section tone="soft">
        <SectionHead title={tx("Bedrijfsgegevens")} />
        <div className="mt-6 max-w-3xl space-y-2 text-sm leading-relaxed text-neutralx-600">
          <p>
            <span className="font-semibold text-ink">{BEDRIJF.naam}</span>, {BEDRIJF.rechtsvorm} · dossiernummer {BEDRIJF.dossiernummer} bij de Delaware Division of Corporations · officieel adres in Delaware: {BEDRIJF.registeredAgent}, {BEDRIJF.registeredAgentAdres}
          </p>
          <p>
            {tx("In Nederland ingeschreven in het KvK Handelsregister")} · {tx("handelsnaam")} {BEDRIJF.handelsnaam} · {tx("KvK-nummer")} {BEDRIJF.kvk} · {tx("vestigingsnummer")} {BEDRIJF.vestigingsnummer}
          </p>
          <p>
            Zelf controleren? Zoek op dossiernummer {BEDRIJF.dossiernummer} in het{" "}
            <a href={BEDRIJF.registerUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-700 hover:underline">
              {tx("openbare bedrijfsregister van Delaware")}
            </a>
            {tx(", of op KvK-nummer")} {BEDRIJF.kvk}{" "}
            {tx("in het")}{" "}
            <a href={BEDRIJF.kvkUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-700 hover:underline">
              {tx("KvK Handelsregister")}
            </a>
            .
          </p>
        </div>
      </Section>
    </>
  );
}
