import { requirePrincipal } from "@/lib/auth";
import { resolveEmployerScope } from "@/lib/dashboard/employer";
import { env } from "@/lib/env";
import { Panel } from "@/components/app/ui";
import { TemplatesBoard } from "@/components/app/TemplatesBoard";
import { InstellingenKop } from "@/components/werkgever/InstellingenKop";
import { getDict } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

export default async function TemplatesPage() {
  const principal = await requirePrincipal();
  await resolveEmployerScope(principal);
  const t = (await getDict()).templatesPagina;

  return (
    <>
      <InstellingenKop title={t.titel} subtitle={t.uitleg} />

      <Panel title={t.jouw}>
        <div className="p-5">
          <TemplatesBoard minRateCents={env.MIN_SHIFT_RATE_CENTS} />
        </div>
      </Panel>
    </>
  );
}
