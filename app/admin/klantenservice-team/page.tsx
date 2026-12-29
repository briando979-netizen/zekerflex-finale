import Link from "next/link";
import { getPrincipal, hasRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Empty, Notice, PageHead, Panel } from "@/components/admin/kit";
import { MedewerkerToevoegen, MedewerkerUitnodigingActies, MedewerkerWeg } from "@/components/admin/MedewerkerUitnodigen";
import { leesKlantenserviceVers } from "@/lib/klantenservice/store";
import { klantenserviceUitnodiger } from "@/lib/klantenservice/uitnodiging-server";

export const dynamic = "force-dynamic";

const datum = (iso: string) => (iso ? new Date(iso).toLocaleDateString("nl-NL", { timeZone: "Europe/Amsterdam", day: "numeric", month: "short", year: "numeric" }) : "");
const TEKSTEN = { api: "/api/admin/klantenservice", rol: "klantenservicemedewerker", dashboard: "zekerflex.com/klantenservice" };

// Beheer → Klantenservice → Medewerkers (12 dec 2026, eigenaar: "een eigen klantenservice-dashboard voor medewerkers met
// uitnodigingslinks"). Hier nodigt het beheer medewerkers uit per mail (lib/klantenservice, lib/medewerkers); zij werken op
// /klantenservice: één inbox met websitechat, mail, telefoon en de chat in de app.
export default async function KlantenserviceTeamPage() {
  const principal = await getPrincipal();
  if (!principal || !hasRole(principal, "PLATFORM_ADMIN")) {
    return <PageHead title="Geen toegang" subtitle="De medewerkers van de klantenservice zijn alleen voor platformbeheerders." />;
  }
  const [set, wachtlijst] = await Promise.all([leesKlantenserviceVers().catch(() => null), klantenserviceUitnodiger.leesWachtlijst()]);
  if (!set) return <Notice tone="warn">De lijst kon nu niet worden geladen. Probeer het straks opnieuw.</Notice>;
  const ids = Object.keys(set);
  const users = ids.length ? await prisma.user.findMany({ where: { id: { in: ids } }, select: { id: true, fullName: true, email: true, lastLoginAt: true } }) : [];
  const medewerkers = users.map((u) => ({ ...u, sinds: set[u.id] ?? "" })).sort((a, b) => a.fullName.localeCompare(b.fullName));
  const uitnodigingen = Object.entries(wachtlijst).sort(([, a], [, b]) => Date.parse(b.gemaildOp) - Date.parse(a.gemaildOp));

  return (
    <div className="space-y-4">
      <PageHead
        title="Medewerkers klantenservice"
        subtitle="Zij werken in de inbox op zekerflex.com/klantenservice: websitechat, mail aan info@, telefoon en de chat in de app bij elkaar, met het handboek erbij."
        actions={
          <Link href="/admin/klantenservice-inbox" className="a-button text-xs">
            Open de inbox
          </Link>
        }
      />
      <Notice>
        Alle dashboards per medewerker regel je op{" "}
        <Link href="/admin/medewerkers" className="underline">
          Medewerkers &amp; rechten
        </Link>
        .
      </Notice>
      <Panel
        title="Medewerker uitnodigen"
        subtitle="Vul het e-mailadres in; de medewerker krijgt meteen een mail. Met een ZekerFlex-account staat hij direct aan; zonder account staat in de mail een link om er een te maken, daarna staat de werkplek vanzelf aan."
      >
        <MedewerkerToevoegen teksten={TEKSTEN} />
      </Panel>
      {uitnodigingen.length > 0 && (
        <Panel title="Uitgenodigd, nog geen account" subtitle="Zodra deze persoon met dit e-mailadres een account maakt, verschijnt hij hieronder bij Medewerkers." flush>
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-[0.8125rem]">
              <thead style={{ color: "var(--a-mute)" }}>
                <tr>
                  <th className="px-4 py-2 font-medium">Medewerker</th>
                  <th className="px-4 py-2 font-medium">Uitgenodigd</th>
                  <th className="px-4 py-2 font-medium">Laatste mail</th>
                  <th className="px-4 py-2" />
                </tr>
              </thead>
              <tbody>
                {uitnodigingen.map(([email, u]) => (
                  <tr key={email} style={{ borderTop: "1px solid var(--a-border)" }}>
                    <td className="px-4 py-2.5">
                      <p className="font-medium" style={{ color: "var(--a-text)" }}>
                        {u.naam || "(geen naam)"}
                      </p>
                      <p className="text-xs" style={{ color: "var(--a-mute)" }}>
                        {email}
                      </p>
                    </td>
                    <td className="px-4 py-2.5">{datum(u.op)}</td>
                    <td className="px-4 py-2.5">{datum(u.gemaildOp)}</td>
                    <td className="px-4 py-2.5 text-right">
                      <MedewerkerUitnodigingActies teksten={TEKSTEN} email={email} naam={u.naam} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}
      <Panel title="Medewerkers" flush>
        {medewerkers.length === 0 ? (
          <Empty title="Nog geen medewerkers" body="Nodig hierboven iemand uit op e-mailadres. Platformbeheerders kunnen altijd in de inbox." />
        ) : (
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-[0.8125rem]">
              <thead style={{ color: "var(--a-mute)" }}>
                <tr>
                  <th className="px-4 py-2 font-medium">Medewerker</th>
                  <th className="px-4 py-2 font-medium">Sinds</th>
                  <th className="px-4 py-2 font-medium">Laatste login</th>
                  <th className="px-4 py-2" />
                </tr>
              </thead>
              <tbody>
                {medewerkers.map((m) => (
                  <tr key={m.id} style={{ borderTop: "1px solid var(--a-border)" }}>
                    <td className="px-4 py-2.5">
                      <p className="font-medium" style={{ color: "var(--a-text)" }}>
                        {m.fullName}
                      </p>
                      <p className="text-xs" style={{ color: "var(--a-mute)" }}>
                        {m.email}
                      </p>
                    </td>
                    <td className="px-4 py-2.5">{datum(m.sinds)}</td>
                    <td className="px-4 py-2.5">{m.lastLoginAt ? datum(m.lastLoginAt.toISOString()) : "Nog nooit"}</td>
                    <td className="px-4 py-2.5 text-right">
                      <MedewerkerWeg teksten={TEKSTEN} email={m.email} naam={m.fullName} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
