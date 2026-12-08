import { describe, expect, it } from "vitest";
import { klasseVan, toetsDienst, werkUren, type Dienst } from "@/lib/jongeren/regels";
import { isSchooldag, isVakantiedag, isVakantieweek, maandagVan } from "@/lib/jongeren/schoolkalender";

// De wettelijke grenzen voor jongeren van 13 tot en met 17 jaar (lib/jongeren/regels.ts). Alle tijden hebben een zone:
// de controle draait in UTC. Winter = +01:00, zomer = +02:00.

const d = (start: string, eind: string, pauzeMinuten = 0): Dienst => ({ start: new Date(start), eind: new Date(eind), pauzeMinuten });
const W = "+01:00";
const Z = "+02:00";
const sleutel = (...a: Parameters<typeof toetsDienst>) => toetsDienst(...a)?.sleutel ?? null;

describe("de schoolkalender kiest de strenge kant", () => {
  it("alleen dagen waarop heel Nederland vrij is tellen als vakantie", () => {
    expect(isVakantiedag("2026-12-24")).toBe(true);
    expect(isVakantiedag("2027-08-10")).toBe(true);
    // herfst- en voorjaarsvakantie verschillen per regio: geen vakantie
    expect(isVakantiedag("2027-02-23")).toBe(false);
    expect(isVakantiedag("2027-07-20")).toBe(false);
    // na de laatste bekende vakantie is alles schoolweek
    expect(isVakantiedag("2028-07-25")).toBe(false);
  });
  it("weken en schooldagen", () => {
    expect(maandagVan("2027-03-14")).toBe("2027-03-08");
    expect(maandagVan("2027-03-08")).toBe("2027-03-08");
    expect(isVakantieweek("2027-07-26")).toBe(true);
    expect(isVakantieweek("2027-08-16")).toBe(true);
    expect(isVakantieweek("2027-08-23")).toBe(false);
    expect(isSchooldag("2027-03-10")).toBe(true);
    expect(isSchooldag("2027-03-13")).toBe(false);
    expect(isSchooldag("2027-07-28")).toBe(false);
  });
});

describe("leeftijdsklassen", () => {
  it("12 te jong, 13 en 14, 15, 16 en 17, 18 volwassen", () => {
    expect([12, 13, 14, 15, 16, 17, 18].map(klasseVan)).toEqual(["te-jong", "13-14", "13-14", "15", "16-17", "16-17", "volwassen"]);
  });
  it("een volwassene mag alles, onder de 13 niets", () => {
    const nacht = d(`2027-03-10T22:00:00${W}`, `2027-03-11T06:00:00${W}`);
    expect(toetsDienst("volwassen", nacht, [], null)).toBeNull();
    expect(sleutel("te-jong", d(`2027-03-13T10:00:00${W}`, `2027-03-13T11:00:00${W}`), [], 13)).toBe("apply.jong.teJong");
  });
});

