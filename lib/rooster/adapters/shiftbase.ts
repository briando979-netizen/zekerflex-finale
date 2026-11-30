import { amsterdamClock, amsterdamDayKey, parseAmsterdamLocal } from "@/lib/time/amsterdam";
import { vingerafdruk } from "@/lib/rooster/model";
import {
  RoosterFout,
  type ExterneDienst,
  type ExterneFunctie,
  type ExterneVestiging,
  type Resultaat,
  type RoosterAdapter,
  type RoosterCredentials,
  type RoosterUren,
  type RoosterWerker,
  type Verbinding,
} from "@/lib/rooster/types";

// ---------------------------------------------------------------------------
// De Shiftbase-adapter (30 nov 2026). Alles uit de officiële API-referentie (developer.shiftbase.com, OpenAPI
// "shiftbase-core", gelezen 30 nov 2026), niets aangenomen:
//   - basis https://api.shiftbase.com/api, header `Authorization: API <sleutel>`; de klant maakt de sleutel in Shiftbase
//     (Instellingen → App center → Public API) en heeft daarvoor Basic of hoger met de uitbreiding App Center+ nodig (anders 426)
//   - antwoorden in de envelop {data, meta}; een fout heeft meta.feedback[]; 401 zonder sleutel is gewone tekst (geen JSON)
//   - vestiging = afdeling (GET /departments, met location_id), functie = diensttype (GET /shifts, per afdeling)
//   - open diensten: GET /open_shifts?min_date&max_date (Basic), sleutel = occurrence_id, nog vrije plekken = instances_remaining
//   - een open dienst vullen kan alleen met een bestaande Shiftbase-medewerker: PUT /open_shifts/{occurrenceId}/assign
//     {user_id, team_id, date, notify}. Zoals bij het flexplatform Top-Chefs in Shiftbase komt er per bedrijf één medewerker
//     "ZekerFlex flexkracht" (POST /users, telt als één medewerker in het abonnement); de naam van de werker staat in de
//     notitie van de dienst (PUT /rosters/{occurrenceId}/original). Zo komen er geen persoonsgegevens van de werker als
//     medewerker in het systeem van de werkgever en kost het geen plek per werker.
//     Gemeten met een echt (proef)account, 30 nov 2026: een wijziging met de scope "occurrence" maakt van de dienst een NIEUWE
//     regel met een ander id (het oude id bestaat dan niet meer); de scope "original" houdt het id. Een toegewezen open dienst
//     is altijd één datum, dus "original" raakt geen reeks. De plek is altijd het id dat Shiftbase na de wijziging teruggeeft.
//   - uren: POST /timesheets (status "Approved" vraagt het recht "Approve timesheets"; zonder dat: "Pending")
//   - geen webhooks, geen wijzigingsfeed: pollen; 180 verzoeken per minuut (429 met Retry-After)
// Shiftbase noemt geen tijdzone voor date/starttime: we lezen ze als Nederlandse tijd (de klanten zijn Nederlandse bedrijven).
// Het token komt nooit in een fout of log.
// ---------------------------------------------------------------------------

export const SHIFTBASE_BASIS = "https://api.shiftbase.com/api";
const TIMEOUT_MS = 20_000;

type Haal = (url: string, init: RequestInit) => Promise<Response>;
type Obj = Record<string, unknown>;

const isObj = (x: unknown): x is Obj => typeof x === "object" && x !== null && !Array.isArray(x);
const str = (x: unknown): string => (typeof x === "string" ? x : typeof x === "number" ? String(x) : "");
const num = (x: unknown): number => {
  const n = typeof x === "number" ? x : typeof x === "string" ? Number(x) : Number.NaN;
  return Number.isFinite(n) ? n : 0;
};
/** Een item is soms {Location: {...}} en soms los (GET /shifts): pak het omhulsel als het er is. */
const pak = (x: unknown, naam: string): Obj => (isObj(x) && isObj(x[naam]) ? (x[naam] as Obj) : isObj(x) ? x : {});
const lijst = (json: unknown): unknown[] => (isObj(json) && Array.isArray(json.data) ? json.data : []);
const object = (json: unknown): Obj => (isObj(json) && isObj(json.data) ? json.data : {});

function shiftbaseMelding(json: unknown): string {
  if (!isObj(json) || !isObj(json.meta)) return "";
  const meta = json.meta;
  const feedback = Array.isArray(meta.feedback) ? meta.feedback : [];
  const regels = feedback.filter(isObj).filter((f) => f.level === "validate").map((f) => str(f.message));
  const tekst = regels.length ? [...new Set(regels)].join("; ") : str(meta.status_message);
  return tekst.slice(0, 200);
}

