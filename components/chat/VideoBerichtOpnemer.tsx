"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Portal } from "./Portal";
import { useChatTeksten } from "./ChatTekstenContext";
import { VIDEOBERICHT_BITS, VIDEOBERICHT_MAX_SEC, videoberichtFormaat, videoberichtType } from "@/lib/chat/videobericht";

/**
 * Een rond videobericht opnemen, zoals bij WhatsApp: de voorcamera in een rondje, tikken om op te nemen, nog een keer tikken
 * om te versturen; na een minuut gaat hij vanzelf. Annuleren gooit de opname weg. Camera en microfoon gaan uit zodra het
 * venster dicht is.
 */
export function VideoBerichtOpnemer({
  onKlaar,
  onAnnuleer,
}: {
  onKlaar: (v: { blob: Blob; sec: number; type: string }) => void;
  onAnnuleer: () => void;
}) {
  const t = useChatTeksten().composer;
  const beeld = useRef<HTMLVideoElement>(null);
  const stroom = useRef<MediaStream | null>(null);
  const opnemer = useRef<MediaRecorder | null>(null);
  const stukken = useRef<Blob[]>([]);
  const begin = useRef(0);
  const versturen = useRef(false);
  const [stand, setStand] = useState<"laden" | "klaar" | "opnemen" | "fout">("laden");
  const [sec, setSec] = useState(0);

  useEffect(() => {
    let weg = false;
    const vraag = async () => {
      try {
        const s = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user", width: { ideal: 480 }, height: { ideal: 480 } },
          audio: true,
        });
        if (weg) {
          s.getTracks().forEach((tr) => tr.stop());
          return;
        }
        stroom.current = s;
        if (beeld.current) {
          beeld.current.srcObject = s;
          void beeld.current.play().catch(() => undefined);
        }
        setStand("klaar");
      } catch {
        if (!weg) setStand("fout");
      }
    };
    void vraag();
    return () => {
      weg = true;
      versturen.current = false;
      if (opnemer.current?.state === "recording") opnemer.current.stop();
      stroom.current?.getTracks().forEach((tr) => tr.stop());
    };
  }, []);

  const stop = useCallback((verstuur: boolean) => {
    versturen.current = verstuur;
    if (opnemer.current?.state === "recording") opnemer.current.stop();
  }, []);

  const start = () => {
    const s = stroom.current;
    if (!s || typeof MediaRecorder === "undefined") {
      setStand("fout");
      return;
    }
    const formaat = videoberichtFormaat((m) => MediaRecorder.isTypeSupported(m));
    let r: MediaRecorder;
    try {
      r = new MediaRecorder(s, formaat ? { mimeType: formaat, videoBitsPerSecond: VIDEOBERICHT_BITS } : { videoBitsPerSecond: VIDEOBERICHT_BITS });
    } catch {
      setStand("fout");
      return;
    }
    stukken.current = [];
    r.ondataavailable = (e) => {
      if (e.data.size > 0) stukken.current.push(e.data);
    };
    r.onstop = () => {
      const duur = Math.max(1, Math.round((Date.now() - begin.current) / 1000));
      const type = videoberichtType(r.mimeType || formaat);
      const blob = new Blob(stukken.current, { type });
      stukken.current = [];
      if (versturen.current && blob.size > 0) onKlaar({ blob, sec: Math.min(duur, VIDEOBERICHT_MAX_SEC), type });
    };
    opnemer.current = r;
    begin.current = Date.now();
    versturen.current = true;
    r.start(500);
    setSec(0);
    setStand("opnemen");
  };

  // de teller, en na een minuut vanzelf versturen
  useEffect(() => {
    if (stand !== "opnemen") return;
    const i = setInterval(() => {
      const s = Math.floor((Date.now() - begin.current) / 1000);
      setSec(s);
      if (s >= VIDEOBERICHT_MAX_SEC) stop(true);
    }, 250);
    return () => clearInterval(i);
  }, [stand, stop]);

  const mmss = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
  return (
    <Portal>
      <div role="dialog" aria-modal="true" aria-label={t.menuVideobericht} className="fixed inset-0 z-[95] flex flex-col items-center justify-center gap-5 bg-black/85 px-6 text-white">
        {stand === "fout" ? (
          <p role="alert" className="max-w-xs text-center text-sm">
            {t.videoberichtGeenCamera}
          </p>
        ) : (
          <>
            <div className={`relative h-64 w-64 overflow-hidden rounded-full bg-black ring-4 ${stand === "opnemen" ? "ring-crit" : "ring-white/30"}`}>
              <video ref={beeld} autoPlay playsInline muted className="h-full w-full -scale-x-100 object-cover" />
            </div>
            <p className="text-sm tabular-nums text-white/80" aria-live="polite">
              {stand === "opnemen" ? `${mmss} / 1:00` : t.videoberichtUitleg}
            </p>
          </>
        )}
        <div className="flex items-center gap-6">
          <button
            type="button"
            onClick={() => {
              stop(false);
              onAnnuleer();
            }}
            className="rounded-full bg-white/15 px-5 py-2.5 text-sm font-semibold hover:bg-white/25"
          >
            {t.videoberichtAnnuleren}
          </button>
          {stand !== "fout" && (
            <button
              type="button"
              disabled={stand === "laden"}
              onClick={() => (stand === "opnemen" ? stop(true) : start())}
              aria-label={stand === "opnemen" ? t.videoberichtVersturen : t.videoberichtOpnemen}
              title={stand === "opnemen" ? t.videoberichtVersturen : t.videoberichtOpnemen}
              className="grid h-16 w-16 place-items-center rounded-full bg-crit shadow-lift transition active:scale-95 disabled:opacity-50"
            >
              {stand === "opnemen" ? <span className="h-6 w-6 rounded-sm bg-white" aria-hidden /> : <span className="h-6 w-6 rounded-full bg-white" aria-hidden />}
            </button>
          )}
        </div>
      </div>
    </Portal>
  );
}
