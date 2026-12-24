// De opname van een gesprek afspelen in het beheer (24 dec 2026).
//
// Safari op de iPhone speelt geluid alleen af als de server een gedeelte kan geven (een Range-verzoek, antwoord 206 met
// Content-Range en Content-Length). De oude route gaf altijd 200 zonder lengte, en Twilio zelf kent geen Range
// (Accept-Ranges: none). Daarom halen we de opname in zijn geheel op (een gesprek van een paar minuten is een paar
// honderd kB) en geven we zelf het gevraagde stuk terug.

export interface Bereik {
  start: number;
  /** laatste byte, inclusief */
  end: number;
}

/** Lees "bytes=a-b", "bytes=a-" of "bytes=-n". Geen of een onbegrijpelijke kop: null (= alles). Buiten de opname: "ongeldig". */
export function leesBereik(kop: string | null | undefined, totaal: number): Bereik | null | "ongeldig" {
  if (!kop) return null;
  const m = /^\s*bytes\s*=\s*(\d*)\s*-\s*(\d*)\s*$/i.exec(kop);
  if (!m) return null;
  const [, a, b] = m;
  if (totaal <= 0) return "ongeldig";
  if (a === "" && b === "") return null;
  if (a === "") {
    // de laatste n bytes
    const n = Math.min(Number(b), totaal);
    return n <= 0 ? "ongeldig" : { start: totaal - n, end: totaal - 1 };
  }
  const start = Number(a);
  if (start >= totaal) return "ongeldig";
  const end = b === "" ? totaal - 1 : Math.min(Number(b), totaal - 1);
  if (end < start) return "ongeldig";
  return { start, end };
}

/** Het antwoord voor de speler: 200 met de hele opname, 206 met een stuk, of 416 als het stuk niet bestaat. */
export function opnameAntwoord(opname: Uint8Array<ArrayBuffer>, rangeKop: string | null | undefined, type = "audio/mpeg"): Response {
  const totaal = opname.byteLength;
  const vast = { "content-type": type, "cache-control": "private, no-store", "accept-ranges": "bytes" };
  const bereik = leesBereik(rangeKop, totaal);
  if (bereik === "ongeldig") {
    return new Response(null, { status: 416, headers: { ...vast, "content-range": `bytes */${totaal}` } });
  }
  if (!bereik) {
    return new Response(opname, { status: 200, headers: { ...vast, "content-length": String(totaal) } });
  }
  const stuk = opname.subarray(bereik.start, bereik.end + 1);
  return new Response(stuk, {
    status: 206,
    headers: { ...vast, "content-length": String(stuk.byteLength), "content-range": `bytes ${bereik.start}-${bereik.end}/${totaal}` },
  });
}
