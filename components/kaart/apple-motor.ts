// ---------------------------------------------------------------------------
// De Apple-kaart (MapKit JS) laden, alleen in de browser en pas als er een kaartje nodig is. Eerst vraagt
// hij onze eigen server of het mag (/api/kaart/apple: sleutel én vlag 'apple-kaart'); zo niet, dan gaat er
// niets naar Apple. Lukt iets niet (geen bewijs, script geblokkeerd, te traag, fout van MapKit), dan komt
// er null uit en tekent de aanroeper onze eigen kaart. Eén laadbeurt per pagina.
// Volgens Apple: "Loading the latest version of MapKit JS" (mapkit.core.js, data-callback, data-libraries,
// hoofdversie 6 vastgezet) en mapkit.init met authorizationCallback.
// ---------------------------------------------------------------------------

export const MAPKIT_SCRIPT = "https://cdn.apple-mapkit.com/mk/6/mapkit.core.js";
const TIMEOUT_MS = 6000;
const TERUGROEP = "zfMapKitGeladen";

export type Coordinaat = { latitude: number; longitude: number };
export type Spanwijdte = { latitudeDelta: number; longitudeDelta: number };
export type Uitsnede = { center: Coordinaat; span: Spanwijdte };
export type Rand = { top: number; right: number; bottom: number; left: number };

/** Alleen wat wij van MapKit gebruiken (er is geen typepakket geïnstalleerd). */
export interface AppleKaart {
  region: Uitsnede;
  addAnnotations(a: object[]): unknown;
  addOverlays(o: object[]): unknown;
  removeOverlays(o: object[]): unknown;
  showItems(items: object[], opties: { animate?: boolean; padding?: Rand; minimumSpan?: Spanwijdte }): unknown;
  destroy(): void;
}

export interface MapKit {
  init(opties: { authorizationCallback: (klaar: (token: string) => void) => void; language: string }): void;
  addEventListener(soort: string, fn: (e: { status?: string }) => void): void;
  Map: new (houder: HTMLElement, opties: Record<string, unknown>) => AppleKaart;
  Annotation: new (plek: Coordinaat, maak: () => HTMLElement, opties: Record<string, unknown>) => object;
  PolylineOverlay: new (punten: Coordinaat[], opties: { style: object }) => object;
  Style: new (opties: Record<string, unknown>) => object;
}

type Venster = Window & { mapkit?: MapKit; [TERUGROEP]?: () => void };
type Antwoord = { aan?: boolean; token?: string; taal?: string };

async function vraagBewijs(): Promise<Antwoord | null> {
  try {
    const r = await fetch("/api/kaart/apple", { cache: "no-store", credentials: "same-origin" });
    return r.ok ? ((await r.json()) as Antwoord) : null;
  } catch {
    return null;
  }
}

function laadScript(): Promise<MapKit | null> {
  return new Promise((klaar) => {
    const w = window as Venster;
    w[TERUGROEP] = () => {
      // de terugroep komt ook als een bibliotheek niet laadt: dan gooit mapkit.Map een fout
      try {
        klaar(w.mapkit?.Map ? w.mapkit : null);
      } catch {
        klaar(null);
      }
    };
    const s = document.createElement("script");
    s.src = MAPKIT_SCRIPT;
    s.async = true;
    s.crossOrigin = "anonymous";
    s.dataset.callback = TERUGROEP;
    s.dataset.libraries = "full-map,annotations,overlays";
    const nonce = document.querySelector<HTMLScriptElement>("script[nonce]")?.nonce;
    if (nonce) s.nonce = nonce;
    s.onerror = () => klaar(null);
    document.head.appendChild(s);
  });
}

async function laad(): Promise<MapKit | null> {
  // zonder sleutel op de server (attribuut uit app/layout.tsx) vragen we niets op: de eigen kaart begint meteen
  if (!document.documentElement.dataset.appleKaart) return null;
  const eerste = await vraagBewijs();
  if (!eerste?.aan || !eerste.token) return null;
  const mk = await laadScript();
  if (!mk) return null;
  let bewaard: string | null = eerste.token;
  return new Promise((klaar) => {
    mk.addEventListener("configuration-change", (e) => {
      if (e.status === "Initialized") klaar(mk);
    });
    mk.addEventListener("error", () => {
      // ook later (een nieuw bewijs geweigerd): de volgende kaartjes op deze pagina zijn dan weer de eigen kaart
      belofte = Promise.resolve(null);
      klaar(null);
    });
    mk.init({
      language: eerste.taal ?? "nl",
      authorizationCallback: (geef) => {
        // het eerste bewijs hebben we al; daarna (na een half uur) steeds een vers
        if (bewaard) {
          geef(bewaard);
          bewaard = null;
          return;
        }
        void vraagBewijs().then((a) => geef(a?.token ?? ""));
      },
    });
  });
}

let belofte: Promise<MapKit | null> | null = null;

/** MapKit als hij mag en lukt, anders null (dan de eigen kaart). */
export function laadAppleKaart(): Promise<MapKit | null> {
  belofte ??= new Promise<MapKit | null>((klaar) => {
    const klok = setTimeout(() => klaar(null), TIMEOUT_MS);
    laad()
      .catch(() => null)
      .then((mk) => {
        clearTimeout(klok);
        klaar(mk);
      });
  });
  return belofte;
}

/**
 * De uitsnede die bij een zoomniveau van onze eigen kaart hoort (MapLibre, tegels van 512 px), zodat de
 * Apple-kaart op dezelfde plek evenveel laat zien.
 */
export function uitsnedeBijZoom(lat: number, lon: number, zoom: number, breedte: number, hoogte: number): Uitsnede {
  const krimp = Math.cos((lat * Math.PI) / 180);
  const meterPerPixel = (78271.517 * krimp) / 2 ** zoom;
  return {
    center: { latitude: lat, longitude: lon },
    span: { latitudeDelta: (hoogte * meterPerPixel) / 111320, longitudeDelta: (breedte * meterPerPixel) / (111320 * krimp) },
  };
}

/** Een speld in een van onze kleuren, met de punt op de plek. */
export function speldElement(kleur: string): HTMLDivElement {
  const el = document.createElement("div");
  el.style.width = "32px";
  el.style.height = "42px";
  el.innerHTML = `
    <svg viewBox="0 0 32 42" width="32" height="42" aria-hidden="true" style="filter: drop-shadow(0 2px 3px rgba(0,0,0,0.35));">
      <path d="M16 0C7.2 0 0 7 0 15.6 0 27 16 42 16 42s16-15 16-26.4C32 7 24.8 0 16 0z" fill="${kleur}"/>
      <circle cx="16" cy="15.5" r="6" fill="#ffffff"/>
    </svg>`;
  return el;
}
