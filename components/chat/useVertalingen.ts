"use client";

import { useEffect, useRef, useState } from "react";
import { moetVertalen, VERTAAL_MAX_PER_KEER } from "@/lib/chat/vertalen-regels";
import type { Msg } from "./shared";

// ---------------------------------------------------------------------------
// Berichten van anderen vanzelf in de app-taal van de lezer (25 dec 2026, lib/chat/vertalen.ts). Vraagt per gesprek alleen
// wat nog niet gevraagd is (bericht + inhoud: een bewerkt bericht gaat opnieuw), en nooit tijdens een lopende vraag.
// Zonder `taal` doet hij niets. De poll van het gesprek blijft hierdoor onaangeroerd (geen vertraging bij het openen).
// ---------------------------------------------------------------------------

const OPNIEUW_NA_MS = 60_000;

export function useVertalingen({ threadId, messages, myUserId, taal }: { threadId: string | null; messages: Msg[]; myUserId: string | null; taal: string | undefined }): Record<string, string> {
  const [vertalingen, setVertalingen] = useState<Record<string, string>>({});
  const gevraagd = useRef(new Set<string>());
  const bezig = useRef(false);
  const rustTot = useRef(0);
  const [tik, setTik] = useState(0);
  // het gesprek dat nu open is: een antwoord voor een vorig gesprek wordt niet meer getoond
  const huidig = useRef(threadId);

  // een ander gesprek: opnieuw beginnen
  useEffect(() => {
    huidig.current = threadId;
    gevraagd.current = new Set();
    setVertalingen({});
  }, [threadId]);

  useEffect(() => {
    if (!taal || !threadId || !myUserId || bezig.current || Date.now() < rustTot.current) return;
    const nieuw = messages
      .filter((m) => !m.pending && !m.failed && moetVertalen(m, myUserId) && !gevraagd.current.has(`${m.id}:${m.text}`))
      .slice(-VERTAAL_MAX_PER_KEER);
    if (nieuw.length === 0) return;
    for (const m of nieuw) gevraagd.current.add(`${m.id}:${m.text}`);
    bezig.current = true;
    const voorGesprek = threadId;
    void (async () => {
      try {
        const res = await fetch(`/api/inbox/${encodeURIComponent(threadId)}/vertaal`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ ids: nieuw.map((m) => m.id), taal }),
        });
        if (res.status === 429) rustTot.current = Date.now() + OPNIEUW_NA_MS;
        if (!res.ok) return;
        const data = (await res.json().catch(() => null)) as { vertalingen?: Record<string, string>; later?: string[] } | null;
        if (!data) return;
        // mislukt bij het model: over een minuut mag het nog eens
        if (data.later?.length) {
          const terug = new Set(data.later);
          setTimeout(() => {
            for (const m of nieuw) if (terug.has(m.id)) gevraagd.current.delete(`${m.id}:${m.text}`);
            setTik((t) => t + 1);
          }, OPNIEUW_NA_MS);
        }
        if (data.vertalingen && Object.keys(data.vertalingen).length > 0) {
          const binnen = data.vertalingen;
          if (huidig.current === voorGesprek) setVertalingen((v) => ({ ...v, ...binnen }));
        }
      } catch {
        /* geen netwerk: dan het origineel */
      } finally {
        bezig.current = false;
        // wat er tijdens deze vraag binnenkwam, alsnog meenemen
        setTik((t) => t + 1);
      }
    })();
  }, [messages, threadId, myUserId, taal, tik]);

  return vertalingen;
}
