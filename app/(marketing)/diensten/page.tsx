import Image from "next/image";
import type { Metadata } from "next";
import Link from "next/link";
import { seoBeschrijving, seoTitel } from "@/lib/seo-tekst";

// Alles van ZekerFlex op één pagina (14 dec 2026, eigenaar: "iedereen weer aparte logo met de originele behouden, alle
// inlogportalen, alles onder ZekerFlex gelinkt"). Elke dienst heeft het ZF-teken met een eigen kleur en pictogram
// (public/merken). Er staat alleen wat echt bestaat, met eerlijk de stand erbij: ZekerFlex Boodschappen is open (sinds 15 dec; tot 16 dec heette hij Zeker Boodschappen); de Shop is open sinds 16 dec;
// ZekerFlex Eten, Go en Shop draaien elk op een eigen adres maar zijn nog niet open (16 dec, eigenaar: "bij elke app laat
// ZekerFlex de rest zien"). Go zonder taxi: daar is eerst een vergunning voor nodig. De pagina blijft uit Google (de
// openbare site gaat over flexwerk); daarom geen canonical en geen regel in de sitemap. Gaat een dienst open, pas dan hier
// de stand aan en ook STATUS in het blok "Meer van ZekerFlex" van de losse apps.

const TITLE = "Alle diensten van ZekerFlex en waar je inlogt";
const DESCRIPTION =
  "Eén merk, meerdere diensten: werk vinden, personeel inhuren, boodschappen en eten laten bezorgen, onderweg en online winkelen. Met per dienst de juiste plek om in te loggen.";

export const metadata: Metadata = {
  title: { absolute: seoTitel(TITLE) },
  description: seoBeschrijving(DESCRIPTION),
  robots: { index: false, follow: true },
};

const WINKEL = "https://boodschappen.zekerflex.com";
const ETEN = "https://eten.zekerflex.com";
const GO = "https://go.zekerflex.com";
const SHOP = "https://shop.zekerflex.com";

interface Dienst {
  sleutel: string;
  naam: string;
  voorWie: string;
  tekst: string;
  logo: string;
  kleur: string;
  stand?: string;
  knop: { label: string; href: string };
  tweede?: { label: string; href: string };
}

const DIENSTEN: Dienst[] = [
  {
    sleutel: "werk",
    naam: "ZekerFlex Werk",
    voorWie: "Voor flexwerkers, zzp'ers en uitzendkrachten",
    tekst: "Vind klussen bij jou in de buurt, check in op locatie, dien je uren in en volg je uitbetaling.",
    logo: "/merken/werk-256.png",
    kleur: "#0E7A5F",
    knop: { label: "Maak gratis je profiel", href: "/register" },
    tweede: { label: "Inloggen", href: "/login" },
  },
  {
    sleutel: "zakelijk",
    naam: "ZekerFlex Zakelijk",
    voorWie: "Voor bedrijven die personeel inhuren",
    tekst: "Plaats een klus, kies wie er komt werken en keur de uren goed. Je betaalt alleen voor gewerkte uren.",
    logo: "/merken/zakelijk-256.png",
    kleur: "#1E3A8A",
    knop: { label: "Plaats een klus", href: "/register?type=bedrijf" },
    tweede: { label: "Inloggen", href: "/login" },
  },
  {
    sleutel: "boodschappen",
    naam: "ZekerFlex Boodschappen",
    voorWie: "Voor iedereen in Veendam",
    tekst: "Boodschappen bestellen en thuis laten bezorgen. Je volgt je bezorger op de kaart en bestelt later met één tik opnieuw.",
    logo: "/merken/boodschappen-256.png",
    kleur: "#E8590C",
    stand: "Nu open",
    knop: { label: "Bestel je boodschappen", href: WINKEL },
  },
  {
    sleutel: "bezorger",
    naam: "ZekerFlex Bezorger",
    voorWie: "Voor inpakkers en bezorgers van de winkel",
    tekst: "Je bestellingen, de paklijst en je route op de kaart. Je logt in met de code die je van de winkel krijgt.",
    logo: "/merken/bezorger-256.png",
    kleur: "#0C0D10",
    stand: "Alleen voor het team",
    knop: { label: "Open de bezorgers-app", href: `${WINKEL}/werk` },
  },
  {
    sleutel: "eten",
    naam: "ZekerFlex Eten",
    voorWie: "Voor iedereen die eten wil laten bezorgen of afhalen",
    tekst: "Bestel bij restaurants en afhaalzaken uit de buurt. Heb je zelf een zaak? Dan kun je je nu al aanmelden.",
    logo: "/merken/eten-256.png",
    kleur: "#16525F",
    stand: "Binnenkort",
    knop: { label: "Bekijk ZekerFlex Eten", href: ETEN },
    tweede: { label: "Meld je zaak aan", href: `${ETEN}/zaak` },
  },
  {
    sleutel: "go",
    naam: "ZekerFlex Go",
    voorWie: "Voor onderweg en parkeren",
    tekst: "Een parkeerplek vinden en boeken, of je eigen lege parkeerplek verhuren. Steps, fietsen, scooters en de taxi komen er binnenkort bij.",
    logo: "/merken/go-256.png",
    kleur: "#1E2955",
    stand: "Binnenkort",
    knop: { label: "Bekijk ZekerFlex Go", href: GO },
    tweede: { label: "Verhuur je parkeerplek", href: `${GO}/verhuren` },
  },
  {
    sleutel: "shop",
    naam: "ZekerFlex Shop",
    voorWie: "Voor iedereen die online winkelt",
    tekst: "Online winkelen in de webshop van ZekerFlex: kleding, elektronica, voor in huis, in de tuin en onderweg.",
    logo: "/merken/shop-256.png",
    kleur: "#0C5141",
    stand: "Nu open",
    knop: { label: "Naar de webshop", href: SHOP },
  },
];

