import QRCode from "qrcode";
import { notFound, redirect } from "next/navigation";
import { requirePrincipal } from "@/lib/auth";
import { resolveEmployerScope } from "@/lib/dashboard/employer";
import { env } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { terminalVan } from "@/lib/incheck/store";
import { INCHECK_KASTJES_AAN } from "@/lib/incheck/aan";
import { getDict } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

// De sticker bij de ingang, om te printen (A6) en op een NFC-tag te zetten. De
// QR en de tag wijzen allebei naar zekerflex.com/i/<code>: een tik of scan opent
// de incheckpagina van de kracht.
export default async function StickerPagina({ params }: { params: Promise<{ id: string }> }) {
  if (!INCHECK_KASTJES_AAN) redirect("/werkgever/inchecken"); // stickers staan uit (lib/incheck/aan.ts)
  const { id } = await params;
  const principal = await requirePrincipal();
  const scope = await resolveEmployerScope(principal);
  const tenantId = scope.tenantIds[0];
  const t = tenantId ? await terminalVan(tenantId, id) : null;
  if (!t) notFound();
  const branch = await prisma.branch.findUnique({ where: { id: t.branchId }, select: { name: true, tenant: { select: { name: true } } } });
  const url = `${new URL(env.APP_BASE_URL).origin}/i/${t.code}`;
  const svg = await QRCode.toString(url, { type: "svg", margin: 1, errorCorrectionLevel: "M" });

  const tx = (await getDict()).sticker;

  return (
    <div className="mx-auto max-w-xl">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <p className="text-sm text-neutralx-600">
          {tx.printUitleg} <em>{tx.schrijfStap}</em>.
        </p>
        <PrintKnop tekst={tx.printen} />
      </div>
      <div className="mx-auto w-[105mm] rounded-[18px] border-2 border-ink bg-white p-6 text-ink print:border-0">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-600">{tx.merk}</p>
        <p className="mt-2 text-2xl font-black leading-tight">{tx.houdTelefoon}</p>
        <p className="text-sm text-neutralx-600">{tx.ofScan}</p>
        <div className="mx-auto mt-4 w-48 [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />
        <p className="mt-3 text-center font-mono text-sm">{url.replace(/^https?:\/\//, "")}</p>
        <p className="mt-3 border-t border-hair pt-3 text-xs text-neutralx-500">
          {branch?.tenant.name} · {branch?.name} · {t.naam}
        </p>
      </div>
    </div>
  );
}

function PrintKnop({ tekst }: { tekst: string }) {
  // een gewone link naar window.print() mag niet zonder script; het menu van de browser (Ctrl+P) werkt altijd
  return <p className="text-sm font-semibold text-ink">{tekst}</p>;
}
