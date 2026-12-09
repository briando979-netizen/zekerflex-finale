import Link from "next/link";
import { getPrincipal, hasRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { InfoList, Notice, PageHead, Panel, Pill } from "@/components/admin/kit";
import { StatusPil, cijferToon, datumTijd } from "@/components/admin/zaken-deel";
import { userDirectory } from "@/lib/messaging/contacts";
import { chatUrl } from "@/lib/messaging/notify";
import { getCall } from "@/lib/telephony/store";
import { berichtenVanChatZaak } from "@/lib/zaken/haken";
import { BRON_LABEL, STEMMING_LABEL, duurTekst, isNegatief, type Zaak } from "@/lib/zaken/model";
import { getZaak } from "@/lib/zaken/store";
import { analyseerZaakAction, escaleerZaakAction, heropenZaakAction, notitieZaakAction, sluitZaakAction } from "../actions";

export const dynamic = "force-dynamic";

interface Regel {
  wie: string;
  at: string;
  tekst: string;
  klant: boolean;
}

async function gesprek(zaak: Zaak): Promise<Regel[]> {
  if (zaak.bron === "chat") {
    const naam = { klant: "Klant", assistent: "Assistent", mens: "Medewerker" } as const;
    return (await berichtenVanChatZaak(zaak)).map((b) => ({ wie: naam[b.wie], at: b.at, tekst: b.tekst, klant: b.wie === "klant" }));
  }
  if (zaak.bron === "mail") return [];
  if (zaak.bron === "telefoon") {
    const rec = await getCall(zaak.bronId);
    return (rec?.transcript ?? []).filter((t) => t.text.trim()).map((t) => ({ wie: t.who === "ai" ? "Assistent" : "Beller", at: t.at, tekst: t.text, klant: t.who !== "ai" }));
  }
  const d = await prisma.dispute.findUnique({ where: { id: zaak.bronId }, select: { reason: true, claimedMinutes: true, proposedMinutes: true, resolvedMinutes: true, resolutionNote: true, createdAt: true, resolvedAt: true } });
  if (!d) return [];
  const uur = (m: number) => (Math.round((m / 60) * 100) / 100).toString().replace(".", ",");
  return [
    { wie: "Geschil", at: d.createdAt.toISOString(), tekst: `${d.reason} Uren volgens de werker: ${uur(d.claimedMinutes)}. Uren volgens de opdrachtgever: ${uur(d.proposedMinutes)}.`, klant: true },
    ...(d.resolvedAt ? [{ wie: "Uitspraak", at: d.resolvedAt.toISOString(), tekst: `${d.resolvedMinutes === null ? "" : `${uur(d.resolvedMinutes)} uur. `}${d.resolutionNote ?? "Geen toelichting."}`, klant: false }] : []),
  ];
}

// Beheer → Klantenservice → Zaken → één zaak: het gesprek, de klok, het oordeel van de assistent en de knoppen.
export default async function ZaakPage(props: { params: Promise<{ id: string }> }) {
  const principal = await getPrincipal();
  if (!principal || !hasRole(principal, "PLATFORM_ADMIN")) return <PageHead title="Geen toegang" subtitle="De zaken van de klantenservice zijn alleen voor platformbeheerders." />;
  const { id } = await props.params;
  const zaak = await getZaak(id).catch(() => null);
  if (!zaak) {
    return (
      <div className="space-y-4">
        <PageHead title="Zaak niet gevonden" subtitle="Deze zaak bestaat niet (meer)." />
        <Link href="/admin/zaken" className="a-button">
          Terug naar alle zaken
        </Link>
      </div>
    );
  }
  const [regels, namen] = await Promise.all([gesprek(zaak).catch(() => []), userDirectory([zaak.eigenaarId ?? "", zaak.opgelostDoor ?? ""]).catch(() => new Map<string, { name: string }>())]);
  const a = zaak.analyse;
  const m = zaak.meting;
  const bronLink = zaak.bron === "chat" ? chatUrl(zaak.bronId) : zaak.bron === "geschil" ? "/admin/disputes" : zaak.bron === "mail" ? "/admin/mail" : "/admin/beller";
  const bronTekst = zaak.bron === "chat" ? "Open het gesprek" : zaak.bron === "geschil" ? "Naar de disputen" : zaak.bron === "mail" ? "Naar de mailbox" : "Naar de telefoongesprekken";
  const doorNaam = zaak.opgelostDoor ? (namen.get(zaak.opgelostDoor)?.name ?? (zaak.opgelostDoor === "automatisch" ? "Vanzelf, na drie dagen stilte" : zaak.opgelostDoor === "assistent" ? "De assistent" : zaak.opgelostDoor === "werker" ? "De werker ging akkoord" : "Medewerker")) : "–";
  const knop = (actie: (fd: FormData) => Promise<void>, tekst: string, primair = false) => (
    <form action={actie}>
      <input type="hidden" name="id" value={zaak.id} />
      <button type="submit" className={`a-button${primair ? " a-button-primary" : ""}`}>
        {tekst}
      </button>
    </form>
  );

  return (
    <div className="space-y-4">
      <PageHead
        title={`Zaak ${zaak.nummer}`}
        subtitle={zaak.onderwerp}
        meta={<StatusPil status={zaak.status} />}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link href="/admin/zaken" className="a-button">
              Alle zaken
            </Link>
            <Link href={bronLink} className="a-button">
              {bronTekst}
            </Link>
          </div>
        }
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="De zaak">
          <InfoList
            rows={[
              { label: "Soort", value: BRON_LABEL[zaak.bron] },
              { label: "Van", value: zaak.eigenaarId ? <Link href={`/admin/gebruikers/${zaak.eigenaarId}`} className="underline">{namen.get(zaak.eigenaarId)?.name ?? "Onbekend"}</Link> : zaak.bron === "mail" ? `${zaak.afzender ?? "Onbekende afzender"} (geen account)` : "Beller zonder account" },
              { label: "Geopend", value: datumTijd(zaak.aangemaaktOp) },
              { label: "Opgelost", value: zaak.opgelostOp ? `${datumTijd(zaak.opgelostOp)} · ${doorNaam}` : "Nog niet" },
              { label: "Cijfer van de klant", value: zaak.nps ? `${zaak.nps.score} van 10` : zaak.npsGevraagdOp ? "Gevraagd, nog geen antwoord" : "Niet gevraagd" },
            ]}
          />
        </Panel>
        <Panel title="De klok" subtitle="Gemeten door ZekerFlex, niet geschat.">
          <InfoList
            rows={[
              { label: "Eerste reactie", value: duurTekst(m?.eersteReactieSec) },
              { label: "Eerste medewerker", value: duurTekst(m?.eersteMensSec) },
              { label: "Tot opgelost", value: duurTekst(m?.doorlooptijdSec) },
              { label: "Berichten", value: m ? `${m.berichtenKlant} van de klant, ${m.berichtenZekerflex} van ZekerFlex` : "–" },
              { label: "Afgehandeld door", value: m ? { assistent: "Alleen de assistent", medewerker: "Een medewerker", beide: "Assistent en medewerker", niemand: "Nog niemand" }[m.door] : "–" },
            ]}
          />
        </Panel>
      </div>

      <Panel
        title="Oordeel van de assistent"
        subtitle="De assistent leest het gesprek na en vergelijkt het met de kennisbank. Het is een hulpmiddel: hij kan zich vergissen."
        actions={knop(analyseerZaakAction, a ? "Opnieuw beoordelen" : "Nu beoordelen")}
      >
        {a ? (
          <div className="space-y-3 text-[0.8125rem]">
            <div className="flex flex-wrap gap-2">
              <Pill tone={cijferToon(a.juist)} dot={false}>Klopt het: {a.juist} / 5</Pill>
              <Pill tone={cijferToon(a.empathie)} dot={false}>Empathie: {a.empathie} / 5</Pill>
              <Pill tone={cijferToon(a.duidelijk)} dot={false}>Duidelijk: {a.duidelijk} / 5</Pill>
              <Pill tone={a.beantwoord ? "ok" : "crit"}>{a.beantwoord ? "Vraag beantwoord" : "Vraag niet beantwoord"}</Pill>
              {a.stemmingBegin && a.stemmingEinde && (
                <Pill tone={isNegatief(a.stemmingEinde) ? "crit" : a.stemmingEinde === "tevreden" ? "ok" : "neutral"}>
                  Stemming klant: {STEMMING_LABEL[a.stemmingBegin].toLowerCase()} → {STEMMING_LABEL[a.stemmingEinde].toLowerCase()}
                </Pill>
              )}
            </div>
            <InfoList
              rows={[
                { label: "De vraag", value: a.vraag },
                { label: "De oplossing", value: a.oplossing },
                { label: "Wat kan beter", value: a.beter || "Niets" },
                { label: "Zo had het gekund", value: a.voorbeeld || "–" },
                { label: "Beoordeeld op", value: datumTijd(a.op) },
              ]}
            />
          </div>
        ) : (
          <Notice>{zaak.bron === "mail" ? "Een mail wordt niet beoordeeld: de tekst staat alleen in de mailbox." : zaak.status === "opgelost" ? "Nog niet beoordeeld. Dat gebeurt vanzelf binnen een paar minuten na het afronden, of nu met de knop." : "Een zaak wordt beoordeeld zodra hij is opgelost. Met de knop kan het ook nu al."}</Notice>
        )}
      </Panel>

      <Panel title="Het gesprek" subtitle={regels.length ? undefined : zaak.bron === "mail" ? "De tekst van de mail staat alleen in de mailbox. Zoek daar op het onderwerp van deze zaak." : "Er staat (nog) niets in deze zaak."} flush>
        <ol>
          {regels.map((r, i) => (
            <li key={i} className="px-4 py-2.5 text-[0.8125rem]" style={{ borderTop: i ? "1px solid var(--a-border)" : undefined, background: r.klant ? undefined : "var(--a-elev)" }}>
              <p className="text-xs" style={{ color: "var(--a-mute)" }}>
                {r.wie} · {datumTijd(r.at)}
              </p>
              <p className="whitespace-pre-wrap" style={{ color: "var(--a-text)" }}>
                {r.tekst}
              </p>
            </li>
          ))}
        </ol>
      </Panel>

      <Panel title="Afhandelen" subtitle={zaak.bron === "geschil" ? "Deze zaak volgt het geschil: de uitspraak doe je bij Disputen." : zaak.bron === "chat" ? "Bij Opgelost krijgt de klant een bericht in zijn chat met de vraag om een cijfer van 0 tot 10." : "Zet de zaak op Opgelost als hij is afgehandeld. De klant krijgt hier geen bericht van."}>
        <div className="space-y-4">
          {zaak.bron !== "geschil" && (
            <div className="flex flex-wrap gap-2">
              {zaak.status !== "opgelost" && knop(sluitZaakAction, "Opgelost", true)}
              {zaak.status === "open" && knop(escaleerZaakAction, "Escaleren naar ZekerFlex")}
              {zaak.status === "opgelost" && knop(heropenZaakAction, "Heropenen")}
            </div>
          )}
          <form action={notitieZaakAction} className="space-y-2">
            <input type="hidden" name="id" value={zaak.id} />
            <label className="block text-xs font-medium" style={{ color: "var(--a-dim)" }} htmlFor="notitie">
              Interne notitie (de klant ziet dit niet)
            </label>
            <textarea id="notitie" name="notitie" rows={3} maxLength={1000} defaultValue={zaak.notitie ?? ""} className="a-input w-full" />
            <button type="submit" className="a-button text-xs">
              Notitie bewaren
            </button>
          </form>
        </div>
      </Panel>
    </div>
  );
}