const PORTALEN: { groep: string; deuren: { naam: string; uitleg: string; href: string }[] }[] = [
  {
    groep: "Werken en inhuren",
    deuren: [
      { naam: "Flexwerker", uitleg: "Je klussen, uren en uitbetalingen.", href: "/login" },
      { naam: "Bedrijf", uitleg: "Je klussen, je mensen en je facturen.", href: "/login" },
      { naam: "Sales-partner", uitleg: "De bedrijven die je hebt aangebracht en je commissie.", href: "/partner" },
    ],
  },
  {
    groep: "Boodschappen",
    deuren: [
      { naam: "Klant van de winkel", uitleg: "Je bestellingen, opnieuw bestellen en contact.", href: WINKEL },
      { naam: "Inpakker of bezorger", uitleg: "Bestellingen, paklijst en route.", href: `${WINKEL}/werk` },
    ],
  },
  {
    groep: "Eten",
    deuren: [
      { naam: "Klant", uitleg: "Bestellen en je bestellingen volgen.", href: ETEN },
      { naam: "Restaurant of afhaalzaak", uitleg: "Je menu, bestellingen en uitbetalingen.", href: `${ETEN}/zaak` },
      { naam: "Bezorger", uitleg: "Je ritten en je verdiensten.", href: `${ETEN}/bezorger` },
    ],
  },
  {
    groep: "Go en de webshop",
    deuren: [
      { naam: "Klant van Go", uitleg: "Je ritten, reserveringen en tegoed.", href: GO },
      { naam: "Verhuurder", uitleg: "Je voertuigen en parkeerplekken.", href: `${GO}/verhuren` },
      { naam: "Klant van de webshop", uitleg: "Je bestellingen en je verlanglijst.", href: SHOP },
    ],
  },
  {
    groep: "Voor het team van ZekerFlex",
    deuren: [
      { naam: "Klantenservice", uitleg: "De inbox met alle gesprekken.", href: "/klantenservice" },
      { naam: "Beheer ZekerFlex", uitleg: "Het beheer van het platform.", href: "/admin" },
      { naam: "Beheer van de winkel", uitleg: "Bestellingen, team, klanten en rapport.", href: `${WINKEL}/beheer` },
      { naam: "Beheer van Eten", uitleg: "Zaken, bestellingen en bezorgers.", href: `${ETEN}/beheer` },
      { naam: "Beheer van Go", uitleg: "Voertuigen, ritten, parkeren en claims.", href: `${GO}/beheer` },
      { naam: "Beheer van de webshop", uitleg: "Producten, bestellingen en klanten.", href: `${SHOP}/beheer` },
    ],
  },
];

const extern = (href: string) => href.startsWith("http");

