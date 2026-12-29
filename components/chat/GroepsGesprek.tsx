"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Portal } from "./Portal";
import { Avatar } from "./Avatar";
import { fmtDuration } from "./shared";
import { makeRingback } from "./ringtone";
import { useChatTeksten } from "./ChatTekstenContext";
import { haalIceServers } from "./ice-servers";
import { vulIn } from "@/lib/i18n/vul-in";
import { IconMic, IconMicOff, IconPhoneDown, IconVideo, IconVideoOff } from "./icons";
import { GROEP_ALLEEN_MS, GROEP_BEL_MAX, biedtAan, tegelKolommen, type GroepMode } from "@/lib/chat/groepsgesprek";

// ---------------------------------------------------------------------------
// Groepsgesprek (29 dec 2026, zoals WhatsApp): tot vier mensen tegelijk, met tegels voor ieder (beeld of foto) en onderaan
// camera, microfoon en ophangen. Iedereen verbindt rechtstreeks met iedereen; van elk tweetal opent altijd de kleinste id de
// verbinding (biedtAan), zo bieden ze nooit tegelijk aan. Signalen via polling (app/api/inbox/[threadId]/groepsgesprek).
// Elke verbinding heeft een sessie-id: een signaal van een oude verbinding (na opnieuw verbinden) wordt genegeerd.
// ChatDock opent dit scherm; het gewone belscherm (CallOverlay) blijft voor gesprekken met één ander.
// ---------------------------------------------------------------------------

type Fase = "verbinden" | "live" | "vol" | "geenMicrofoon";

interface Peer {
  pc: RTCPeerConnection;
  sessie: string;
  /** kandidaten van de ander die vóór zijn beschrijving binnenkwamen */
  wachtrij: RTCIceCandidateInit[];
  /** de beschrijving van de ander staat */
  klaar: boolean;
  /** eigen kandidaten wachten tot het aanbod of antwoord verstuurd is (anders kent de ander de sessie nog niet) */
  uit: RTCIceCandidateInit[] | null;
  stream: MediaStream;
  sinds: number;
  /** ooit verbonden geweest: dan wacht een haperende verbinding op "failed" in plaats van meteen opnieuw te beginnen */
  ooitVerbonden: boolean;
}

interface Signaal {
  seq: number;
  from: string;
  to: string | null;
  type: string;
  data: unknown;
}

interface SignaalData {
  sessie?: string;
  sdp?: RTCSessionDescriptionInit;
  c?: RTCIceCandidateInit;
  cam?: boolean;
}

/** Een verbinding die zo lang niet op gang komt, begint de aanbieder opnieuw. */
const OPNIEUW_MS = 20_000;

const nieuweSessie = () => Math.random().toString(36).slice(2, 10);

async function groepPost(threadId: string, body: Record<string, unknown>): Promise<Response | null> {
  try {
    return await fetch(`/api/inbox/${threadId}/groepsgesprek`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      keepalive: body.type === "leave",
    });
  } catch {
    return null;
  }
}

/** De zender van de videolijn, die er altijd is (ook bij een spraakgesprek): camera aan of uit zonder opnieuw te verbinden. */
function videoZender(pc: RTCPeerConnection): RTCRtpSender | null {
  return pc.getTransceivers().find((t) => t.receiver.track?.kind === "video")?.sender ?? null;
}

function koppel(el: HTMLMediaElement | null, stream: MediaStream | null): void {
  if (el && stream && el.srcObject !== stream) el.srcObject = stream;
}

/** Eén deelnemer: zijn beeld als de camera aan staat, anders zijn foto. Het geluid speelt altijd, los van het beeld. */
function Tegel({
  userId,
  naam,
  rol,
  stream,
  beeld,
  eigen,
  avatars,
}: {
  userId: string;
  naam: string;
  rol: string;
  stream: MediaStream | null;
  beeld: boolean;
  eigen: boolean;
  avatars: Record<string, string>;
}) {
  return (
    <div className="relative min-h-0 overflow-hidden rounded-2xl bg-white/5">
      {beeld && stream ? (
        <video
          ref={(el) => koppel(el, stream)}
          autoPlay
          playsInline
          muted
          className={`h-full w-full object-cover ${eigen ? "-scale-x-100" : ""}`}
        />
      ) : (
        <div className="grid h-full place-items-center">
          <Avatar userId={userId} name={naam} role={rol} avatars={avatars} size={72} />
        </div>
      )}
      {!eigen && stream && <audio ref={(el) => koppel(el, stream)} autoPlay className="hidden" />}
      <span className="absolute bottom-2 left-2 max-w-[85%] truncate rounded-md bg-black/55 px-2 py-0.5 text-xs font-medium">{naam}</span>
    </div>
  );
}