describe("13 en 14 jaar", () => {
  const woensdag = d(`2027-03-10T16:00:00${W}`, `2027-03-10T18:00:00${W}`);
  const zaterdag = d(`2027-03-13T10:00:00${W}`, `2027-03-13T12:00:00${W}`);
  it("zaterdag mag, op een dienst die het bedrijf geschikt verklaarde vanaf 13", () => {
    expect(toetsDienst("13-14", zaterdag, [], 13)).toBeNull();
  });
  it("niet op een dienst die alleen vanaf 15, 16 of 18 is", () => {
    for (const g of [15, 16, null] as const) expect(sleutel("13-14", zaterdag, [], g)).toBe("apply.jong.nietGeschikt");
  });
  it("schooldag: bij een bedrijf niet, ook geen uur na school (de 2 uur uit de wet zijn voor klusjes rond het huis)", () => {
    expect(sleutel("13-14", woensdag, [], 13)).toBe("apply.jong.geenSchooldag");
    expect(sleutel("13-14", d(`2027-03-10T16:00:00${W}`, `2027-03-10T17:00:00${W}`), [], 13)).toBe("apply.jong.geenSchooldag");
  });
  it("altijd tot 19:00 (tot 20:00 vraagt overleg en akkoord dat wij niet kunnen nagaan), nooit vóór 07:00", () => {
    expect(toetsDienst("13-14", d(`2027-03-13T17:00:00${W}`, `2027-03-13T19:00:00${W}`), [], 13)).toBeNull();
    expect(sleutel("13-14", d(`2027-03-13T18:00:00${W}`, `2027-03-13T20:00:00${W}`), [], 13)).toBe("apply.jong.tijden");
    expect(sleutel("15", d(`2027-07-28T18:00:00${Z}`, `2027-07-28T20:00:00${Z}`), [], 15)).toBe("apply.jong.tijden");
    expect(sleutel("13-14", d(`2027-03-13T06:30:00${W}`, `2027-03-13T09:00:00${W}`), [], 13)).toBe("apply.jong.tijden");
  });
  it("zaterdag hooguit 7 uur werk, met pauze", () => {
    expect(toetsDienst("13-14", d(`2027-03-13T09:00:00${W}`, `2027-03-13T16:30:00${W}`, 30), [], 13)).toBeNull();
    expect(sleutel("13-14", d(`2027-03-13T09:00:00${W}`, `2027-03-13T17:00:00${W}`, 30), [], 13)).toBe("apply.jong.dagUren");
    expect(sleutel("13-14", d(`2027-03-13T09:00:00${W}`, `2027-03-13T14:00:00${W}`, 0), [], 13)).toBe("apply.jong.pauze");
  });
  it("niet op zondag", () => {
    expect(sleutel("13-14", d(`2027-03-14T10:00:00${W}`, `2027-03-14T12:00:00${W}`), [], 13)).toBe("apply.jong.zondag");
  });
  it("schoolweek: hooguit 12 uur (15 jaar: drie keer 2 uur na school, dan zaterdag nog 6 uur, geen 7)", () => {
    const al = [
      d(`2027-03-08T16:00:00${W}`, `2027-03-08T18:00:00${W}`),
      d(`2027-03-09T16:00:00${W}`, `2027-03-09T18:00:00${W}`),
      d(`2027-03-11T16:00:00${W}`, `2027-03-11T18:00:00${W}`),
    ];
    expect(toetsDienst("15", d(`2027-03-13T09:00:00${W}`, `2027-03-13T15:30:00${W}`, 30), al, 15)).toBeNull();
    expect(sleutel("15", d(`2027-03-13T09:00:00${W}`, `2027-03-13T16:30:00${W}`, 30), al, 15)).toBe("apply.jong.schoolweek");
  });
  it("hooguit 5 dagen per week", () => {
    const al = ["08", "09", "10", "11", "12"].map((dag) => d(`2027-03-${dag}T16:00:00${W}`, `2027-03-${dag}T17:00:00${W}`));
    expect(sleutel("15", d(`2027-03-13T10:00:00${W}`, `2027-03-13T11:00:00${W}`), al, 15)).toBe("apply.jong.dagen");
  });
  it("14 uur rust tussen twee werkdagen", () => {
    const avond = d(`2027-07-27T16:00:00${Z}`, `2027-07-27T19:00:00${Z}`);
    expect(sleutel("13-14", d(`2027-07-28T08:00:00${Z}`, `2027-07-28T11:00:00${Z}`), [avond], 13)).toBe("apply.jong.rust");
    expect(toetsDienst("13-14", d(`2027-07-28T09:00:00${Z}`, `2027-07-28T11:00:00${Z}`), [avond], 13)).toBeNull();
  });
  it("vakantieweek: 7 uur per dag, 35 uur per week", () => {
    const dag = (n: string) => d(`2027-07-${n}T09:00:00${Z}`, `2027-07-${n}T16:30:00${Z}`, 30);
    const vier = ["26", "27", "28", "29"].map(dag);
    expect(toetsDienst("13-14", dag("30"), vier, 13)).toBeNull();
    expect(sleutel("13-14", d(`2027-07-31T09:00:00${Z}`, `2027-07-31T10:00:00${Z}`), [...vier, dag("30")], 13)).toBe("apply.jong.weekUren");
  });
  it("hooguit 4 vakantieweken per jaar en 3 achter elkaar", () => {
    const inWeek = (datum: string) => d(`${datum}T10:00:00${Z}`, `${datum}T12:00:00${Z}`);
    const drie = [inWeek("2027-07-26"), inWeek("2027-08-02"), inWeek("2027-08-09")];
    expect(sleutel("13-14", inWeek("2027-08-16"), drie, 13)).toBe("apply.jong.aaneen");
    // meivakantie + drie zomerweken = vier; een vijfde (kerst) mag niet meer
    const vier = [inWeek("2027-04-26"), inWeek("2027-07-26"), inWeek("2027-08-02"), inWeek("2027-08-16")];
    expect(sleutel("13-14", d(`2027-12-27T10:00:00${W}`, `2027-12-27T12:00:00${W}`), vier, 13)).toBe("apply.jong.vakantieweken");
    // met twee zomerweken en een gat ertussen mag de derde
    expect(toetsDienst("13-14", inWeek("2027-08-16"), [inWeek("2027-07-26"), inWeek("2027-08-02")], 13)).toBeNull();
  });
});

