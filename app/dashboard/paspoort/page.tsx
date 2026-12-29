import Link from "next/link";
import { requirePrincipal } from "@/lib/auth";
import { PageHeader, EmptyState } from "@/components/app/ui";
import { SITE } from "@/lib/seo";
import { buildPassport } from "@/lib/passport/build";
import { passportToken } from "@/lib/passport/token";
import { isPassportPublic } from "@/lib/passport/share";
import { qrEncode, qrSvgPath } from "@/lib/qr/encode";
import { PassportShare } from "@/components/app/PassportShare";
import { getFreelancerDict } from "@/lib/i18n/server";
import { vulIn } from "@/lib/i18n/vul-in";
import { featureEnabled } from "@/lib/flags";
import { walletConfig } from "@/lib/wallet/config";

export const dynamic = "force-dynamic";

function Qr({ url, label, size = 112 }: { url: string; label: string; size?: number }) {
  const m = qrEncode(url);
  const n = m.length + 8;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${n} ${n}`} role="img" aria-label={label} shapeRendering="crispEdges">
      <rect width={n} height={n} fill="#fff" />
      <path d={qrSvgPath(m, 4)} fill="#0C0E12" />
    </svg>
  );
}

export default async function MyPassportPage() {
  const principal = await requirePrincipal();
  const t = (await getFreelancerDict()).paspoort;
  const passport = await buildPassport(principal.userId);

  if (!passport) {
    return (
      <>
        <div className="mb-6">
          <Link href="/dashboard/account" className="text-sm font-medium text-neutralx-500 hover:text-brand-600">
            ← {t.back}
          </Link>
        </div>
        <PageHeader title={t.titel} subtitle={t.subtitelLeeg} />
        <EmptyState icon="🪪" title={t.leegTitel} body={t.leegTekst} />
      </>
    );
  }

  const token = passportToken(principal.userId);
  const url = `${SITE.url}/paspoort/${token}`;
  const enabled = await isPassportPublic(principal.userId);
  const reliability = Math.round(passport.reliabilityScore * 100);
  const wallet = walletConfig() !== null && (await featureEnabled("apple-wallet"));

  return (
    <>
      <div className="mb-6">
        <Link href="/dashboard/account" className="text-sm font-medium text-neutralx-500 hover:text-brand-600">
          ← {t.back}
        </Link>
      </div>
      <PageHeader title={t.titel} subtitle={t.subtitel} />

      <div className="space-y-6">
        {/* preview */}
        <div className="rounded-2xl border border-hair bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-display text-xl font-bold">{passport.fullName}</p>
              <p className="text-sm text-neutralx-500">
                {passport.kvkVerified ? vulIn(t.kvkOk, { nr: passport.kvkNumber ?? "" }) : t.inOpbouw}
              </p>
            </div>
            <span className="pill bg-brand-50 text-brand-700">★ {passport.badgeLevel}</span>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-3 text-center">
            <Mini value={String(passport.shiftsCompleted)} label={t.diensten} />
            <Mini value={`${reliability}%`} label={t.betrouwbaar} />
            <Mini value={passport.rating.count > 0 ? `★ ${passport.rating.average}` : "—"} label={vulIn(t.reviews, { n: passport.rating.count })} />
          </div>
          <div className="mt-4 flex flex-wrap gap-2 text-xs">
            {passport.skills.slice(0, 6).map((s) => (
              <span key={s.name} className="pill bg-neutralx-100 text-neutralx-700">{s.name}</span>
            ))}
            {passport.certificates.slice(0, 6).map((c, i) => (
              <span key={`c-${i}`} className="pill bg-brand-50 text-brand-700">✓ {c.label}</span>
            ))}
          </div>
        </div>

        <PassportShare initialEnabled={enabled} url={url} token={token} wallet={wallet} qr={<Qr url={url} label={t.qr} />} />
      </div>
    </>
  );
}

function Mini({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-xl bg-neutralx-50 py-3">
      <div className="font-display text-lg font-bold text-brand-600">{value}</div>
      <div className="text-[11px] text-neutralx-500">{label}</div>
    </div>
  );
}
