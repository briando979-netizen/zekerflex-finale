import { withUsage } from "@/lib/ops/usage";
import { after, NextResponse } from "next/server";
import { z } from "zod";
import { requirePrincipal } from "@/lib/auth";
import { inKijkSessie } from "@/lib/auth/demo-sessie";
import { AppError, toErrorBody } from "@/lib/errors";
import {
  ensureDirectThread,
  ensureSupportThread,
  getMessages,
  listThreadsForUser,
  postMessage,
  unreadForUser,
  type ChatThread,
} from "@/lib/messaging/store";
import { isPlatformAdmin, resolveShiftContact, userDirectory } from "@/lib/messaging/contacts";
import { getPresence, touchPresence, touchVisible } from "@/lib/messaging/presence";
import { getUserAvatars } from "@/lib/profile/store";
import { listContacts } from "@/lib/messaging/contact-book";
import { maybeAutoReply } from "@/lib/messaging/auto-reply";
import { notifyNewMessage } from "@/lib/messaging/notify";
import { blockedBetween, checkChatPin, getChatPrefs, hiddenIn, isMuted, visibleFrom } from "@/lib/messaging/thread-prefs";
import { chatPrivacy } from "@/lib/messaging/settings";
import { disappearCutoff } from "@/lib/messaging/store";
import { scanChatMessage } from "@/lib/agenda/scan";
import { BERICHT_MAX } from "@/lib/chat/lange-tekst";
import { berichtStatus, type BerichtStatus } from "@/lib/chat/leesstatus";
import { vastgezetPlek } from "@/lib/chat/gesprekkenlijst";
import { lijstVersie, sinceUitUrl } from "@/lib/messaging/poll-versie";
import { supportNaBericht } from "@/lib/messaging/support-ai";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/inbox — the signed-in user's threads, unread counts + a name directory.
// ?visible=1 is sent while the polling tab is in view (suppresses chat pushes).
// ?since=<versie> (16 nov): is er niets veranderd aan wat de lijst toont (gesprekken, ongelezen, namen, avatars, contacten,
// instellingen), dan alleen { ongewijzigd, versie, presence }. Zonder since precies het oude antwoord, plus `versie`.
// Gemeten 14-16 nov: 5.641 lijstpolls in 31 uur, mediaan 1.754 B, 7,5 MB; de gesprekspoll met since zat al op 86% klein.
async function handleGET(request: Request): Promise<NextResponse> {
  try {
    const p = await requirePrincipal();
    // meekijken ("Bekijk als" of voorbeeld) zet het account niet online (29 dec 2026)
    const kijkt = await inKijkSessie().catch(() => false);
    if (!kijkt) await touchPresence(p.userId);
    if (!kijkt && new URL(request.url).searchParams.get("visible") === "1") await touchVisible(p.userId);
    const admin = await isPlatformAdmin(p.userId);
    const allThreads = await listThreadsForUser(p.userId, admin);
    // per-user chat settings (lib/messaging/thread-prefs.ts)
    const prefs = await getChatPrefs(p.userId);
    const pinOk = await checkChatPin(p.userId, request.headers.get("x-chat-pin"));
    const threads = allThreads.filter((t) => {
      const gone = prefs.deletedAt[t.id];
      if (gone && t.lastMessageAt <= gone) return false; // deleted, nothing new since
      if (prefs.locked.includes(t.id) && !pinOk) return false;
      return true;
    });
    const lockedCount = allThreads.filter((t) => prefs.locked.includes(t.id)).length;

    const dirIds = new Set<string>();
    const rows = await Promise.all(
      threads.map(async (t) => {
        const cut = disappearCutoff(t);
        const own = visibleFrom(prefs, t.id);
        const from = own && cut ? (own > cut ? own : cut) : (own ?? cut);
        const hidden = hiddenIn(prefs, t.id); // "Verwijderen voor mij"
        const msgs = (await getMessages(t.id, 300)).filter((m) => (!from || m.at > from) && !hidden.has(m.id));
        const unread = unreadForUser(t, msgs, p.userId);
        // "Markeer als ongelezen": een stip zonder aantal, tot je het gesprek opent
        const gemarkeerd = unread === 0 && prefs.unreadMark.includes(t.id);
        t.participants.forEach((id) => dirIds.add(id));
        if (t.lastMessage) dirIds.add(t.lastMessage.from);
        return {
          id: t.id,
          kind: t.kind,
          participants: t.participants,
          subject: t.meta.subject ?? null,
          title: t.meta.title ?? null,
          communityId: t.meta.communityId ?? null,
          shiftId: t.meta.shiftId ?? null,
          shiftTitle: t.meta.shiftTitle ?? null,
          branch: t.meta.branch ?? null,
          lastMessage: t.lastMessage && (!from || t.lastMessage.at > from) ? t.lastMessage : null,
          lastMessageAt: t.lastMessageAt,
          unread,
          gemarkeerd,
          archived: prefs.archived.includes(t.id),
          muted: isMuted(prefs, t.id),
          locked: prefs.locked.includes(t.id),
          favorite: prefs.favorites.includes(t.id),
          lists: Object.entries(prefs.lists).filter(([, ids]) => ids.includes(t.id)).map(([n]) => n),
          // bovenaan vastgezet (hooguit 3, lib/chat/gesprekkenlijst.ts): de plek, of null
          vastgezet: vastgezetPlek(prefs.vastgezet, t.id),
          // het laatste bericht is van jou: de vinkjes, hieronder ingevuld zodra "laatst gezien" er is (lib/chat/leesstatus.ts)
          lastStatus: null as BerichtStatus | null,
        };
      }),
    );

    const contacts = await listContacts(p.userId);
    contacts.forEach((c) => dirIds.add(c.userId));
    // de namen bij "Geblokkeerde contacten" (ook als het gesprek met die persoon verwijderd is)
    prefs.blocked.forEach((id) => dirIds.add(id));

    const ids = [...dirIds];
    const [directory, presence, avatars] = await Promise.all([
      userDirectory(ids).then((m) => Object.fromEntries(m)),
      getPresence(ids),
      getUserAvatars(ids),
    ]);

    // "Laatst gezien & online" off → nobody sees it (lib/messaging/settings.ts)
    const privacy = await chatPrivacy(ids);
    // de vinkjes in de rij: met het echte "laatst gezien", dus vóór het privacyfilter hieronder (in hetzelfde poll-antwoord)
    const perGesprek = new Map(threads.map((t) => [t.id, t]));
    for (const r of rows) {
      const t = perGesprek.get(r.id);
      if (!t || !r.lastMessage || r.lastMessage.from !== p.userId) continue;
      r.lastStatus = berichtStatus({
        van: p.userId,
        op: r.lastMessage.at,
        ontvangers: t.participants,
        gelezen: t.reads,
        laatstGezien: presence,
        zonderLeesbewijs: privacy.noReceipts,
        kijker: p.userId,
      });
    }
    for (const id of privacy.hideOnline) if (id !== p.userId && presence[id]) presence[id] = { online: false, lastSeen: null };

    const me = { userId: p.userId, name: p.fullName, isAdmin: admin };
    const chatPrefs = { lists: Object.keys(prefs.lists), hasPin: Boolean(prefs.pinHash), lockedCount, pinOk, blocked: prefs.blocked };
    // muted and archived chats don't count towards the badge
    const totalUnread = rows.filter((r) => !r.muted && !r.archived).reduce((s, r) => s + r.unread + (r.gemarkeerd ? 1 : 0), 0);
    // alles wat de client van de lijst toont zit in de versie; de aanwezigheid niet (die gaat altijd mee)
    const versie = lijstVersie({ me, threads: rows, directory, avatars, contacts, chatPrefs, totalUnread });
    if (sinceUitUrl(request.url) === versie) return NextResponse.json({ ongewijzigd: true, versie, presence });

    return NextResponse.json({ versie, me, threads: rows, directory, presence, avatars, contacts, chatPrefs, totalUnread });
  } catch (err) {
    const { status, body } = toErrorBody(err);
    return NextResponse.json(body, { status });
  }
}

