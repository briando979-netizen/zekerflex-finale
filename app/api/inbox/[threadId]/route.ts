import { after, NextResponse } from "next/server";
import { z } from "zod";
import { schoneGolf } from "@/lib/chat/spraak";
import { requirePrincipal } from "@/lib/auth";
import { inKijkSessie } from "@/lib/auth/demo-sessie";
import { AppError, toErrorBody } from "@/lib/errors";
import {
  canAccess,
  getMessageById,
  getMessages,
  getThread,
  isReadByOthers,
  markThreadRead,
  metLiveStand,
  postMessage,
  previewText,
  type MessageExtra,
} from "@/lib/messaging/store";
import { anyPlatformAdmin, isPlatformAdmin, userDirectory } from "@/lib/messaging/contacts";
import { getPresence, touchPresence, touchVisible } from "@/lib/messaging/presence";
import { getUserAvatars } from "@/lib/profile/store";
import { getChatSettings } from "@/lib/messaging/settings";
import { maybeAutoReply } from "@/lib/messaging/auto-reply";
import { notifyNewMessage } from "@/lib/messaging/notify";
import { ownChatUpload } from "@/lib/messaging/media";
import { isVideoType } from "@/lib/messaging/bijlage";
import { blockedBetween, checkChatPin, clearUnreadMark, getChatPrefs, hiddenIn, isMuted, visibleFrom } from "@/lib/messaging/thread-prefs";
import { chatPrivacy } from "@/lib/messaging/settings";
import { disappearCutoff } from "@/lib/messaging/store";
import { scanChatMessage } from "@/lib/agenda/scan";
import { maakPeiling, POLL_MAX_OPTIONS, POLL_MIN_OPTIONS, POLL_OPTION_MAX } from "@/lib/messaging/poll";
import { geldigeVermeldingen, VERMELDING_MAX } from "@/lib/messaging/vermelding";
import { maakLinkVoorbeeld } from "@/lib/messaging/link-voorbeeld-ophalen";
import { bekendenVan } from "@/lib/messaging/bekenden";
import { isZakelijk } from "@/lib/messaging/zakelijk-rol";
import { maakAfspraak } from "@/lib/messaging/afspraak";
import { startLive } from "@/lib/messaging/live-locatie";
import { isSticker } from "@/lib/messaging/stickers";
import { BERICHT_MAX } from "@/lib/chat/lange-tekst";
import { berichtStatus } from "@/lib/chat/leesstatus";
import { lijstVersie, sinceUitUrl } from "@/lib/messaging/poll-versie";
import { standMetBerichten, SUPPORT_AI_ID, supportModus, type SupportVoorClient } from "@/lib/messaging/support-stand";
import { supportMedewerkerSchrijft, supportNaBericht } from "@/lib/messaging/support-ai";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/inbox/:id — full conversation; marks it read for the caller.
// ?since=<versie> (14 nov): is de lijst (berichten, reacties, bewerkingen, gelezen-vinkjes, peilingen, vastgezet) sinds
// die versie niet veranderd, dan alleen { ongewijzigd, versie, presence }. Zonder since precies het oude antwoord, plus `versie`.
export async function GET(req: Request, props: { params: Promise<{ threadId: string }> }): Promise<NextResponse> {
  const params = await props.params;
  try {
    const p = await requirePrincipal();
    // meekijken ("Bekijk als" of voorbeeld) laat geen sporen na: niet online, geen leesbevestiging (29 dec 2026)
    const kijkt = await inKijkSessie().catch(() => false);
    // ?melding=1: de knop "Gelezen" onder een pushmelding (public/sw.js) markeert het gesprek als gelezen, zonder je online te tonen
    const uitMelding = new URL(req.url).searchParams.get("melding") === "1";
    if (!kijkt && !uitMelding) await touchPresence(p.userId);
    if (!kijkt && new URL(req.url).searchParams.get("visible") === "1") await touchVisible(p.userId);
    const admin = await isPlatformAdmin(p.userId);
    const thread = await getThread(params.threadId);
    if (!thread || !canAccess(thread, p.userId, admin)) {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: "Gesprek niet gevonden" } }, { status: 404 });
    }

    const prefs = await getChatPrefs(p.userId);
    if (prefs.locked.includes(thread.id) && !(await checkChatPin(p.userId, req.headers.get("x-chat-pin")))) {
      return NextResponse.json({ error: { code: "LOCKED", message: "Deze chat is vergrendeld." } }, { status: 423 });
    }
    const cut = disappearCutoff(thread);
    const own = visibleFrom(prefs, thread.id);
    const from = own && cut ? (own > cut ? own : cut) : (own ?? cut);
    const hidden = hiddenIn(prefs, thread.id); // "Verwijderen voor mij"
    // live locatie: de laatste plek uit de eigen sleutel per deling (en een verlopen deling wordt gesloten)
    const messages = await metLiveStand((await getMessages(thread.id, 400)).filter((m) => (!from || m.at > from) && !hidden.has(m.id)));
    // ?seen=0: the tab is in the background, so nobody reads it yet (no read receipt, unread stays)
    if (!kijkt && new URL(req.url).searchParams.get("seen") !== "0") {
      const gelezenOp = await markThreadRead(thread.id, p.userId);
      // de eigen leesstand telt meteen mee in readByOthers en dus in de versie; anders is de poll na elk nieuw bericht van de
      // ander nog één keer onnodig volledig (livetest 14 nov: stap 6 gaf de hele lijst terug)
      if (gelezenOp) thread.reads[p.userId] = gelezenOp;
      if (prefs.unreadMark.includes(thread.id)) await clearUnreadMark(p.userId, thread.id); // "Markeer als ongelezen" is voorbij
    }
    const other = thread.kind === "direct" ? thread.participants.find((u) => u !== p.userId) ?? null : null;
    const blocked = other ? await blockedBetween(p.userId, other) : null;

    const ids = new Set<string>(thread.participants);
    messages.forEach((m) => ids.add(m.from));
    // supportchat: antwoordt de assistent of een medewerker (lib/messaging/support-stand.ts)
    const supportStand = thread.kind === "support" ? standMetBerichten(thread.meta.support, messages, thread.participants[0] ?? "") : undefined;
    const supportModusNu = thread.kind === "support" ? supportModus(supportStand) : null;
    const supportDoor = supportModusNu === "mens" ? supportStand?.mens?.door : undefined;
    if (supportDoor) ids.add(supportDoor);
    const [directory, presence, avatars, settings] = await Promise.all([
      userDirectory([...ids]).then((m) => Object.fromEntries(m)),
      getPresence([...ids]),
      getUserAvatars([...ids]),
      getChatSettings(p.userId, { zakelijk: isZakelijk(p) }),
    ]);

    // de assistent heeft geen account: zijn berichten staan op naam van ZekerFlex Support
    if (thread.kind === "support") directory[SUPPORT_AI_ID] = { userId: SUPPORT_AI_ID, name: "ZekerFlex Support", role: "support", meta: "ZekerFlex" };
    const support: SupportVoorClient | null = supportModusNu
      ? { modus: supportModusNu, door: supportDoor ? (directory[supportDoor]?.name ?? null) : null }
      : null;

    const privacy = await chatPrivacy([...ids, p.userId]);
    // afgeleverd (twee grijze vinkjes) leunt op het echte "laatst gezien": dus de stand van vóór het privacyfilter hieronder
    // (dat vervangt items, het verandert ze niet; lib/chat/leesstatus.ts)
    const gezien = { ...presence };
    for (const id of privacy.hideOnline) if (id !== p.userId && presence[id]) presence[id] = { online: false, lastSeen: null };

    const berichten = messages.map(({ afgespeeld, ...m }) => ({
      ...m,
      // spraakbericht afgespeeld (de blauwe microfoon): dezelfde regel als leesbevestigingen; wie ze uit heeft, ziet en geeft ze niet
      ...(m.kind === "voice"
        ? {
            beluisterd: !privacy.noReceipts.has(p.userId) && (afgespeeld ?? []).some((uid) => uid !== m.from && !privacy.noReceipts.has(uid)),
            doorMijBeluisterd: (afgespeeld ?? []).includes(p.userId),
          }
        : {}),
      // leesbevestigingen: off for me → I see none; others with them off don't count
      readByOthers:
        !privacy.noReceipts.has(p.userId) &&
        Object.entries(thread.reads).some(
          ([uid, ts]) => uid !== m.from && !privacy.noReceipts.has(uid) && new Date(ts).getTime() >= new Date(m.at).getTime(),
        ),
      // eigen bericht: is het bij een ontvanger binnen (twee grijze vinkjes), in hetzelfde poll-antwoord (lib/chat/leesstatus.ts)
      ...(m.from === p.userId && m.kind !== "system"
        ? {
            afgeleverd:
              berichtStatus({
                van: m.from,
                op: m.at,
                ontvangers: thread.participants,
                gelezen: thread.reads,
                laatstGezien: gezien,
                zonderLeesbewijs: privacy.noReceipts,
                kijker: p.userId,
              }) !== "verzonden",
          }
        : {}),
    }));
    const pinned = (() => {
      const pid = thread.meta.pinnedMessageId;
      if (!pid) return null;
      const pm = messages.find((mm) => mm.id === pid);
      return pm && !pm.deleted ? { id: pm.id, excerpt: previewText(pm).slice(0, 80) } : null;
    })();
    // alles wat de client van de lijst toont zit in de versie; aanwezigheid en namen niet (die gaan altijd mee)
    const versie = lijstVersie({ berichten, pinned, participants: thread.participants, subject: thread.meta.subject ?? null, title: thread.meta.title ?? null, blocked, disappearDays: thread.meta.disappearDays ?? 0, support });
    if (sinceUitUrl(req.url) === versie) return NextResponse.json({ ongewijzigd: true, versie, presence });

    return NextResponse.json({
      versie,
      thread: {
        id: thread.id,
        kind: thread.kind,
        subject: thread.meta.subject ?? null,
        title: thread.meta.title ?? null,
        communityId: thread.meta.communityId ?? null,
        ownerId: thread.meta.ownerId ?? null,
        shiftId: thread.meta.shiftId ?? null,
        shiftTitle: thread.meta.shiftTitle ?? null,
        branch: thread.meta.branch ?? null,
        participants: thread.participants,
      },
      me: { userId: p.userId, isAdmin: admin },
      directory,
      presence,
      avatars,
      settings: { quickReplies: settings.quickReplies },
      prefs: {
        archived: prefs.archived.includes(thread.id),
        muted: isMuted(prefs, thread.id),
        locked: prefs.locked.includes(thread.id),
        favorite: prefs.favorites.includes(thread.id),
        lists: Object.entries(prefs.lists).filter(([, ids]) => ids.includes(thread.id)).map(([n]) => n),
        blocked,
      },
      messages: berichten,
      disappearDays: thread.meta.disappearDays ?? 0,
      pinned,
      support,
    });
  } catch (err) {
    const { status, body } = toErrorBody(err);
    return NextResponse.json(body, { status });
  }
}

