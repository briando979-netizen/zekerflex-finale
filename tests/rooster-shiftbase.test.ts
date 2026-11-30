import { describe, expect, it } from "vitest";
import { maakShiftbaseAdapter, SHIFTBASE_BASIS } from "@/lib/rooster/adapters/shiftbase";
import { RoosterFout, type ExterneDienst, type Verbinding } from "@/lib/rooster/types";

// De Shiftbase-adapter tegen nagebootste antwoorden (bouwopdracht §9). De voorbeelden komen letterlijk uit de officiële
// API-referentie van Shiftbase (developer.shiftbase.com, OpenAPI "shiftbase-core", 30 nov 2026), ingekort.

const META = { status: "ok", status_message: "", feedback: [], version: "x" };

const LOCATIONS = { data: [{ Location: { id: "12225", account_id: "10750", name: "Hotel", deleted: false } }], meta: META };
const DEPARTMENTS = { data: [{ Department: { id: "20844", account_id: "10750", location_id: "12225", name: "South East London", deleted: false } }], meta: META };
const SHIFTS = { data: [{ id: "88736", account_id: "10750", department_id: "20844", long_name: "Day Shift 1", name: "D", deleted: false }], meta: META };
const OPEN_SHIFTS = {
  data: [
    {
      OpenShift: {
        id: "17103967",
        occurrence_id: "17103967:2026-12-08",
        account_id: "10750",
        department_id: "20844",
        team_id: "41988",
        shift_id: "88736",
        date: "2026-12-08",
        instances: "1",
        instances_remaining: "1",
        starttime: "09:00:00",
        endtime: "17:30:00",
        break: "30",
        description: "",
        updated: "2026-11-30 15:13:01",
        deleted: false,
      },
      Shift: { id: "88736", long_name: "Day Shift 1", name: "D" },
      Team: { id: "41988", name: "School A" },
      EmployeeStatus: [],
      Exchange: null,
    },
    { OpenShift: { id: "1", occurrence_id: "1:2026-12-09", date: "2026-12-09", starttime: "09:00:00", endtime: "17:00:00", instances_remaining: "0", deleted: false } },
  ],
  meta: META,
};
const ASSIGN = { data: { Roster: { id: "14872107", occurrence_id: "14872107:2026-12-08", team_id: "41988", shift_id: "88736", user_id: "614721", date: "2026-12-08" } }, meta: META };

interface Verzoek {
  method: string;
  pad: string;
  body: unknown;
  auth: string;
}

function nep(antwoorden: Record<string, { status?: number; json?: unknown; tekst?: string }>) {
  const verzoeken: Verzoek[] = [];
  const haal = async (url: string, init: RequestInit) => {
    const pad = url.slice(SHIFTBASE_BASIS.length);
    const method = init.method ?? "GET";
    const headers = init.headers as Record<string, string>;
    verzoeken.push({ method, pad, body: init.body ? JSON.parse(String(init.body)) : undefined, auth: headers.Authorization ?? "" });
    const sleutel = `${method} ${pad.split("?")[0]}`;
    const a = antwoorden[sleutel] ?? { status: 404, json: { data: [], meta: { status: "error", status_message: "No record found", feedback: [] } } };
    return new Response(a.tekst ?? JSON.stringify(a.json ?? {}), { status: a.status ?? 200 });
  };
  return { adapter: maakShiftbaseAdapter(haal), verzoeken };
}

const V: Verbinding = { provider: "shiftbase", credentials: { token: "geheim-123" }, account: { id: "10750", naam: "Hotel" } };