describe("15 jaar", () => {
  it("mag op een dienst vanaf 13 of 15, niet vanaf 16", () => {
    const za = d(`2027-03-13T09:00:00${W}`, `2027-03-13T17:30:00${W}`, 30);
    expect(toetsDienst("15", za, [], 15)).toBeNull();
    expect(toetsDienst("15", za, [], 13)).toBeNull();
    expect(sleutel("15", za, [], 16)).toBe("apply.jong.nietGeschikt");
  });
  it("zaterdag 8 uur, geen 8,5; schooldag 2 uur", () => {
    expect(sleutel("15", d(`2027-03-13T09:00:00${W}`, `2027-03-13T18:00:00${W}`, 30), [], 15)).toBe("apply.jong.dagUren");
    expect(sleutel("15", d(`2027-03-10T15:00:00${W}`, `2027-03-10T18:00:00${W}`), [], 15)).toBe("apply.jong.schooldag");
  });
  it("12 uur rust is genoeg (13 uur ertussen)", () => {
    const avond = d(`2027-07-27T16:00:00${Z}`, `2027-07-27T19:00:00${Z}`);
    expect(toetsDienst("15", d(`2027-07-28T08:00:00${Z}`, `2027-07-28T12:00:00${Z}`), [avond], 15)).toBeNull();
  });
});