const sendSchema = z.object({
  text: z.string().trim().max(BERICHT_MAX).optional().default(""),
  kind: z.enum(["text", "voice", "file", "image", "location", "call", "poll", "contact", "afspraak", "sticker"]).optional().default("text"),
  attachment: z
    .object({
      mediaId: z.string().min(1).max(64),
      filename: z.string().min(1).max(200),
      mimeType: z.string().min(1).max(120),
      sizeBytes: z.number().int().nonnegative(),
      durationSec: z.number().nonnegative().optional(),
      // spraakbericht: de geluidsgolf (lib/chat/spraak.ts), 48 staafjes van 0..31
      golf: z.array(z.number().int().min(0).max(31)).max(64).optional(),
      // rond videobericht (lib/chat/videobericht.ts): alleen bij een video als bestand
      rond: z.literal(true).optional(),
    })
    .optional(),
  location: z
    .object({
      lat: z.number().gte(-90).lte(90),
      lng: z.number().gte(-180).lte(180),
      label: z.string().max(160).optional(),
      // live locatie: 15 min, 1 uur of 8 uur (lib/messaging/live-locatie.ts)
      live: z.object({ minuten: z.number().int() }).optional(),
    })
    .optional(),
  call: z
    .object({
      mode: z.enum(["audio", "video", "screen"]),
      status: z.enum(["started", "ended", "missed", "declined"]),
      durationSec: z.number().int().nonnegative().optional(),
    })
    .optional(),
  replyToId: z.string().min(1).max(64).optional(),
  // kind "poll": de vraag is `text`; maakPeiling ruimt lege en dubbele keuzes op
  poll: z
    .object({
      options: z.array(z.string().max(POLL_OPTION_MAX)).min(POLL_MIN_OPTIONS).max(POLL_MAX_OPTIONS),
      multi: z.boolean().optional().default(false),
    })
    .optional(),
  // @vermeldingen in een groep (userIds); de server houdt alleen leden van het gesprek over
  mentions: z.array(z.string().min(1).max(40)).max(VERMELDING_MAX).optional(),
  // kind "image": maar één keer te bekijken (zoals WhatsApp)
  eenmalig: z.boolean().optional(),
  // kind "contact": wie je deelt; de server zet de naam erbij
  contact: z.object({ userId: z.string().min(1).max(40) }).optional(),
  // kind "afspraak": begin in Nederlandse tijd (datetime-local), duur in minuten, plek; de titel is text
  afspraak: z.object({ begin: z.string().max(20), duur: z.number().int().min(15).max(1440), plek: z.string().max(200).optional() }).optional(),
  // kind "sticker": een id uit de eigen set (lib/messaging/stickers.ts)
  sticker: z.string().max(40).optional(),
});