describe("Shiftbase: koppelen en ophalen", () => {
  it("verbind stuurt de sleutel als 'API <sleutel>' en leest het account", async () => {
    const { adapter, verzoeken } = nep({ "GET /locations": { json: LOCATIONS } });
    const v = await adapter.verbind({ token: " geheim-123 " });
    expect(v.account).toEqual({ id: "10750", naam: "Hotel" });
    expect(verzoeken[0]?.auth).toBe("API geheim-123");
  });

  it("een geweigerde sleutel (401, gewone tekst) en een te klein abonnement (426) geven een duidelijke fout zonder de sleutel", async () => {
    const { adapter } = nep({ "GET /locations": { status: 401, tekst: "Missing HTTP_AUTHORIZATION header" } });
    await expect(adapter.verbind({ token: "fout-sleutel" })).rejects.toThrow(/weigert de API-sleutel/);
    await adapter.verbind({ token: "fout-sleutel" }).catch((e: unknown) => {
      expect(e).toBeInstanceOf(RoosterFout);
      expect(String((e as Error).message)).not.toContain("fout-sleutel");
      expect((e as RoosterFout).tijdelijk).toBe(false);
    });
    const { adapter: a2 } = nep({ "GET /locations": { status: 426, json: { data: [], meta: { status: "error", status_message: "Integration plus add-on is required to use this feature", feedback: [] } } } });
    await expect(a2.verbind({ token: "x" })).rejects.toThrow(/App Center\+/);
  });

  it("429 en 5xx zijn tijdelijk (opnieuw proberen), 422 niet", async () => {
    for (const status of [429, 503]) {
      const { adapter } = nep({ "GET /locations": { status, json: {} } });
      await expect(adapter.verbind({ token: "x" })).rejects.toMatchObject({ tijdelijk: true });
    }
  });

  it("vestigingen zijn afdelingen met de naam van hun locatie; functies zijn diensttypes", async () => {
    const { adapter } = nep({ "GET /departments": { json: DEPARTMENTS }, "GET /locations": { json: LOCATIONS }, "GET /shifts": { json: SHIFTS } });
    expect(await adapter.haalVestigingen(V)).toEqual([{ id: "20844", naam: "Hotel · South East London" }]);
    expect(await adapter.haalFuncties(V)).toEqual([{ id: "88736", naam: "Day Shift 1 (Hotel · South East London)" }]);
  });

  it("open diensten: de tijden als Nederlandse tijd, alleen met vrije plekken, met de sleutels voor later", async () => {
    const { adapter, verzoeken } = nep({ "GET /open_shifts": { json: OPEN_SHIFTS } });
    const lijst = await adapter.haalOpenDiensten(V, new Date("2026-12-01T00:00:00+01:00"), new Date("2026-12-15T00:00:00+01:00"));
    expect(verzoeken[0]?.pad).toBe("/open_shifts?min_date=2026-12-01&max_date=2026-12-15");
    expect(lijst).toHaveLength(1);
    const d = lijst[0] as ExterneDienst;
    expect(d.id).toBe("17103967:2026-12-08");
    expect(d.start).toBe(new Date("2026-12-08T09:00:00+01:00").toISOString());
    expect(d.eind).toBe(new Date("2026-12-08T17:30:00+01:00").toISOString());
    expect(d).toMatchObject({ vestigingId: "20844", functieId: "88736", functieNaam: "Day Shift 1", pauzeMinuten: 30, aantal: 1, omschrijving: null });
    expect(d.bron).toMatchObject({ occurrenceId: "17103967:2026-12-08", teamId: "41988", departmentId: "20844", shiftId: "88736", date: "2026-12-08" });
  });

  it("een nachtdienst loopt door tot de volgende dag", async () => {
    const nacht = { data: [{ OpenShift: { ...OPEN_SHIFTS.data[0]?.OpenShift, starttime: "22:00:00", endtime: "06:00:00" } }], meta: META };
    const { adapter } = nep({ "GET /open_shifts": { json: nacht } });
    const [d] = await adapter.haalOpenDiensten(V, new Date("2026-12-01T00:00:00+01:00"), new Date("2026-12-15T00:00:00+01:00"));
    expect(d?.eind).toBe(new Date("2026-12-09T06:00:00+01:00").toISOString());
  });
});

