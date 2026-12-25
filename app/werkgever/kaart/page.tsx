import Link from "next/link";
import { requirePrincipal } from "@/lib/auth";
import { resolveEmployerScope } from "@/lib/dashboard/employer";
import { leesAanmelding } from "@/lib/kaart/aanmelden-store";
import { KaartAanmeldingForm } from "@/components/app/KaartAanmelding";
import { getDict } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

// Werkgever → Op de kaart: je bedrijf op ZekerFlex Kaart zetten, met naam, adres en een link naar je site.
// ZekerFlex keurt het eerst goed; alleen wat je zelf invult komt op de kaart.
export default async function KaartPagina() {
  const principal = await requirePrincipal();
  const tenantId = (await resolveEmployerScope(principal)).tenantIds[0];
  const aanmelding = tenantId ? await leesAanmelding(tenantId) : null;
  const t = (await getDict()).kaartPagina;
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="font-display text-2xl font-bold text-ink">{t.titel}</h1>
      <p className="mt-1 text-sm text-neutralx-600">
        {t.op} <Link href="/kaart" className="underline underline-offset-2">ZekerFlex Kaart</Link> {t.uitleg}
      </p>
      <div className="mt-6">
        {tenantId ? <KaartAanmeldingForm begin={aanmelding} /> : <p className="text-sm text-neutralx-600">{t.geenOrganisatie}</p>}
      </div>
    </div>
  );
}