describe("16 en 17 jaar", () => {
  it("een gewone avonddienst tot 23:00 mag, op een dienst vanaf 16", () => {
    const avond = d(`2027-03-10T17:00:00${W}`, `2027-03-10T23:00:00${W}`, 30);
    expect(toetsDienst("16-17", avond, [], 16)).toBeNull();
    expect(sleutel("16-17", avond, [], null)).toBe("apply.jong.nietGeschikt");
  });
  it("niet tussen 23:00 en 06:00", () => {
    expect(sleutel("16-17", d(`2027-03-10T18:00:00${W}`, `2027-03-10T23:30:00${W}`, 30), [], 16)).toBe("apply.jong.nacht");
    expect(sleutel("16-17", d(`2027-03-10T22:00:00${W}`, `2027-03-11T02:00:00${W}`), [], 16)).toBe("apply.jong.nacht");
    expect(sleutel("16-17", d(`2027-03-10T05:30:00${W}`, `2027-03-10T09:00:00${W}`), [], 16)).toBe("apply.jong.nacht");
  });
  it("hooguit 9 uur per dag en 45 uur per week", () => {
    expect(toetsDienst("16-17", d(`2027-03-13T08:00:00${W}`, `2027-03-13T17:30:00${W}`, 30), [], 16)).toBeNull();
    expect(sleutel("16-17", d(`2027-03-13T08:00:00${W}`, `2027-03-13T18:00:00${W}`, 30), [], 16)).toBe("apply.jong.jeugdDag");
    const vijf = ["08", "09", "10", "11", "12"].map((n) => d(`2027-03-${n}T08:00:00${W}`, `2027-03-${n}T17:30:00${W}`, 30));
    expect(sleutel("16-17", d(`2027-03-13T10:00:00${W}`, `2027-03-13T11:00:00${W}`), vijf, 16)).toBe("apply.jong.jeugdWeek");
  });
  it("12 uur rust tussen twee werkdagen", () => {
    const laat = d(`2027-03-10T17:00:00${W}`, `2027-03-10T23:00:00${W}`, 30);
    expect(sleutel("16-17", d(`2027-03-11T08:00:00${W}`, `2027-03-11T12:00:00${W}`), [laat], 16)).toBe("apply.jong.rust");
    expect(toetsDienst("16-17", d(`2027-03-11T11:00:00${W}`, `2027-03-11T15:00:00${W}`), [laat], 16)).toBeNull();
  });
  it("hooguit 160 uur in vier weken", () => {
    const al: Dienst[] = [];
    // drie weken van 45 uur = 135; de vierde week past nog 25 uur
    for (const start of ["2027-02-15", "2027-02-22", "2027-03-01"]) {
      for (let i = 0; i < 5; i++) {
        const dag = new Date(Date.UTC(Number(start.slice(0, 4)), Number(start.slice(5, 7)) - 1, Number(start.slice(8)) + i)).toISOString().slice(0, 10);
        al.push(d(`${dag}T08:00:00${W}`, `${dag}T17:30:00${W}`, 30));
      }
    }
    const week4 = ["08", "09"].map((n) => d(`2027-03-${n}T08:00:00${W}`, `2027-03-${n}T17:30:00${W}`, 30));
    expect(toetsDienst("16-17", d(`2027-03-10T08:00:00${W}`, `2027-03-10T15:30:00${W}`, 30), [...al, ...week4], 16)).toBeNull();
    expect(sleutel("16-17", d(`2027-03-11T08:00:00${W}`, `2027-03-11T12:00:00${W}`), [...al, ...week4, d(`2027-03-10T08:00:00${W}`, `2027-03-10T15:30:00${W}`, 30)], 16)).toBe("apply.jong.vierWeken");
  });
});

describe("pauze over de hele dag", () => {
  it("twee diensten direct achter elkaar zonder pauze: samen meer dan 4,5 uur mag niet", () => {
    const ochtend = d(`2027-03-13T09:00:00${W}`, `2027-03-13T13:00:00${W}`);
    expect(sleutel("16-17", d(`2027-03-13T13:00:00${W}`, `2027-03-13T17:00:00${W}`), [ochtend], 16)).toBe("apply.jong.pauze");
    // met een half uur ertussen is dat de pauze van de dag
    expect(toetsDienst("16-17", d(`2027-03-13T13:30:00${W}`, `2027-03-13T17:00:00${W}`), [ochtend], 16)).toBeNull();
  });
  it("een pauze telt voor hooguit twee uur mee: 06:00 tot 23:00 met acht uur pauze is geen dienst van negen uur", () => {
    expect(sleutel("16-17", d(`2027-03-13T06:00:00${W}`, `2027-03-13T23:00:00${W}`, 480), [], 16)).toBe("apply.jong.jeugdDag");
  });
  it("de kerstweek over de jaargrens telt als één vakantieweek van het oude jaar", () => {
    const inWeek = (datum: string, zone: string) => d(`${datum}T10:00:00${zone}`, `${datum}T12:00:00${zone}`);
    // vier vakantieweken in 2027 gewerkt (mei, twee zomer met een gat, en de kerstweek van 27 dec)
    const vier = [inWeek("2027-04-26", Z), inWeek("2027-07-26", Z), inWeek("2027-08-09", Z), inWeek("2027-12-27", W)];
    // zaterdag 1 januari 2028 hoort bij diezelfde kerstweek: geen vijfde week
    expect(toetsDienst("13-14", inWeek("2028-01-01", W), vier, 13)).toBeNull();
  });
});