/** "2022-04-12" + "09:00:00" als Nederlandse tijd. */
function tijd(datum: string, klok: string): Date {
  return parseAmsterdamLocal(`${datum}T${klok.slice(0, 5)}`);
}

function startEnEind(datum: string, begin: string, einde: string): { start: Date; eind: Date } {
  const start = tijd(datum, begin);
  let eind = tijd(datum, einde);
  // een nachtdienst (17:00–02:00) loopt door tot de volgende dag
  if (eind.getTime() <= start.getTime()) eind = new Date(eind.getTime() + 86_400_000);
  return { start, eind };
}

const FLEX_NOTITIE = (naam: string) => `ZekerFlex: ${naam}`.slice(0, 250);
const VERVANGER_NOTITIE = "ZekerFlex zoekt een vervanger";

export function maakShiftbaseAdapter(haal: Haal = (url, init) => fetch(url, init)): RoosterAdapter {
  async function vraag(token: string, method: "GET" | "POST" | "PUT" | "DELETE", pad: string, body?: unknown): Promise<unknown> {
    let res: Response;
    try {
      res = await haal(`${SHIFTBASE_BASIS}${pad}`, {
        method,
        headers: { Authorization: `API ${token}`, Accept: "application/json", ...(body === undefined ? {} : { "Content-Type": "application/json" }) },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch {
      throw new RoosterFout("Shiftbase is niet bereikbaar. De volgende ronde probeert het opnieuw.", { tijdelijk: true });
    }
    const tekst = await res.text().catch(() => "");
    let json: unknown = null;
    try {
      json = tekst ? JSON.parse(tekst) : null;
    } catch {
      json = null;
    }
    if (res.ok) return json;
    const melding = shiftbaseMelding(json);
    if (res.status === 401) throw new RoosterFout("Shiftbase weigert de API-sleutel. Controleer de sleutel in Shiftbase (Instellingen → App center → Public API).", { tijdelijk: false, status: 401 });
    if (res.status === 403) throw new RoosterFout(`De API-sleutel heeft hiervoor geen recht in Shiftbase${melding ? `: ${melding}` : ""}.`, { tijdelijk: false, status: 403 });
    if (res.status === 404) throw new RoosterFout("Niet gevonden in Shiftbase.", { tijdelijk: false, status: 404 });
    if (res.status === 426) throw new RoosterFout("Shiftbase vraagt een ander abonnement: de koppeling heeft Basic of hoger nodig, met de uitbreiding App Center+.", { tijdelijk: false, status: 426 });
    if (res.status === 429 || res.status >= 500) throw new RoosterFout("Shiftbase is even druk of niet bereikbaar. De volgende ronde probeert het opnieuw.", { tijdelijk: true, status: res.status });
    throw new RoosterFout(`Shiftbase gaf een fout${melding ? `: ${melding}` : ""}.`, { tijdelijk: false, status: res.status });
  }

  async function afdelingen(token: string): Promise<{ id: string; naam: string }[]> {
    const [deps, locs] = await Promise.all([vraag(token, "GET", "/departments"), vraag(token, "GET", "/locations")]);
    const locatieNaam = new Map(lijst(locs).map((x) => pak(x, "Location")).map((l) => [str(l.id), str(l.name)]));
    return lijst(deps)
      .map((x) => pak(x, "Department"))
      .filter((d) => d.deleted !== true && str(d.id))
      .map((d) => {
        const loc = locatieNaam.get(str(d.location_id));
        return { id: str(d.id), naam: loc ? `${loc} · ${str(d.name)}` : str(d.name) };
      });
  }

  /** De medewerker "ZekerFlex flexkracht" van dit account: opzoeken op e-mailadres, anders aanmaken (zonder uitnodiging). */
  async function flexkracht(token: string, v: Verbinding, d: ExterneDienst): Promise<string> {
    const email = `flexkracht-${v.account?.id ?? (d.bron.departmentId || "zekerflex")}@rooster.zekerflex.com`;
    try {
      const id = str(pak(object(await vraag(token, "GET", `/users/${encodeURIComponent(email)}`)), "User").id);
      if (id) return id;
    } catch (e) {
      if (!(e instanceof RoosterFout) || e.status !== 404) throw e;
    }
    const gemaakt = await vraag(token, "POST", "/users", {
      User: {
        first_name: "ZekerFlex",
        last_name: "flexkracht",
        email,
        notify_employee: false,
        locale: "nl-NL",
        department_id: d.bron.departmentId,
        team_id: d.bron.teamId,
        roster_note: "Plek voor flexkrachten via ZekerFlex. De naam van de werker staat bij de dienst.",
      },
      Team: [d.bron.teamId],
    });
    const id = str(pak(object(gemaakt), "User").id);
    if (!id) throw new RoosterFout("Shiftbase maakte de medewerker ZekerFlex flexkracht niet aan.", { tijdelijk: false });
    return id;
  }

  /** Zet de notitie op de dienst en geeft de plek terug zoals Shiftbase hem daarna kent (het id kan veranderen). */
  async function zetNotitie(token: string, plek: string, tekst: string): Promise<string> {
    const res = await vraag(token, "PUT", `/rosters/${encodeURIComponent(plek)}/original`, { Roster: { description: tekst }, Notify: false });
    // het antwoord is {data: [{Roster: …}]} (een lijst, gemeten) of {data: {Roster: …}}
    const data = isObj(res) ? res.data : null;
    const roster = pak(Array.isArray(data) ? data[0] : data, "Roster");
    return str(roster.occurrence_id) || plek;
  }

  function naarDienst(os: Obj, shift: Obj): ExterneDienst | null {
    const datum = str(os.date);
    const begin = str(os.starttime);
    const einde = str(os.endtime);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(datum) || !/^\d{2}:\d{2}/.test(begin) || !/^\d{2}:\d{2}/.test(einde)) return null;
    const { start, eind } = startEnEind(datum, begin, einde);
    const id = str(os.occurrence_id) || str(os.id);
    if (!id) return null;
    const basis = {
      id,
      vestigingId: str(os.department_id),
      functieId: str(os.shift_id) || null,
      functieNaam: str(shift.long_name) || str(shift.name) || null,
      start: start.toISOString(),
      eind: eind.toISOString(),
      pauzeMinuten: Math.max(0, Math.round(num(os.break))),
      omschrijving: str(os.description).trim() || null,
      aantal: Math.max(1, Math.round(num(os.instances_remaining ?? os.instances) || 1)),
    };
    return {
      ...basis,
      versie: `${str(os.updated)}|${vingerafdruk(basis)}`,
      bron: { occurrenceId: id, openShiftId: str(os.id), departmentId: str(os.department_id), teamId: str(os.team_id), shiftId: str(os.shift_id), date: datum },
    };
  }

  return {
    provider: "shiftbase",
    naam: "Shiftbase",

    async verbind(credentials: RoosterCredentials): Promise<Verbinding> {
      const token = credentials.token.trim();
      if (!token) throw new RoosterFout("Vul de API-sleutel van Shiftbase in.", { tijdelijk: false });
      const locs = lijst(await vraag(token, "GET", "/locations")).map((x) => pak(x, "Location"));
      const eerste = locs[0];
      const account = eerste && str(eerste.account_id) ? { id: str(eerste.account_id), naam: str(eerste.name) } : null;
      return { provider: "shiftbase", credentials: { token }, account };
    },

    async haalVestigingen(v: Verbinding): Promise<ExterneVestiging[]> {
      return afdelingen(v.credentials.token);
    },

    async haalFuncties(v: Verbinding): Promise<ExterneFunctie[]> {
      const [shifts, deps] = await Promise.all([vraag(v.credentials.token, "GET", "/shifts"), afdelingen(v.credentials.token)]);
      const afd = new Map(deps.map((d) => [d.id, d.naam]));
      return lijst(shifts)
        .map((x) => pak(x, "Shift"))
        .filter((s) => s.deleted !== true && str(s.id))
        .map((s) => {
          const naam = str(s.long_name) || str(s.name);
          const waar = afd.get(str(s.department_id));
          return { id: str(s.id), naam: waar ? `${naam} (${waar})` : naam };
        });
    },

    async haalOpenDiensten(v: Verbinding, vanaf: Date, tot: Date): Promise<ExterneDienst[]> {
      const json = await vraag(v.credentials.token, "GET", `/open_shifts?min_date=${amsterdamDayKey(vanaf)}&max_date=${amsterdamDayKey(tot)}`);
      const uit: ExterneDienst[] = [];
      for (const item of lijst(json)) {
        const os = pak(item, "OpenShift");
        if (os.deleted === true || num(os.instances_remaining ?? os.instances ?? 1) <= 0) continue;
        const d = naarDienst(os, isObj(item) && isObj(item.Shift) ? item.Shift : {});
        if (!d) continue;
        const t = Date.parse(d.start);
        if (t < vanaf.getTime() || t > tot.getTime()) continue;
        uit.push(d);
      }
      return uit;
    },

    async haalDienst(v: Verbinding, d: ExterneDienst, plekken: string[]): Promise<ExterneDienst | null> {
      if (!plekken.length || !d.bron.date) return d;
      const json = await vraag(v.credentials.token, "GET", `/rosters?min_date=${d.bron.date}&max_date=${d.bron.date}&department_id=${encodeURIComponent(d.bron.departmentId ?? "")}`);
      const ids = new Set(plekken.flatMap((p) => [p, p.split(":")[0] ?? p]));
      const roster = lijst(json)
        .map((x) => pak(x, "Roster"))
        .find((r) => r.deleted !== true && (ids.has(str(r.occurrence_id)) || ids.has(str(r.id))));
      if (!roster) return null;
      const { start, eind } = startEnEind(str(roster.date), str(roster.starttime), str(roster.endtime));
      const basis = { ...d, start: start.toISOString(), eind: eind.toISOString(), pauzeMinuten: Math.max(0, Math.round(num(roster.break))) };
      return { ...basis, versie: `${str(roster.updated)}|${vingerafdruk(basis)}` };
    },

    async wijsWerkerToe(v: Verbinding, d: ExterneDienst, werker: RoosterWerker, plek: string | null): Promise<Resultaat> {
      const token = v.credentials.token;
      // de plek staat al in het rooster (een eerdere werker zegde af): alleen de naam bijwerken
      if (plek) return { ok: true, externId: await zetNotitie(token, plek, FLEX_NOTITIE(werker.naam)) };
      const userId = await flexkracht(token, v, d);
      let res: unknown;
      try {
        res = await vraag(token, "PUT", `/open_shifts/${encodeURIComponent(d.bron.occurrenceId ?? d.id)}/assign`, { user_id: userId, team_id: d.bron.teamId, date: d.bron.date, notify: false });
      } catch (e) {
        if (e instanceof RoosterFout && e.status === 422) {
          return { ok: false, tijdelijk: false, melding: `${e.message} Zet de medewerker "ZekerFlex flexkracht" in Shiftbase in het team van deze dienst.` };
        }
        throw e;
      }
      const roster = pak(object(res), "Roster");
      const nieuwePlek = str(roster.occurrence_id) || str(roster.id);
      if (!nieuwePlek) return { ok: false, tijdelijk: true, melding: "Shiftbase gaf geen plek terug." };
      try {
        return { ok: true, externId: await zetNotitie(token, nieuwePlek, FLEX_NOTITIE(werker.naam)) };
      } catch {
        return { ok: true, externId: nieuwePlek, melding: "De werker staat in het rooster, maar zijn naam kon niet bij de dienst." };
      }
    },

    async trekWerkerTerug(v: Verbinding, _d: ExterneDienst, plek: string): Promise<Resultaat> {
      // de plek van "ZekerFlex flexkracht" blijft in het rooster staan: ZekerFlex zoekt een vervanger en zet die erop
      return { ok: true, externId: await zetNotitie(v.credentials.token, plek, VERVANGER_NOTITIE) };
    },

    async schrijfUrenTerug(v: Verbinding, d: ExterneDienst, uren: RoosterUren, werker: RoosterWerker, plek: string | null): Promise<Resultaat> {
      const token = v.credentials.token;
      const userId = await flexkracht(token, v, d);
      const body = {
        date: amsterdamDayKey(uren.start),
        user_id: userId,
        ...(plek ? { roster_id: plek.split(":")[0] } : {}),
        department_id: d.bron.departmentId,
        shift_id: d.bron.shiftId,
        team_id: d.bron.teamId,
        starttime: `${amsterdamClock(uren.start)}:00`,
        endtime: `${amsterdamClock(uren.eind)}:00`,
        break: String(Math.max(0, Math.round(uren.pauzeMinuten))),
        note: `${FLEX_NOTITIE(werker.naam)} — goedgekeurd in ZekerFlex`.slice(0, 250),
        notify: false,
      };
      try {
        await vraag(token, "POST", "/timesheets", { ...body, status: "Approved" });
        return { ok: true };
      } catch (e) {
        // zonder het recht "Approve timesheets" mag de sleutel de status niet zetten: dan als "in afwachting"
        if (!(e instanceof RoosterFout) || e.status !== 422) throw e;
        await vraag(token, "POST", "/timesheets", body);
        return { ok: true, melding: "De uren staan in Shiftbase als 'in afwachting': de sleutel mag ze niet goedkeuren." };
      }
    },
  };
}

export const shiftbaseAdapter = maakShiftbaseAdapter();