function Deur({ href, className, children }: { href: string; className: string; children: React.ReactNode }) {
  return extern(href) ? (
    <a href={href} className={className}>
      {children}
    </a>
  ) : (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}

export default function DienstenPagina() {
  return (
    <>
      <div className="hero-ink text-white">
        <div className="shell py-20 md:py-28">
          <div className="flex items-center gap-3">
            <Image src="/merken/zekerflex-256.png" alt="" width={56} height={56} className="rounded-2xl" priority />
            <p className="eyebrow text-brand-mint">Alles van ZekerFlex</p>
          </div>
          <h1 className="mt-6 max-w-4xl text-balance font-display text-5xl font-bold leading-[1.02] md:text-7xl">
            Eén merk. Voor werk, je bedrijf, je boodschappen, eten, onderweg en winkelen.
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-white/70">
            Kies wat je wilt doen. Elke dienst heeft een eigen app en een eigen kleur, met hetzelfde teken van ZekerFlex erop.
          </p>
          <ul className="mt-10 flex flex-wrap gap-3" aria-label="Diensten">
            {DIENSTEN.map((d) => (
              <li key={d.sleutel}>
                <a href={`#${d.sleutel}`} className="flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.05] py-1.5 pl-1.5 pr-4 text-sm font-semibold text-white/90 hover:bg-white/10">
                  <Image src={d.logo} alt="" width={28} height={28} className="rounded-lg" />
                  {d.naam}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <section aria-labelledby="diensten-titel" className="bg-paper">
        <div className="shell py-16 md:py-24">
          <h2 id="diensten-titel" className="font-display text-3xl font-bold text-ink md:text-5xl">
            Wat wil je doen?
          </h2>
          <ul className="mt-10 grid gap-5 md:grid-cols-2">
            {DIENSTEN.map((d) => (
              <li key={d.sleutel} id={d.sleutel} className="flex min-w-0 scroll-mt-24 flex-col overflow-hidden rounded-3xl border border-hair bg-white">
                <div className="flex items-center justify-between gap-4 px-7 py-6 text-white" style={{ backgroundColor: d.kleur }}>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white/75">{d.voorWie}</p>
                    <h3 className="mt-1 font-display text-2xl font-bold md:text-3xl">{d.naam}</h3>
                  </div>
                  <Image src={d.logo} alt={`Logo van ${d.naam}`} width={72} height={72} className="shrink-0 rounded-2xl ring-1 ring-white/25" />
                </div>
                <div className="flex flex-1 flex-col px-7 py-6">
                  {d.stand && (
                    <p className="mb-3 w-fit rounded-full bg-paper-soft px-3 py-1 text-xs font-bold uppercase tracking-wide text-neutralx-600">{d.stand}</p>
                  )}
                  <p className="flex-1 text-lg leading-relaxed text-neutralx-600">{d.tekst}</p>
                  <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
                    <Deur href={d.knop.href} className="rounded-full bg-ink px-6 py-3 text-sm font-bold text-white hover:opacity-90">
                      {d.knop.label}
                    </Deur>
                    {d.tweede && (
                      <Deur href={d.tweede.href} className="text-sm font-bold text-ink underline-offset-4 hover:underline">
                        {d.tweede.label}
                      </Deur>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="inloggen" aria-labelledby="inloggen-titel" className="scroll-mt-24 bg-[#0C0E12] text-white">
        <div className="shell py-16 md:py-24">
          <h2 id="inloggen-titel" className="font-display text-3xl font-bold md:text-5xl">
            Waar log ik in?
          </h2>
          <p className="mt-4 max-w-2xl text-lg text-white/70">Kies wie je bent, dan kom je op de goede plek uit.</p>
          <div className="mt-10 grid gap-10 lg:grid-cols-3">
            {PORTALEN.map((g) => (
              <div key={g.groep}>
                <h3 className="text-sm font-bold uppercase tracking-wide text-brand-mint">{g.groep}</h3>
                <ul className="mt-4 space-y-3">
                  {g.deuren.map((p) => (
                    <li key={p.naam}>
                      <Deur href={p.href} className="flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-4 hover:bg-white/[0.08]">
                        <span className="min-w-0">
                          <span className="block font-display text-lg font-bold">{p.naam}</span>
                          <span className="mt-0.5 block text-sm text-white/65">{p.uitleg}</span>
                        </span>
                        <span aria-hidden className="text-xl text-white/50">
                          →
                        </span>
                      </Deur>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