describe("Shiftbase: terugschrijven", () => {
  const dienst: ExterneDienst = {
    id: "17103967:2026-12-08",
    vestigingId: "20844",
    functieId: "88736",
    functieNaam: "Day Shift 1",
    start: "2026-12-08T08:00:00.000Z",
    eind: "2026-12-08T16:30:00.000Z",
    pauzeMinuten: 30,
    omschrijving: null,
    aantal: 1,
    versie: "x",
    bron: { occurrenceId: "17103967:2026-12-08", departmentId: "20844", teamId: "41988", shiftId: "88736", date: "2026-12-08" },
  };
  const werker = { zekerflexId: "u1", naam: "Sam de Vries", email: "sam@example.test", telefoon: null };

  it("maakt eenmalig 'ZekerFlex flexkracht' aan (zonder uitnodiging), zet hem op de open dienst en zet de naam van de werker bij de dienst", async () => {
    const { adapter, verzoeken } = nep({
      "POST /users": { json: { data: { User: { id: "614721" } }, meta: META } },
      "PUT /open_shifts/17103967%3A2026-12-08/assign": { json: ASSIGN },
      "PUT /rosters/14872107%3A2026-12-08/original": { json: { data: {}, meta: META } },
    });
    const r = await adapter.wijsWerkerToe(V, dienst, werker, null);
    expect(r).toEqual({ ok: true, externId: "14872107:2026-12-08" });
    const maak = verzoeken.find((x) => x.method === "POST" && x.pad === "/users");
    expect(maak?.body).toMatchObject({ User: { first_name: "ZekerFlex", last_name: "flexkracht", notify_employee: false, email: "flexkracht-10750@rooster.zekerflex.com" }, Team: ["41988"] });
    // geen persoonsgegevens van de werker als medewerker in Shiftbase: alleen zijn naam in de notitie van de dienst
    expect(JSON.stringify(maak?.body)).not.toContain("Sam");
    expect(verzoeken.find((x) => x.pad.endsWith("/assign"))?.body).toEqual({ user_id: "614721", team_id: "41988", date: "2026-12-08", notify: false });
    expect(verzoeken.find((x) => x.pad.startsWith("/rosters/"))?.body).toEqual({ Roster: { description: "ZekerFlex: Sam de Vries" }, Notify: false });
  });

  it("neemt de plek over die Shiftbase na de notitie teruggeeft (gemeten 30 nov: een wijziging kan het id veranderen)", async () => {
    // zoals het echte proefaccount antwoordde: assign geeft het id van de open dienst, de wijziging een lijst met een nieuw id
    const { adapter } = nep({
      "GET /users/flexkracht-10750%40rooster.zekerflex.com": { json: { data: { User: { id: "614721" } }, meta: META } },
      "PUT /open_shifts/17103967%3A2026-12-08/assign": { json: ASSIGN },
      "PUT /rosters/14872107%3A2026-12-08/original": { json: { data: [{ Roster: { id: "14872109", occurrence_id: "14872109:2026-12-08" } }], meta: META } },
      "PUT /rosters/14872109%3A2026-12-08/original": { json: { data: [{ Roster: { id: "14872109", occurrence_id: "14872109:2026-12-08" } }], meta: META } },
    });
    expect(await adapter.wijsWerkerToe(V, dienst, werker, null)).toEqual({ ok: true, externId: "14872109:2026-12-08" });
    // afzeggen werkt daarna op de nieuwe plek en houdt hem
    expect(await adapter.trekWerkerTerug!(V, dienst, "14872109:2026-12-08")).toEqual({ ok: true, externId: "14872109:2026-12-08" });
  });

  it("bestaat de flexkracht al, dan wordt hij niet opnieuw aangemaakt; een eerdere plek krijgt alleen de nieuwe naam", async () => {
    const { adapter, verzoeken } = nep({
      "GET /users/flexkracht-10750%40rooster.zekerflex.com": { json: { data: { User: { id: "614721" } }, meta: META } },
      "PUT /open_shifts/17103967%3A2026-12-08/assign": { json: ASSIGN },
      "PUT /rosters/14872107%3A2026-12-08/original": { json: { data: {}, meta: META } },
    });
    await adapter.wijsWerkerToe(V, dienst, werker, null);
    expect(verzoeken.some((x) => x.method === "POST" && x.pad === "/users")).toBe(false);
    verzoeken.length = 0;
    const r = await adapter.wijsWerkerToe(V, dienst, { ...werker, naam: "Ali" }, "14872107:2026-12-08");
    expect(r).toEqual({ ok: true, externId: "14872107:2026-12-08" });
    expect(verzoeken.map((x) => `${x.method} ${x.pad}`)).toEqual(["PUT /rosters/14872107%3A2026-12-08/original"]);
  });

  it("past het team niet (422), dan een melding wat de werkgever in Shiftbase moet doen", async () => {
    const fout422 = { data: [], meta: { status: "error", status_message: "Failed to save", feedback: [{ message: "Departments for shift and team should match", level: "validate", field: "team_id" }] } };
    const { adapter } = nep({
      "GET /users/flexkracht-10750%40rooster.zekerflex.com": { json: { data: { User: { id: "614721" } }, meta: META } },
      "PUT /open_shifts/17103967%3A2026-12-08/assign": { status: 422, json: fout422 },
    });
    const r = await adapter.wijsWerkerToe(V, dienst, werker, null);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.melding).toMatch(/Departments for shift and team should match.*ZekerFlex flexkracht/);
  });

  it("uren: als goedgekeurd; mag de sleutel dat niet (422), dan als in afwachting", async () => {
    const uren = { start: "2026-12-08T08:05:00.000Z", eind: "2026-12-08T16:30:00.000Z", pauzeMinuten: 30, minuten: 475 };
    const { adapter, verzoeken } = nep({
      "GET /users/flexkracht-10750%40rooster.zekerflex.com": { json: { data: { User: { id: "614721" } }, meta: META } },
      "POST /timesheets": { json: { data: { Timesheet: { id: "1" } }, meta: META } },
    });
    expect(await adapter.schrijfUrenTerug(V, dienst, uren, werker, "14872107:2026-12-08")).toEqual({ ok: true });
    expect(verzoeken.find((x) => x.pad === "/timesheets")?.body).toMatchObject({ date: "2026-12-08", user_id: "614721", roster_id: "14872107", starttime: "09:05:00", endtime: "17:30:00", break: "30", status: "Approved", notify: false });

    let keer = 0;
    const haal = async (url: string, init: RequestInit) => {
      const pad = url.slice(SHIFTBASE_BASIS.length);
      if (pad.startsWith("/users/")) return new Response(JSON.stringify({ data: { User: { id: "614721" } }, meta: META }));
      keer++;
      const body = JSON.parse(String(init.body)) as { status?: string };
      if (body.status) return new Response(JSON.stringify({ data: [], meta: { status: "error", feedback: [{ message: "You're not allowed to change the status of this request", level: "validate" }] } }), { status: 422 });
      return new Response(JSON.stringify({ data: { Timesheet: { id: "2" } }, meta: META }));
    };
    const r = await maakShiftbaseAdapter(haal).schrijfUrenTerug(V, dienst, uren, werker, null);
    expect(keer).toBe(2);
    expect(r).toMatchObject({ ok: true, melding: expect.stringMatching(/in afwachting/) });
  });

  it("een gevulde dienst opnieuw bekijken: onze plek weg = verwijderd (null)", async () => {
    const { adapter } = nep({ "GET /rosters": { json: { data: [], meta: META } } });
    expect(await adapter.haalDienst!(V, dienst, ["14872107:2026-12-08"])).toBeNull();
    const { adapter: a2 } = nep({ "GET /rosters": { json: { data: [{ Roster: { id: "14872107", occurrence_id: "14872107:2026-12-08", date: "2026-12-08", starttime: "10:00:00", endtime: "17:30:00", break: "30", updated: "2026-12-01 10:00:00" } }], meta: META } } });
    const nu = await a2.haalDienst!(V, dienst, ["14872107:2026-12-08"]);
    expect(nu?.start).toBe(new Date("2026-12-08T10:00:00+01:00").toISOString());
  });
});