describe("hulpjes", () => {
  it("werkuren zijn de duur zonder de pauze", () => {
    expect(werkUren(d(`2027-03-13T09:00:00${W}`, `2027-03-13T17:00:00${W}`, 30))).toBe(7.5);
  });
});

describe("nalezing 8 dec 2026: zondag, weekrust en één pauze achter elkaar", () => {
  it("zondag: onder de 16 nooit; 16 en 17 jaar alleen met de verklaring van het bedrijf, en nooit vier zondagen achter elkaar", () => {
    const zo = (dag: string) => d(`2027-03-${dag}T10:00:00${W}`, `2027-03-${dag}T14:00:00${W}`);
    expect(sleutel("16-17", zo("14"), [], 16)).toBe("apply.jong.zondagNietVerklaard");
    expect(toetsDienst("16-17", zo("14"), [], 16, true)).toBeNull();
    expect(sleutel("15", zo("14"), [], 15, true)).toBe("apply.jong.zondag");
    expect(sleutel("13-14", zo("14"), [], 13, true)).toBe("apply.jong.zondag");
    // 7, 14 en 21 maart gewerkt: 28 maart is de vierde op rij; met een vrije zondag ertussen mag het wel
    expect(sleutel("16-17", d(`2027-03-28T10:00:00${Z}`, `2027-03-28T14:00:00${Z}`), [zo("07"), zo("14"), zo("21")], 16, true)).toBe("apply.jong.zondagen");
    expect(toetsDienst("16-17", d(`2027-03-28T10:00:00${Z}`, `2027-03-28T14:00:00${Z}`), [zo("07"), zo("14")], 16, true)).toBeNull();
    expect(sleutel("16-17", zo("14"), [zo("07"), zo("21"), d(`2027-03-28T10:00:00${Z}`, `2027-03-28T14:00:00${Z}`)], 16, true)).toBe("apply.jong.zondagen");
  });
  it("16 en 17 jaar: in elke 7 dagen 36 uur achter elkaar vrij", () => {
    // maandag tot en met zaterdag 14:00–22:00 en maandag weer om 08:00: het langste stuk vrij is 34 uur
    const week = ["08", "09", "10", "11", "12"].map((n) => d(`2027-03-${n}T14:00:00${W}`, `2027-03-${n}T22:00:00${W}`, 30));
    const volgende = ["15", "16", "17", "18", "19"].map((n) => d(`2027-03-${n}T08:00:00${W}`, `2027-03-${n}T12:00:00${W}`));
    expect(sleutel("16-17", d(`2027-03-13T14:00:00${W}`, `2027-03-13T22:00:00${W}`, 30), [...week, ...volgende], 16)).toBe("apply.jong.weekrust");
    // zonder de volgende week is er na zaterdag ruim 36 uur vrij
    expect(toetsDienst("16-17", d(`2027-03-13T14:00:00${W}`, `2027-03-13T22:00:00${W}`, 30), week, 16)).toBeNull();
  });
  it("twee keer een kwartier is geen pauze van 30 minuten achter elkaar", () => {
    const ochtend = d(`2027-03-13T09:00:00${W}`, `2027-03-13T12:00:00${W}`, 15);
    expect(sleutel("16-17", d(`2027-03-13T12:15:00${W}`, `2027-03-13T16:00:00${W}`), [ochtend], 16)).toBe("apply.jong.pauze");
    expect(toetsDienst("16-17", d(`2027-03-13T12:30:00${W}`, `2027-03-13T16:00:00${W}`), [ochtend], 16)).toBeNull();
  });
});
