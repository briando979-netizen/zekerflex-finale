import { getPrincipal, hasRole } from "@/lib/auth";
import { PageHead } from "@/components/admin/kit";

export const dynamic = "force-dynamic";

// Onze apps (16 dec 2026, eigenaar: "zorg dat alle admin-dashboards een plekje krijgen, met naam, in het ZekerFlex-dashboard").
// Boodschappen, Eten, Go en de Shop draaien elk los van ZekerFlex op een eigen adres, met een eigen beheer en een eigen
// beheercode (die staat in het codesbestand van de eigenaar, nooit hier). Deze pagina is alleen de deur: er komen geen
// gegevens van die apps in ZekerFlex. Per app kijkt de server even of hij bereikt kan worden.

interface Deur {
  pad: string;
  titel: string;
  tekst: string;
}

interface App {
  id: string;
  naam: string;
  adres: string;
  wat: string;
  deuren: Deur[];
  sso?: boolean; // true = de /beheer-knop logt vanzelf in via het ZekerFlex-admin (één-klik, geen code)
}

const APPS: App[] = [
  {
    id: "boodschappen",
    naam: "ZekerFlex Boodschappen",
    adres: "https://boodschappen.zekerflex.com",
    wat: "Bezorgwinkel voor boodschappen in Veendam.",
    deuren: [
      { pad: "/beheer", titel: "Beheer", tekst: "Bestellingen, winst, producten, team, klachten en instellingen." },
      { pad: "/werk", titel: "Werk-app", tekst: "Voor inpakkers en bezorgers: open bestellingen, paklijst en kaart." },
      { pad: "/", titel: "Winkel", tekst: "Wat de klant ziet." },
    ],
  },
  {
    id: "eten",
    sso: true,
    naam: "ZekerFlex Eten",
    adres: "https://eten.zekerflex.com",
    wat: "Eten bestellen bij restaurants, bezorgen of afhalen.",
    deuren: [
      { pad: "/beheer", titel: "Beheer", tekst: "Restaurants, bestellingen, klachten, uitbetalingen en instellingen." },
      { pad: "/zaak", titel: "Restaurants", tekst: "Waar een restaurant zijn menu en bestellingen beheert." },
      { pad: "/keuken", titel: "Keukenscherm", tekst: "De bestellingen op het scherm in de keuken." },
      { pad: "/bezorger", titel: "Bezorgers", tekst: "De app voor de bezorgers." },
      { pad: "/", titel: "Voor klanten", tekst: "Wat de klant ziet." },
    ],
  },
  {
    id: "go",
    sso: true,
    naam: "ZekerFlex Go",
    adres: "https://go.zekerflex.com",
    wat: "Parkeren; taxi, steps, fietsen en scooters binnenkort.",
    deuren: [
      { pad: "/beheer", titel: "Beheer", tekst: "Ritten, parkeren, claims, voertuigen, diensten en instellingen." },
      { pad: "/verhuren", titel: "Verhuurders", tekst: "Voor wie een parkeerplek of voertuig verhuurt." },
      { pad: "/chauffeur", titel: "Chauffeurs", tekst: "De app voor taxichauffeurs (binnenkort)." },
      { pad: "/monteur", titel: "Monteurs", tekst: "Onderhoudstaken voor de voertuigen." },
      { pad: "/", titel: "Voor klanten", tekst: "Wat de klant ziet." },
    ],
  },
  {
    id: "shop",
    sso: true,
    naam: "ZekerFlex Shop",
    adres: "https://shop.zekerflex.com",
    wat: "De webshop, met verkopers op de marktplaats en producten van CJ.",
    deuren: [
      { pad: "/beheer", titel: "Beheer", tekst: "Bestellingen, verzending, klantenservice, producten, verkopers en partners." },
      { pad: "/", titel: "Webshop", tekst: "Wat de klant ziet." },
    ],
  },
];

/** Antwoordt de app? Een korte HEAD op de voorpagina, hooguit 3 seconden; nooit een fout naar de pagina. */
async function bereikbaar(adres: string): Promise<boolean> {
  try {
    const r = await fetch(adres, { method: "HEAD", cache: "no-store", redirect: "manual", signal: AbortSignal.timeout(3000) });
    return r.status < 500;
  } catch {
    return false;
  }
}

export default async function OnzeAppsPage() {
  const principal = await getPrincipal();
  if (!principal || !hasRole(principal, "PLATFORM_ADMIN")) {
    return <PageHead title="Geen toegang" subtitle="Onze apps is alleen beschikbaar voor platformbeheerders." />;
  }
  const stand = await Promise.all(APPS.map((a) => bereikbaar(a.adres)));
  return (
    <div className="space-y-8">
      <PageHead
        title="Onze apps"
        subtitle="Elke app draait los van ZekerFlex op een eigen adres, met een eigen beheer. Je logt daar in met de beheercode van die app; die staat in je codesbestand."
      />
      {APPS.map((a, i) => (
        <section key={a.id} id={a.id} aria-labelledby={`app-${a.id}`} className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <h2 id={`app-${a.id}`} className="text-lg font-semibold text-ink-900">
              {a.naam}
            </h2>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${stand[i] ? "bg-ok/10 text-ok" : "bg-crit/10 text-crit"}`}>{stand[i] ? "Online" : "Niet bereikbaar"}</span>
            <span className="text-sm text-ink-600">{a.wat}</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {a.deuren.map((d) => (
              <a key={d.pad} href={d.pad === "/beheer" && a.sso ? `/api/admin/app-sso?doel=${a.id}` : `${a.adres}${d.pad === "/" ? "" : d.pad}`} target="_blank" rel="noopener noreferrer" className="block rounded-2xl border border-ink-200 bg-white p-4 transition hover:border-brand-500 hover:shadow-sm">
                <span className="block text-sm font-semibold text-ink-900">
                  {a.naam.replace("ZekerFlex ", "")}: {d.titel}
                </span>
                <span className="mt-1 block text-sm text-ink-600">{d.tekst}</span>
                <span className="mt-2 block text-xs font-semibold text-brand-600">Openen in een nieuw tabblad</span>
              </a>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
