import { dateTimeNl } from "@/lib/admin/format";
import type { VideoWeergave } from "@/lib/kyc/video/weergave";

// De video-opname(n) van één ID-controle in Beheer (lib/kyc/video, 17 dec 2026): de delen in volgorde, elk met een eigen
// speler (laadt pas bij het afspelen, en elke keer dat iemand het bekijkt komt er een regel in het logboek), de vlaggen en
// hoe lang de video nog bewaard wordt. Alleen voor PLATFORM_ADMIN: de adressen zijn de beheerroute met Range, nooit openbaar.
export function IdVideoSpeler({ weergave, kompakt = false }: { weergave: VideoWeergave; kompakt?: boolean }) {
  const w = weergave;
  return (
    <div className="space-y-2 rounded-lg px-3 py-2.5 text-xs" style={{ background: "var(--a-panel-2)", color: "var(--a-dim)" }} data-video-sessie={w.sessie}>
      <p>
        <strong style={{ color: "var(--a-text)" }}>Video ID-controle</strong>
        {" · "}
        {dateTimeNl(new Date(w.start))}
        {w.delen.length > 0 ? ` · ${w.delen.length} ${w.delen.length === 1 ? "deel" : "delen"} · ${w.megabytes.toLocaleString("nl-NL")} MB` : ""}
      </p>
      {w.vlaggen.length > 0 && (
        <ul className="list-disc pl-4" style={{ color: "var(--a-warn, var(--a-dim))" }}>
          {w.vlaggen.map((v) => (
            <li key={v}>{v}</li>
          ))}
        </ul>
      )}
      {w.delen.length === 0 && <p>Er is geen video om af te spelen.</p>}
      <div className={kompakt ? "grid gap-2 sm:grid-cols-2" : "grid gap-3 sm:grid-cols-2"}>
        {w.delen.map((d) => (
          <figure key={d.n} className="space-y-1">
            <figcaption>
              Deel {d.n}: {d.kantTekst} · {d.duur}
              {d.geluid ? "" : " · zonder geluid"}
            </figcaption>
            {/* preload="none": er wordt niets gedownload (en niets gelogd) voordat iemand op afspelen drukt */}
            <video controls preload="none" playsInline src={d.url} className="aspect-video w-full rounded-md bg-black" />
          </figure>
        ))}
      </div>
      {!kompakt && w.bewaardTot && (
        <p>
          {w.bewaarUitleg} Nog {w.dagenOver} {w.dagenOver === 1 ? "dag" : "dagen"} (tot {dateTimeNl(new Date(w.bewaardTot))}).
        </p>
      )}
      {!kompakt && !w.bewaardTot && w.delen.length > 0 && <p>{w.bewaarUitleg}</p>}
    </div>
  );
}
