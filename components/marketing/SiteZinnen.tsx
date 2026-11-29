import type { ReactNode } from "react";
import { SiteTaalErbij } from "@/components/marketing/SiteTaal";
import { getLocale, getSiteT } from "@/lib/i18n/server";
import { deelVertaling } from "@/lib/i18n/site";

/**
 * Geeft de clientonderdelen eronder hun vertaalde zinnen mee (29 nov 2026, lib/i18n/site.ts). Alleen de genoemde zinnen en
 * alleen in een andere taal dan Nederlands: zo komt er nooit een hele vertaling in de pagina. De zinnen staan als vt() in een
 * puur bestand dat het clientonderdeel ook gebruikt (bijv. lib/marketing/klus-concept-teksten.ts).
 */
export async function SiteZinnen({ zinnen, children }: { zinnen: Iterable<string>; children: ReactNode }) {
  if ((await getLocale()) === "nl") return <>{children}</>;
  const tx = await getSiteT();
  return <SiteTaalErbij vertaling={deelVertaling(tx, zinnen)}>{children}</SiteTaalErbij>;
}
