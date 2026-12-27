import { cookies, headers } from "next/headers";
import { getSiteT } from "@/lib/i18n/server";
import { featureEnabled } from "@/lib/flags";
import { inEigenApp } from "@/lib/app-mode-server";
import { APPSTORE_URL } from "@/lib/marketing/app-links";
import { APPBALK_COOKIE, apparaatVan } from "@/lib/marketing/app-balk";
import { AppBalkKlient } from "@/components/marketing/AppBalkKlient";

// De balk "Download de ZekerFlex-app" helemaal bovenaan de site, boven de kop (27 dec 2026, eigenaar).
// - iPhone: de knop gaat naar de App Store (vlag `iphone-appstore`, staat aan sinds 7 dec 2026).
// - Android: de app staat nog niet openbaar in Google Play; de knop zegt dat eerlijk en gaat naar /app (de uitnodiging).
// - Computer: beide knoppen, zoals onderaan in de voettekst.
// Niet in de apps zelf, en niet meer na wegklikken (cookie, 30 dagen). De zinnen gaan al vertaald mee naar het clientdeel.
export async function AppBalk() {
  if (await inEigenApp()) return null;
  if ((await cookies()).get(APPBALK_COOKIE)?.value === "1") return null;
  const apparaat = apparaatVan((await headers()).get("user-agent"));
  const appStore = await featureEnabled("iphone-appstore").catch(() => false);
  const tx = await getSiteT();
  const uitleg =
    apparaat === "iphone" && appStore
      ? tx("Gratis in de App Store")
      : apparaat === "android"
        ? tx("Voor Android, met een uitnodiging")
        : tx("Alles van ZekerFlex altijd bij de hand.");
  return (
    <AppBalkKlient
      apparaat={apparaat}
      iphoneHref={appStore ? APPSTORE_URL : "/app"}
      teksten={{
        regio: tx("De ZekerFlex-app"),
        titel: tx("Download de ZekerFlex-app"),
        uitleg,
        knop: apparaat === "android" ? tx("Installeren") : tx("Downloaden"),
        sluiten: tx("Balk over de app sluiten"),
        downloadIn: tx("Download in de"),
        metUitnodiging: tx("Installeren met uitnodiging"),
      }}
    />
  );
}