const startSchema = z.union([
  z.object({ shiftId: z.string().min(1), text: z.string().trim().min(1).max(BERICHT_MAX) }),
  z.object({
    toUserId: z.string().min(1),
    text: z.string().trim().min(1).max(BERICHT_MAX),
    contextKey: z.string().max(80).optional(),
    subject: z.string().max(120).optional(),
  }),
  z.object({ support: z.literal(true), text: z.string().trim().min(1).max(BERICHT_MAX) }),
]);

// POST /api/inbox — start (or continue) a conversation and send the first message.
async function handlePOST(request: Request): Promise<NextResponse> {
  try {
    const p = await requirePrincipal();
    const input = startSchema.parse(
      await request.json().catch(() => {
        throw AppError.validation("Het verzoek kwam niet goed aan. Vernieuw de pagina en probeer het opnieuw.");
      }),
    );

    let thread: ChatThread;
    let otherUserId: string | null = null;
    // Een nieuw gesprek mag het blokkeren niet omzeilen: er is één gesprek per tweetal, en dit eindpunt plaatst het eerste
    // bericht zelf (de verzendroute van een open gesprek controleerde dat al, deze niet; 13 nov).
    const magSturen = async (ander: string) => {
      const geblokkeerd = await blockedBetween(p.userId, ander);
      if (geblokkeerd === "me") throw AppError.forbidden("Je hebt deze persoon geblokkeerd. Deblokkeer om berichten te sturen.");
      if (geblokkeerd === "them") throw AppError.forbidden("Je kunt deze persoon geen berichten sturen.");
    };

    if ("support" in input) {
      thread = await ensureSupportThread(p.userId);
    } else if ("shiftId" in input) {
      const contact = await resolveShiftContact(input.shiftId);
      if (!contact) throw AppError.notFound("Geen contactpersoon gevonden voor deze klus.");
      if (contact.userId === p.userId) throw AppError.validation("Je bent zelf de contactpersoon.");
      await magSturen(contact.userId);
      thread = await ensureDirectThread(p.userId, contact.userId, {
        contextKey: `shift:${input.shiftId}`,
        shiftId: input.shiftId,
        shiftTitle: contact.shiftTitle,
        branch: contact.branch,
        subject: contact.shiftTitle,
      });
      otherUserId = contact.userId;
    } else {
      if (input.toUserId === p.userId) throw AppError.validation("Je kunt jezelf geen bericht sturen.");
      if (!(await userDirectory([input.toUserId])).has(input.toUserId)) throw AppError.notFound("Deze persoon bestaat niet (meer).");
      await magSturen(input.toUserId);
      thread = await ensureDirectThread(p.userId, input.toUserId, {
        ...(input.contextKey ? { contextKey: input.contextKey } : {}),
        ...(input.subject ? { subject: input.subject } : {}),
      });
      otherUserId = input.toUserId;
    }

    const msg = await postMessage(thread.id, p.userId, input.text);
    if (otherUserId) void maybeAutoReply(thread.id, otherUserId, p.userId);
    // supportgesprek: eerst de assistent (lib/messaging/support-ai.ts), die zelf de beheerders meldt als het bij hen ligt
    if (thread.kind === "support") after(() => supportNaBericht(thread.id, msg, p));
    else after(() => notifyNewMessage(thread, msg));
    after(() => scanChatMessage(thread, msg));
    return NextResponse.json({ threadId: thread.id }, { status: 201 });
  } catch (err) {
    const { status, body } = toErrorBody(err);
    return NextResponse.json(body, { status });
  }
}

export const GET = withUsage("inbox-lijst (polling)", handleGET);

export const POST = withUsage("inbox-bericht", handlePOST);
