import type { Metadata } from "next";
import Link from "next/link";
import { Section } from "@/components/marketing/primitives";
import { getSiteT } from "@/lib/i18n/server";
import { vulInMet } from "@/lib/i18n/site";
import { breadcrumbJsonLd, canonical } from "@/lib/seo";
import { ldJson } from "@/lib/seo/json-ld";

const PATH = "/nog-geen-18";
const title = "Werken vanaf 13 jaar via ZekerFlex";
const description =
  "Via ZekerFlex kun je vanaf 13 jaar werken. Je ziet alleen klussen die bij je leeftijd passen; ben je nog geen 16, dan geeft een ouder of voogd eerst toestemming.";

export const metadata: Metadata = {
  title,
  description,
  ...canonical(PATH, { title, description }),
};

// /nog-geen-18 (bijgewerkt 27 dec 2026). Werken via ZekerFlex kan vanaf 13 jaar (vlag jongeren-werk, live sinds 7 dec 2026).
// Deze pagina was eerst een wachtlijst voor 16- en 17-jarigen ("laat je e-mailadres achter, we sturen bericht zodra je kunt
// werken"); dat klopt niet meer, want jongeren kunnen nu gewoon aan de slag. Nu legt de pagina uit hoe werken vanaf 13 werkt en
// nodigt ze uit zich aan te melden. De app toont alleen diensten die bij de leeftijd passen (lib/jongeren/regels.ts) en bewaakt
// de uren en tijden; het bedrijf verklaart per klus vanaf welke leeftijd het werk mag. Onder de 16 geeft een ouder of voogd
// eerst toestemming (AVG, Uitvoeringswet: 16 jaar).

export default async function NogGeen18Page() {
  const tx = await getSiteT();
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(breadcrumbJsonLd([["Home", "/"], ["Werken vanaf 13 jaar", PATH]])) }} />
      <div className="hero-ink text-white">
        <div className="shell py-16 md:py-20">
          <p className="eyebrow text-brand-mint">{tx("Nog geen 18?")}</p>
          <h1 className="mt-4 max-w-3xl text-balance font-display text-4xl font-bold leading-[1.08] md:text-6xl">{tx("Werken vanaf 13 jaar")}</h1>
          <p className="mt-6 max-w-xl text-lg text-white/70">
            {tx("Via ZekerFlex kun je vanaf 13 jaar aan de slag. Je ziet alleen klussen die bij je leeftijd passen, en de app houdt zelf je uren en werktijden in de gaten.")}
          </p>
        </div>
      </div>

      <Section tone="soft">
        <div className="mx-auto max-w-xl space-y-6 text-sm leading-relaxed text-neutralx-600">
          <div>
            <h2 className="font-display text-xl font-bold text-ink">{tx("Hoe het werkt")}</h2>
            <p className="mt-2">
              {tx("Je meldt je gratis aan en doorloopt een korte identiteitscheck. Daarna zie je de diensten die geschikt zijn voor jouw leeftijd: het bedrijf geeft per klus aan vanaf welke leeftijd het werk mag. Ben je nog geen 18, dan werk je als uitzendkracht via een aangesloten uitzendbureau, niet als zzp'er.")}
            </p>
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-ink">{tx("Jonger dan 16?")}</h2>
            <p className="mt-2">
              {tx("Ben je nog geen 16, dan geeft een ouder of voogd eerst toestemming bij je aanmelding. Sommige diensten mogen pas vanaf 16 of 18 jaar, bijvoorbeeld werk met alcohol, machines of 's avonds laat; die zie je dan niet.")}
            </p>
          </div>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link href="/welkom" className="btn-primary">
              {tx("Meld je gratis aan")}
            </Link>
            <Link href="/app" className="btn-ghost">
              {tx("Download de app")}
            </Link>
          </div>
          <p>
            {vulInMet(tx("Vragen? Mail {mail} of lees hoe we met gegevens omgaan in het {privacybeleid}."), {
              mail: (
                <a href="mailto:info@zekerflex.com" className="font-semibold text-brand-600 underline">
                  info@zekerflex.com
                </a>
              ),
              privacybeleid: (
                <Link href="/privacy" className="font-semibold text-brand-600 underline">
                  {tx("privacybeleid")}
                </Link>
              ),
            })}
          </p>
        </div>
      </Section>
    </>
  );
}
