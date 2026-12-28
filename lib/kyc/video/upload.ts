// ---------------------------------------------------------------------------
// De opname versturen (17 dec 2026), vanuit de browser, naast het indienen van de controle: het indienen wacht hier nooit
// op en faalt hier nooit door. Elk segment gaat apart en na elkaar, met een paar pogingen (netwerkfout, 429 of 5xx: wachten
// en opnieuw; een ander antwoord zoals 403 of 422: nooit zal dat lukken, dus meteen opgeven). Mislukt een segment helemaal,
// dan gaat er een bericht zonder bestand met de vlag "upload-mislukt" achteraan, zodat de beoordelaar weet dat er een video
// had moeten zijn. Deze functie gooit nooit een fout.
// ---------------------------------------------------------------------------

import { VIDEO, type MeldbareVlag } from "@/lib/kyc/video/regels";
import type { OpnameEind, OpnameSegment } from "@/lib/kyc/video/opnemer";

export interface UploadOpties {
  sessie: string;
  /** Verstuurt één formulier naar de uploadroute (de aanroeper voegt zelf de gegevens van de inlog of de QR-code toe). */
  post: (form: FormData) => Promise<Response>;
  /** voor tests: de wachttijd tussen pogingen */
  wacht?: (ms: number) => Promise<void>;
}

export interface UploadUitslag {
  /** alle segmenten zijn aangekomen (of er waren er geen) */
  gelukt: boolean;
  /** alle vlaggen die voor deze opname gelden, inclusief "upload-mislukt" als dat nodig was */
  vlaggen: MeldbareVlag[];
  /** hoeveel segmenten er zijn aangekomen */
  verstuurd: number;
}

const PAUZES = [800, 2500, 7000];
const slaap = (ms: number): Promise<void> => new Promise((klaar) => setTimeout(klaar, ms));

/** Mag het zin hebben het nog eens te proberen? Netwerkfouten (geen status), te vaak (429) en storingen (5xx). */
export function ookNogEens(status: number | null): boolean {
  return status === null || status === 429 || status >= 500;
}

async function eenKeer(o: UploadOpties, maak: () => FormData): Promise<boolean> {
  const wacht = o.wacht ?? slaap;
  for (let poging = 0; poging < VIDEO.uploadPogingen; poging++) {
    let status: number | null = null;
    try {
      const res = await o.post(maak());
      status = res.status;
      if (res.ok) return true;
    } catch {
      status = null;
    }
    if (!ookNogEens(status) || poging === VIDEO.uploadPogingen - 1) return false;
    try {
      await wacht(PAUZES[Math.min(poging, PAUZES.length - 1)] ?? 7000);
    } catch {
      return false;
    }
  }
  return false;
}

function segmentFormulier(sessie: string, s: OpnameSegment, vlaggen: readonly MeldbareVlag[]): FormData {
  const form = new FormData();
  form.set("sessie", sessie);
  form.set("n", String(s.n));
  form.set("kant", s.kant);
  form.set("ms", String(Math.round(s.ms)));
  form.set("geluid", s.geluid ? "1" : "0");
  form.set("afgekapt", vlaggen.includes("afgekapt") ? "1" : "0");
  if (vlaggen.length > 0) form.set("vlaggen", vlaggen.join(","));
  const eind = s.mime.startsWith("video/mp4") ? "mp4" : "webm";
  form.set("bestand", s.bestand, `opname-${s.n}.${eind}`);
  return form;
}

function vlaggenFormulier(sessie: string, vlaggen: readonly MeldbareVlag[]): FormData {
  const form = new FormData();
  form.set("sessie", sessie);
  form.set("vlaggen", vlaggen.join(","));
  return form;
}

export async function stuurOpname(eind: OpnameEind, o: UploadOpties): Promise<UploadUitslag> {
  const vlaggen: MeldbareVlag[] = [...eind.vlaggen];
  let verstuurd = 0;
  let mislukt = false;
  try {
    for (const seg of eind.segmenten) {
      const ok = await eenKeer(o, () => segmentFormulier(o.sessie, seg, vlaggen));
      if (ok) verstuurd++;
      else mislukt = true;
    }
    if (mislukt && !vlaggen.includes("upload-mislukt")) vlaggen.push("upload-mislukt");
    // geen bestand (geen video mogelijk) of iets mislukt: de vlaggen gaan apart mee, zodat het dossier het weet
    if (vlaggen.length > 0 && (eind.segmenten.length === 0 || mislukt)) {
      await eenKeer(o, () => vlaggenFormulier(o.sessie, vlaggen));
    }
  } catch {
    // dit mag nooit een fout geven
    mislukt = true;
    if (!vlaggen.includes("upload-mislukt")) vlaggen.push("upload-mislukt");
  }
  return { gelukt: !mislukt, vlaggen, verstuurd };
}