// POST /api/inbox/:id — send a message (text, voice, file, image, location, call log).
export async function POST(request: Request, props: { params: Promise<{ threadId: string }> }): Promise<NextResponse> {
  const params = await props.params;
  try {
    const p = await requirePrincipal();
    const admin = await isPlatformAdmin(p.userId);
    const thread = await getThread(params.threadId);
    if (!thread || !canAccess(thread, p.userId, admin)) {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: "Gesprek niet gevonden" } }, { status: 404 });
    }
    const input = sendSchema.parse(
      await request.json().catch(() => {
        throw AppError.validation("Het verzoek kwam niet goed aan. Vernieuw de pagina en probeer het opnieuw.");
      }),
    );

    if (thread.kind === "direct") {
      const other = thread.participants.find((u) => u !== p.userId);
      const blocked = other ? await blockedBetween(p.userId, other) : null;
      if (blocked === "me") throw AppError.forbidden("Je hebt deze persoon geblokkeerd. Deblokkeer om berichten te sturen.");
      if (blocked === "them") throw AppError.forbidden("Je kunt deze persoon geen berichten sturen.");
    }
    if (input.kind === "text" && !input.text.trim()) {
      throw AppError.validation("Leeg bericht");
    }
    if (input.kind === "voice" || input.kind === "file" || input.kind === "image") {
      if (!input.attachment) throw AppError.validation("Bijlage ontbreekt");
    }
    if (input.kind === "location" && !input.location) throw AppError.validation("Locatie ontbreekt");
    if (input.kind === "call" && !input.call) throw AppError.validation("Gespreksinfo ontbreekt");

    const extra: MessageExtra = {};
    let text = input.text;
    if (input.kind === "image" && input.eenmalig) extra.eenmalig = true;
    if (input.kind === "sticker") {
      if (!isSticker(input.sticker)) throw AppError.validation("Deze sticker bestaat niet.");
      extra.sticker = input.sticker;
      text = "";
    }
    if (input.kind === "afspraak") {
      const a = input.afspraak ? maakAfspraak(input.text, input.afspraak.begin, input.afspraak.duur, input.afspraak.plek) : null;
      if (!a) throw AppError.validation("Een afspraak heeft een titel en een tijd tussen gisteren en over een jaar.");
      extra.afspraak = a.afspraak;
      text = a.titel;
    }
    if (input.kind === "contact") {
      // alleen iemand met wie je zelf in contact staat (zo geef je niemand door die je niet kent); de naam komt van de server
      const wie = input.contact?.userId;
      if (!wie || wie === p.userId || !(await bekendenVan(p.userId)).has(wie)) throw AppError.validation("Je kunt alleen iemand delen met wie je zelf in contact staat.");
      const naam = (await userDirectory([wie])).get(wie)?.name;
      if (!naam) throw AppError.validation("Deze persoon bestaat niet (meer).");
      extra.contact = { userId: wie, naam };
      text = naam;
    }
    if (thread.kind === "group") {
      const genoemd = geldigeVermeldingen(input.mentions, thread.participants, p.userId);
      if (genoemd.length) extra.mentions = genoemd;
    }
    if (input.kind === "poll") {
      const peiling = input.poll ? maakPeiling(input.text, input.poll.options, input.poll.multi) : null;
      if (!peiling) throw AppError.validation("Een peiling heeft een vraag en minstens twee verschillende keuzes.");
      text = peiling.question;
      extra.poll = peiling.poll;
    }
    if (input.attachment) {
      // Only what this user just uploaded in this thread: an upload id from elsewhere
      // (an ID photo, an invoice) must not be pulled into a chat and read through it.
      const own = await ownChatUpload(input.attachment.mediaId, thread.id, p.userId);
      if (!own) throw AppError.forbidden("Deze bijlage hoort niet bij dit gesprek.");
      extra.attachment = {
        mediaId: own.mediaId,
        filename: own.filename,
        mimeType: own.mimeType,
        sizeBytes: own.sizeBytes,
        ...(input.attachment.durationSec != null ? { durationSec: input.attachment.durationSec } : {}),
        ...(input.kind === "voice" && schoneGolf(input.attachment.golf) ? { golf: schoneGolf(input.attachment.golf)! } : {}),
        ...(input.kind === "file" && input.attachment.rond && isVideoType(own.mimeType) ? { rond: true as const } : {}),
      };
    }
    if (input.location) {
      extra.location = {
        lat: input.location.lat,
        lng: input.location.lng,
        ...(input.location.label ? { label: input.location.label } : {}),
      };
      if (input.location.live) {
        const live = startLive(input.location.live.minuten);
        if (!live) throw AppError.validation("Live locatie deel je 15 minuten, 1 uur of 8 uur.");
        extra.location.live = live;
      }
    }
    if (input.call) {
      extra.call = {
        mode: input.call.mode,
        status: input.call.status,
        ...(input.call.durationSec != null ? { durationSec: input.call.durationSec } : {}),
      };
    }
    if (input.replyToId) {
      const target = await getMessageById(thread.id, input.replyToId);
      if (target) {
        extra.replyTo = {
          id: target.id,
          from: target.from,
          excerpt: previewText(target).slice(0, 120),
          kind: target.kind,
        };
      }
    }

    // An admin replying on a support thread posts as "ZekerFlex Support". Dat is ook overnemen: de assistent zwijgt dan
    // (lib/messaging/support-ai.ts), eerst, zodat de systeemregel "een medewerker helpt je" vóór het antwoord staat.
    const medewerker = thread.kind === "support" && admin && !thread.participants.includes(p.userId);
    if (medewerker) await supportMedewerkerSchrijft(thread, p.userId).catch(() => undefined);
    const from = medewerker ? (await anyPlatformAdmin()) ?? p.userId : p.userId;

    const msg = await postMessage(thread.id, from, text, input.kind, extra);

    // auto-reply for 1-on-1 threads (skipped for call logs)
    if (thread.kind === "direct" && input.kind !== "call") {
      const other = thread.participants.find((id) => id !== from);
      if (other) void maybeAutoReply(thread.id, other, from);
    }
    // de gebruiker schrijft zijn supportgesprek: eerst de assistent, die zelf de beheerders meldt als het bij hen ligt
    if (thread.kind === "support" && thread.participants[0] === p.userId && input.kind !== "call") after(() => supportNaBericht(thread.id, msg, p));
    else after(() => notifyNewMessage(thread, msg));
    after(() => scanChatMessage(thread, msg));
    if (input.kind === "text") after(() => maakLinkVoorbeeld(thread.id, msg));

    return NextResponse.json({ message: msg }, { status: 201 });
  } catch (err) {
    const { status, body } = toErrorBody(err);
    return NextResponse.json(body, { status });
  }
}