function RondeKnop({ label, onClick, aan = false, rood = false, children }: { label: string; onClick: () => void; aan?: boolean; rood?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`grid h-14 w-14 flex-shrink-0 place-items-center rounded-full focus-visible:rounded-full transition active:scale-95 ${
        rood ? "bg-crit text-3xl text-white hover:brightness-110" : aan ? "bg-white text-2xl text-ink" : "bg-white/15 text-2xl text-white hover:bg-white/25"
      }`}
    >
      {children}
    </button>
  );
}

export function GroepsGesprek({
  threadId,
  callId: gegeven,
  mode,
  titel,
  ikId,
  avatars,
  onEnd,
}: {
  threadId: string;
  /** opgenomen vanuit "je wordt gebeld"; leeg = zelf starten (of meedoen met wat al loopt) */
  callId?: string | undefined;
  mode: GroepMode;
  titel: string;
  ikId: string;
  avatars: Record<string, string>;
  onEnd: () => void;
}) {
  const chat = useChatTeksten();
  const [fase, setFase] = useState<Fase>("verbinden");
  const [anderen, setAnderen] = useState<string[]>([]);
  const [namen, setNamen] = useState<Record<string, { name: string; role: string }>>({});
  const [streams, setStreams] = useState<Record<string, MediaStream>>({});
  const [camVan, setCamVan] = useState<Record<string, boolean>>({});
  const [eigen, setEigen] = useState<MediaStream | null>(null);
  const [muted, setMuted] = useState(false);
  const [camOn, setCamOn] = useState(mode === "video");
  const [secs, setSecs] = useState(0);
  const [ooitIemand, setOoitIemand] = useState(false);

  const lokaal = useRef<MediaStream | null>(null);
  const peers = useRef(new Map<string, Peer>());
  const ice = useRef<RTCIceServer[]>([]);
  const callRef = useRef<string | null>(gegeven ?? null);
  const since = useRef(0);
  const klaar = useRef(false);
  const bezig = useRef(false);
  const camRef = useRef(mode === "video");
  const alleenSinds = useRef(0);
  const bekend = useRef(new Set<string>());
  // er zit iemand in het gesprek van wie we de naam nog niet hebben: de volgende poll vraagt de namen mee
  const anderenOnbekend = useRef(true);

  /** Alles dicht: verbindingen, camera en microfoon; `afmelden` = de server laten weten dat je weg bent. */
  const ruimOp = useCallback(
    (afmelden: boolean) => {
      if (klaar.current) return;
      klaar.current = true;
      for (const p of peers.current.values()) p.pc.close();
      peers.current.clear();
      lokaal.current?.getTracks().forEach((t) => t.stop());
      lokaal.current = null;
      if (afmelden && callRef.current) void groepPost(threadId, { type: "leave", callId: callRef.current });
    },
    [threadId],
  );

  const ophangen = () => {
    ruimOp(true);
    onEnd();
  };

  const maakPeer = (id: string, sessie: string): Peer => {
    peers.current.get(id)?.pc.close();
    const pc = new RTCPeerConnection({ iceServers: ice.current });
    const peer: Peer = { pc, sessie, wachtrij: [], klaar: false, uit: [], stream: new MediaStream(), sinds: Date.now(), ooitVerbonden: false };
    pc.onicecandidate = (e) => {
      if (!e.candidate) return;
      const c = e.candidate.toJSON();
      if (peer.uit) peer.uit.push(c);
      else void groepPost(threadId, { type: "candidate", callId: callRef.current, to: id, data: { sessie, c } });
    };
    pc.ontrack = (e) => {
      if (!peer.stream.getTracks().includes(e.track)) peer.stream.addTrack(e.track);
      setStreams((s) => ({ ...s, [id]: peer.stream }));
    };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "connected") peer.ooitVerbonden = true;
      if (pc.connectionState === "failed" && peers.current.get(id) === peer) {
        pc.close();
        peers.current.delete(id);
      }
    };
    peers.current.set(id, peer);
    return peer;
  };

  /** Het aanbod of antwoord is verstuurd: nu mogen de eigen kandidaten erachteraan. */
  const verstuurUit = (id: string, peer: Peer) => {
    const uit = peer.uit ?? [];
    peer.uit = null;
    for (const c of uit) void groepPost(threadId, { type: "candidate", callId: callRef.current, to: id, data: { sessie: peer.sessie, c } });
  };

  const biedAan = async (id: string) => {
    const peer = maakPeer(id, nieuweSessie());
    const s = lokaal.current;
    const audio = s?.getAudioTracks()[0];
    const video = s?.getVideoTracks()[0];
    peer.pc.addTransceiver(audio ?? "audio", { direction: "sendrecv", ...(s ? { streams: [s] } : {}) });
    peer.pc.addTransceiver(video ?? "video", { direction: "sendrecv", ...(s ? { streams: [s] } : {}) });
    const offer = await peer.pc.createOffer();
    await peer.pc.setLocalDescription(offer);
    await groepPost(threadId, { type: "offer", callId: callRef.current, to: id, data: { sessie: peer.sessie, sdp: offer, cam: camRef.current } });
    verstuurUit(id, peer);
  };

  const verwerk = async (signalen: Signaal[]) => {
    for (const s of signalen) {
      const d = (s.data ?? {}) as SignaalData;
      try {
        if (s.type === "offer" && d.sdp && d.sessie) {
          const peer = maakPeer(s.from, d.sessie);
          if (typeof d.cam === "boolean") setCamVan((v) => ({ ...v, [s.from]: Boolean(d.cam) }));
          await peer.pc.setRemoteDescription(d.sdp);
          peer.klaar = true;
          const audio = lokaal.current?.getAudioTracks()[0];
          const video = lokaal.current?.getVideoTracks()[0];
          for (const t of peer.pc.getTransceivers()) {
            t.direction = "sendrecv";
            const spoor = t.receiver.track?.kind === "audio" ? audio : video;
            if (spoor) await t.sender.replaceTrack(spoor).catch(() => undefined);
          }
          const answer = await peer.pc.createAnswer();
          await peer.pc.setLocalDescription(answer);
          await groepPost(threadId, { type: "answer", callId: callRef.current, to: s.from, data: { sessie: d.sessie, sdp: answer, cam: camRef.current } });
          verstuurUit(s.from, peer);
          for (const c of peer.wachtrij.splice(0)) await peer.pc.addIceCandidate(c).catch(() => undefined);
        } else if (s.type === "answer" && d.sdp) {
          const peer = peers.current.get(s.from);
          if (!peer || peer.sessie !== d.sessie || peer.klaar) continue;
          if (typeof d.cam === "boolean") setCamVan((v) => ({ ...v, [s.from]: Boolean(d.cam) }));
          await peer.pc.setRemoteDescription(d.sdp);
          peer.klaar = true;
          for (const c of peer.wachtrij.splice(0)) await peer.pc.addIceCandidate(c).catch(() => undefined);
        } else if (s.type === "candidate" && d.c) {
          const peer = peers.current.get(s.from);
          if (!peer || peer.sessie !== d.sessie) continue;
          if (peer.klaar) await peer.pc.addIceCandidate(d.c).catch(() => undefined);
          else peer.wachtrij.push(d.c);
        } else if (s.type === "media") {
          setCamVan((v) => ({ ...v, [s.from]: Boolean(d.cam) }));
        }
      } catch {
        /* één mislukt signaal breekt het gesprek niet; de verbinding begint zo nodig opnieuw */
      }
    }
  };

  const ronde = async () => {
    const callId = callRef.current;
    if (klaar.current || bezig.current || !callId) return;
    bezig.current = true;
    try {
      const vraagNamen = anderenOnbekend.current;
      const r = await fetch(`/api/inbox/${threadId}/groepsgesprek?callId=${encodeURIComponent(callId)}&since=${since.current}${vraagNamen ? "&namen=1" : ""}`, { cache: "no-store" });
      if (klaar.current) return;
      if (r.status === 401 || r.status === 403 || r.status === 404) return ophangen();
      if (!r.ok) return;
      const d = (await r.json()) as { actief: boolean; leden: string[]; signalen: Signaal[]; volgende: number; namen?: Record<string, { name: string; role: string }> };
      if (!d.actief) return ophangen();
      since.current = d.volgende;
      if (d.namen) {
        for (const id of Object.keys(d.namen)) bekend.current.add(id);
        setNamen((n) => ({ ...n, ...d.namen }));
      }
      if (!d.leden.includes(ikId)) {
        // te lang stil geweest (tabblad op de achtergrond): opnieuw meedoen
        const j = await groepPost(threadId, { type: "join", callId });
        if (j?.status === 409) {
          ruimOp(false);
          setFase("vol");
          return;
        }
      }
      const andere = d.leden.filter((id) => id !== ikId);
      anderenOnbekend.current = andere.some((id) => !bekend.current.has(id));
      for (const [id, p] of peers.current) {
        if (!andere.includes(id)) {
          p.pc.close();
          peers.current.delete(id);
        }
      }
      await verwerk(d.signalen);
      for (const id of andere) {
        const p = peers.current.get(id);
        const vast = p && !p.ooitVerbonden && Date.now() - p.sinds > OPNIEUW_MS;
        if (biedtAan(ikId, id) && (!p || vast)) await biedAan(id);
      }
      setAnderen(andere);
      setStreams((s) => Object.fromEntries(Object.entries(s).filter(([id]) => andere.includes(id))));
      setFase("live");
      if (andere.length > 0) {
        alleenSinds.current = Date.now();
        setOoitIemand(true);
      } else if (Date.now() - alleenSinds.current > GROEP_ALLEEN_MS) {
        ophangen();
      }
    } catch {
      /* netwerkhapering: de volgende ronde probeert het weer */
    } finally {
      bezig.current = false;
    }
  };
  // Starten: microfoon (en camera), dan starten of meedoen, dan elke seconde de stand ophalen.
  useEffect(() => {
    klaar.current = false;
    let weg = false;
    let poll: ReturnType<typeof setInterval> | null = null;
    void (async () => {
      let s: MediaStream | null = null;
      try {
        s = await navigator.mediaDevices.getUserMedia({ audio: true, video: mode === "video" ? { facingMode: "user" } : false });
      } catch {
        if (mode === "video") {
          try {
            s = await navigator.mediaDevices.getUserMedia({ audio: true });
            camRef.current = false;
            setCamOn(false);
          } catch {
            s = null;
          }
        }
      }
      if (weg) {
        s?.getTracks().forEach((t) => t.stop());
        return;
      }
      if (!s) {
        setFase("geenMicrofoon");
        return;
      }
      lokaal.current = s;
      setEigen(s);
      ice.current = await haalIceServers();
      const r = callRef.current
        ? await groepPost(threadId, { type: "join", callId: callRef.current })
        : await groepPost(threadId, { type: "start", mode });
      if (weg) return;
      if (r?.status === 409) {
        ruimOp(false);
        setFase("vol");
        return;
      }
      if (!r?.ok) {
        ruimOp(false);
        onEnd();
        return;
      }
      callRef.current = ((await r.json()) as { callId: string }).callId;
      alleenSinds.current = Date.now();
      void ronde();
      poll = setInterval(() => void ronde(), 1000);
    })();
    return () => {
      weg = true;
      if (poll) clearInterval(poll);
      ruimOp(true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Tabblad dicht of weg: toch afmelden (sendBeacon komt ook bij het sluiten nog aan), anders zie je nog 20 s een lege tegel.
  useEffect(() => {
    const weg = () => {
      const c = callRef.current;
      if (!c || klaar.current) return;
      const body = new Blob([JSON.stringify({ type: "leave", callId: c })], { type: "text/plain" }); // tekst: altijd toegestaan voor sendBeacon
      navigator.sendBeacon?.(`/api/inbox/${threadId}/groepsgesprek`, body);
    };
    window.addEventListener("pagehide", weg);
    return () => window.removeEventListener("pagehide", weg);
  }, [threadId]);

  // de tijd loopt vanaf het moment dat er iemand anders bij kwam
  useEffect(() => {
    if (!ooitIemand) return;
    const id = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [ooitIemand]);

  // wie zelf belde, hoort de kiestoon tot er iemand meedoet
  useEffect(() => {
    if (gegeven || fase !== "live" || ooitIemand) return;
    const ringer = makeRingback();
    ringer.start();
    return () => ringer.stop();
  }, [gegeven, fase, ooitIemand]);

  const wisselMicrofoon = () => {
    const nieuw = !muted;
    lokaal.current?.getAudioTracks().forEach((t) => {
      t.enabled = !nieuw;
    });
    setMuted(nieuw);
  };

  const wisselCamera = async () => {
    const s = lokaal.current;
    if (!s) return;
    if (camRef.current) {
      for (const t of s.getVideoTracks()) {
        t.stop();
        s.removeTrack(t);
      }
      for (const p of peers.current.values()) await videoZender(p.pc)?.replaceTrack(null).catch(() => undefined);
      camRef.current = false;
      setCamOn(false);
    } else {
      let spoor: MediaStreamTrack | undefined;
      try {
        spoor = (await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } })).getVideoTracks()[0];
      } catch {
        return;
      }
      if (!spoor || klaar.current) {
        spoor?.stop();
        return;
      }
      s.addTrack(spoor);
      for (const p of peers.current.values()) await videoZender(p.pc)?.replaceTrack(spoor).catch(() => undefined);
      camRef.current = true;
      setCamOn(true);
    }
    // een nieuw object, zodat het eigen beeld opnieuw tekent
    setEigen(new MediaStream(s.getTracks()));
    if (callRef.current) void groepPost(threadId, { type: "media", callId: callRef.current, data: { cam: camRef.current } });
  };

  const totaal = 1 + anderen.length;
  const status =
    fase === "verbinden"
      ? chat.bel.statusVerbinden
      : anderen.length === 0
        ? chat.bel.groepWachten
        : `${vulIn(chat.bel.groepAantal, { aantal: totaal })} · ${fmtDuration(secs)}`;

  return (
    <Portal>
      <div role="dialog" aria-label={chat.bel.groepsgesprek} className="fixed inset-0 z-[2100] flex flex-col bg-[#0b0f0e] text-white">
        <div className="flex items-center gap-3 px-4 pb-2 pt-[calc(0.75rem+env(safe-area-inset-top))]">
          <div className="min-w-0 flex-1">
            <p className="truncate text-base font-semibold">{titel || chat.bel.groepsgesprek}</p>
            <p className="truncate text-xs text-white/60">{status}</p>
          </div>
          {fase === "live" && (
            <span className="text-xs tabular-nums text-white/50">
              {totaal}/{GROEP_BEL_MAX}
            </span>
          )}
        </div>

        {fase === "vol" || fase === "geenMicrofoon" ? (
          <div className="grid flex-1 place-items-center px-6 text-center">
            <div>
              <p className="text-base font-semibold" role="alert">
                {fase === "vol" ? vulIn(chat.bel.groepVol, { max: GROEP_BEL_MAX }) : chat.bel.geenToegangTitel}
              </p>
              {fase === "geenMicrofoon" && (
                <p className="mx-auto mt-1.5 max-w-sm text-sm text-white/60">{mode === "video" ? chat.bel.geenToegangVideo : chat.bel.geenToegangAudio}</p>
              )}
              <button type="button" onClick={onEnd} className="btn-primary mt-5">
                {chat.bel.sluiten}
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className={`grid min-h-0 flex-1 auto-rows-fr gap-2 px-2 ${tegelKolommen(totaal) === 1 ? "grid-cols-1" : "grid-cols-2"}`}>
              <Tegel userId={ikId} naam={chat.bel.groepJij} rol="freelancer" stream={eigen} beeld={camOn} eigen avatars={avatars} />
              {anderen.map((id) => (
                <Tegel
                  key={id}
                  userId={id}
                  naam={namen[id]?.name ?? "…"}
                  rol={namen[id]?.role ?? "freelancer"}
                  stream={streams[id] ?? null}
                  beeld={Boolean(camVan[id])}
                  eigen={false}
                  avatars={avatars}
                />
              ))}
            </div>
            <div className="flex items-center justify-center gap-5 px-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-4">
              <RondeKnop label={camOn ? chat.bel.videoUit : chat.bel.videoAan} onClick={() => void wisselCamera()} aan={!camOn}>
                {camOn ? <IconVideo /> : <IconVideoOff />}
              </RondeKnop>
              <RondeKnop label={muted ? chat.bel.microfoonAan : chat.bel.microfoonUit} onClick={wisselMicrofoon} aan={muted}>
                {muted ? <IconMicOff /> : <IconMic />}
              </RondeKnop>
              <RondeKnop label={chat.bel.ophangen} onClick={ophangen} rood>
                <IconPhoneDown />
              </RondeKnop>
            </div>
          </>
        )}
      </div>
    </Portal>
  );
}
