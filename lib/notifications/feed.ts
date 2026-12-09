import { prisma } from "@/lib/prisma";
import type { Principal } from "@/lib/auth";
import { hasRole } from "@/lib/auth";
import { getPrefs } from "@/lib/prefs/store";
import { offersForUser, listCounterOffers } from "@/lib/offers/store";
import { listReplacementRequests } from "@/lib/replacements/store";
import { listThreadsForUser, getMessages, unreadForUser } from "@/lib/messaging/store";
import { isPlatformAdmin } from "@/lib/messaging/contacts";
import { resolveEmployerScope } from "@/lib/dashboard/employer";
import { recentNotes } from "@/lib/bank/notify";
import { getDismissed, notifSignature } from "@/lib/notifications/dismissed";
import { REACTIE_MARGE_MS } from "@/lib/offers/verval";
import { BANK_AAN } from "@/lib/app-mode";
import { vulIn } from "@/lib/i18n/vul-in";
import { MELDING_NL, type MeldingTeksten } from "@/lib/notifications/feed-teksten";
import { MELDING_BEDRIJF_NL, type MeldingBedrijfTeksten } from "@/lib/notifications/bedrijf-teksten";
import { AFZEG_SEINTJE_VOOR_MS, afzegSeintjeVenster, afzegSeintjeZichtbaar } from "@/lib/shifts/afzeg-seintje";
import { ANNULEER_TERMIJNEN } from "@/lib/shifts/annuleertermijn";
import { AANBRENG_PAGINA, UITBETAAL_DAGEN, bedragTekst } from "@/lib/rewards/aanbrengbonus";

/** Tot hoe ver vooruit de bel naar ingeplande klussen kijkt: de langste annuleringstermijn plus het seintje ervoor. */
const AFZEG_VOORUIT_MS = Math.max(...ANNULEER_TERMIJNEN) * 3600_000 + AFZEG_SEINTJE_VOOR_MS;

/**
 * In welke app de bel hangt (15 nov 2026): "werker" (/dashboard) toont alleen de meldingen voor een werker, "werkgever"
 * (/werkgever) alleen die voor het bedrijf. Wie beide rollen heeft, zag in de bel van het bedrijf ook "Bevestig je komst".
 * Zonder app (beheer, de oude AppShell): alles, zoals altijd.
 */
export type MeldingApp = "werker" | "werkgever";

/** Een melding voor een bedrijf: titel en tekst in de taal van de werkgeversapp, de handtekening uit de Nederlandse versie. */
function bedrijfMelding(
  basis: Omit<NotificationItem, "title" | "body" | "sig">,
  teksten: MeldingBedrijfTeksten,
  mk: (n: MeldingBedrijfTeksten) => { title: string; body: string },
): NotificationItem {
  const nl = mk(MELDING_BEDRIJF_NL);
  const tekst = teksten === MELDING_BEDRIJF_NL ? nl : mk(teksten);
  return { ...basis, title: tekst.title, body: tekst.body, sig: notifSignature(basis.id, nl.body) };
}

// ---------------------------------------------------------------------------
// Per-account notification feed. Derived, read-only, no storage of its own —
// the client tracks "seen" via a localStorage timestamp.
// ---------------------------------------------------------------------------

export interface NotificationItem {
  id: string;
  kind: "chat" | "shift" | "offer" | "action" | "verification" | "info";
  title: string;
  body: string;
  href: string;
  at: string;
  urgent: boolean;
  /** optionele directe actie vanuit de melding, bv. komst bevestigen */
  action?: { type: "confirm"; id: string; label: string };
  /** thematische categorie voor de tabbladen in de meldingen-weergave */
  group?: "klussen" | "geld" | "berichten" | "account";
  /**
   * De handtekening waarmee een weggeklikte melding wordt onthouden (lib/notifications/dismissed.ts): altijd uit de
   * NEDERLANDSE tekst, ook als de melding in een andere taal wordt getoond. Zo blijft weggeklikt wat al weggeklikt was.
   */
  sig?: string;
}

/**
 * Een melding voor een werker: de zinnen komen uit MeldingTeksten (zonder: Nederlands). `mk` maakt titel en tekst voor één
 * taal; de handtekening komt altijd uit de Nederlandse versie. Vrije tekst (klusnaam, chatbericht) gaat er als waarde in en
 * wordt dus nooit vertaald.
 */
function werkerMelding(
  basis: Omit<NotificationItem, "title" | "body" | "sig" | "action"> & { action?: { type: "confirm"; id: string } },
  teksten: MeldingTeksten,
  mk: (n: MeldingTeksten) => { title: string; body: string; actionLabel?: string },
): NotificationItem {
  const nl = mk(MELDING_NL);
  const tekst = teksten === MELDING_NL ? nl : mk(teksten);
  const { action, ...rest } = basis;
  return {
    ...rest,
    title: tekst.title,
    body: tekst.body,
    sig: notifSignature(basis.id, nl.body),
    ...(action ? { action: { ...action, label: tekst.actionLabel ?? "" } } : {}),
  };
}

/** Een tarief in de taal van de werker; in het Nederlands zoals het altijd stond ("18.00"). */
const tarief = (cents: number, n: MeldingTeksten): string =>
  n === MELDING_NL ? (cents / 100).toFixed(2) : (cents / 100).toLocaleString(n.intl, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function groupOf(it: NotificationItem): NonNullable<NotificationItem["group"]> {
  if (it.kind === "chat") return "berichten";
  if (it.kind === "verification") return "account";
  if (it.kind === "info") return "geld";
  if (it.id.startsWith("ts:") || it.id.startsWith("emp:approve")) return "geld";
  return "klussen"; // shift, offer, en klus-acties (confirm, emp:shift)
}

/**
 * `teksten`: de zinnen voor een werker in zijn app-taal (alleen de werkersmeldingen en de chatmelding van een werker); zonder
 * teksten Nederlands. `opts.app`: de app waarin de bel hangt (MeldingApp); in de werkgeversapp gelden `teksten` voor de
 * chatmelding en `opts.bedrijf` voor de meldingen van het bedrijf (zonder: Nederlands). Beheer krijgt altijd Nederlands.
 */
export async function getNotifications(
  principal: Principal,
  teksten: MeldingTeksten = MELDING_NL,
  opts: { app?: MeldingApp; bedrijf?: MeldingBedrijfTeksten } = {},
): Promise<NotificationItem[]> {
  const out: NotificationItem[] = [];
  const now = Date.now();
  const admin = await isPlatformAdmin(principal.userId);
  const werkerKant = opts.app !== "werkgever";
  const bedrijfKant = opts.app !== "werker";
  const bedrijf = opts.bedrijf ?? MELDING_BEDRIJF_NL;

  // ── unread chat (everyone) ────────────────────────────────────────
  try {
    const threads = await listThreadsForUser(principal.userId, admin);
    // een werker leest de zinnen in zijn taal, een bedrijf in de taal van de werkgeversapp; beheer houdt het Nederlands
    const chatTeksten = admin ? MELDING_NL : opts.app === "werkgever" || hasRole(principal, "FREELANCER") ? teksten : MELDING_NL;
    // de chat opent in de app waarin de bel hangt
    const chatHref = admin
      ? "/admin/berichten"
      : opts.app === "werkgever"
        ? "/werkgever/berichten"
        : opts.app === "werker" || hasRole(principal, "FREELANCER")
          ? "/dashboard/berichten"
          : "/werkgever/berichten";
    for (const thread of threads.slice(0, 15)) {
      const msgs = await getMessages(thread.id, 100);
      const unread = unreadForUser(thread, msgs, principal.userId);
      const last = thread.lastMessage;
      if (unread > 0 && last) {
        out.push(
          werkerMelding(
            {
              id: `chat:${thread.id}`,
              kind: "chat",
              href: chatHref,
              at: last.at,
              urgent: false,
            },
            chatTeksten,
            (n) => ({
              title: thread.kind === "support" ? "ZekerFlex Support" : thread.meta.subject ?? n.chatNieuw,
              body: vulIn(unread === 1 ? n.chatEen : n.chatMeer, { n: unread, tekst: last.text.slice(0, 60) }),
            }),
          ),
        );
      }
    }
  } catch {
    /* ignore */
  }

  if (werkerKant && hasRole(principal, "FREELANCER")) {
    const profile = await prisma.freelancerProfile.findUnique({
      where: { userId: principal.userId },
      select: { id: true },
    });
    if (profile) {
      const [prefs, assignments, actionTimesheets, replacements, offers, notChosen] = await Promise.all([
        getPrefs(principal.userId),
        // tot een week (+6 uur) vooruit: ook het seintje "kosteloos afzeggen kan bijna niet meer" (bevestigen blijft 72 uur)
        prisma.shiftAssignment.findMany({
          where: {
            freelancerId: profile.id,
            cancelledAt: null,
            shift: { startsAt: { gte: new Date(), lte: new Date(now + Math.max(72 * 3600_000, AFZEG_VOORUIT_MS)) } },
          },
          select: { id: true, shift: { select: { id: true, title: true, startsAt: true, annuleerUren: true, branch: { select: { name: true } } } } },
        }),
        prisma.timesheet.findMany({
          where: { freelancerId: profile.id, status: { in: ["SUBMITTED", "DISPUTED"] } },
          select: { id: true, status: true, updatedAt: true },
        }),
        listReplacementRequests(300),
        offersForUser(principal.userId),
        // Matched/notified but the seat went to someone else, or the response
        // window expired — previously surfaced nowhere at all.
        prisma.shiftMatch.findMany({
          where: { freelancerId: profile.id, status: { in: ["DECLINED", "EXPIRED"] } },
          select: { id: true, respondedAt: true, expiresAt: true, createdAt: true, shift: { select: { id: true, title: true } } },
          orderBy: { createdAt: "desc" },
          take: 10,
        }),
      ]);

      for (const a of assignments) {
        // nog ±6 uur kosteloos afzeggen (lib/shifts/afzeg-seintje.ts): een melding met de klus erachter
        const afzeg = { startsAt: a.shift.startsAt, annuleerUren: a.shift.annuleerUren };
        if (afzegSeintjeZichtbaar(afzeg, now)) {
          const { van, deadline } = afzegSeintjeVenster(afzeg);
          out.push(
            werkerMelding(
              { id: `afzeg:${a.id}`, kind: "shift", href: `/dashboard/klussen/${a.shift.id}`, at: van.toISOString(), urgent: true },
              teksten,
              (n) => ({
                title: n.afzegBijnaTitel,
                body: vulIn(n.afzegBijnaBody, {
                  klus: a.shift.title,
                  wanneer: new Intl.DateTimeFormat(n.intl, { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Amsterdam" }).format(deadline),
                }),
              }),
            ),
          );
        }
        // bevestigen zoals altijd: alleen voor klussen in de komende 72 uur
        if (a.shift.startsAt.getTime() - now > 72 * 3600_000) continue;
        const inH = Math.round((a.shift.startsAt.getTime() - now) / 3600_000);
        const confirmed = Boolean(prefs.confirmations[a.id]);
        if (!confirmed) {
          out.push(
            werkerMelding(
              { id: `confirm:${a.id}`, kind: "action", href: "/dashboard/diensten", at: new Date(now).toISOString(), urgent: inH <= 24, action: { type: "confirm", id: a.id } },
              teksten,
              (n) => ({ title: n.bevestigTitel, body: vulIn(n.bevestigBody, { klus: a.shift.title, bedrijf: a.shift.branch.name, uren: inH }), actionLabel: n.bevestigKnop }),
            ),
          );
        }
      }
      for (const t of actionTimesheets) {
        out.push(
          werkerMelding(
            { id: `ts:${t.id}`, kind: "action", href: "/dashboard/uitbetalingen", at: t.updatedAt.toISOString(), urgent: t.status === "DISPUTED" },
            teksten,
            (n) => (t.status === "DISPUTED" ? { title: n.urenDisputTitel, body: n.urenDisputBody } : { title: n.urenWachtTitel, body: n.urenWachtBody }),
          ),
        );
      }
      // Een antwoord op je reactie is een week nieuws; daarna staat het alleen nog in Mijn klussen
      // (zonder grens bleef "Tegenbod geaccepteerd" voor altijd in de bel staan).
      const recent = (at: string | null) => Boolean(at) && now - new Date(at ?? 0).getTime() < 7 * 24 * 3600_000;
      for (const o of offers) {
        if (o.status === "accepted" && recent(o.respondedAt)) {
          const tegenbod = o.proposedRateCents !== o.listedRateCents;
          out.push(
            werkerMelding(
              { id: `offer:${o.id}`, kind: "offer", href: `/dashboard/klussen/${o.shiftId}`, at: o.respondedAt ?? o.at, urgent: true },
              teksten,
              (n) =>
                tegenbod
                  ? { title: n.tegenbodOkTitel, body: vulIn(n.tegenbodOkBody, { klus: o.shiftTitle, tarief: tarief(o.proposedRateCents, n) }) }
                  : { title: n.uitgekozenTitel, body: vulIn(n.uitgekozenBody, { klus: o.shiftTitle }) },
            ),
          );
        } else if (o.status === "declined" && recent(o.respondedAt)) {
          // een gewone reactie (tegen het aangeboden tarief) is geen tegenbod
          const tegenbod = o.proposedRateCents !== o.listedRateCents;
          out.push(
            werkerMelding(
              { id: `offer:${o.id}`, kind: "offer", href: tegenbod ? `/dashboard/klussen/${o.shiftId}` : "/dashboard/klussen", at: o.respondedAt ?? o.at, urgent: false },
              teksten,
              (n) =>
                tegenbod
                  ? { title: n.tegenbodNeeTitel, body: vulIn(n.tegenbodNeeBody, { klus: o.shiftTitle }) }
                  : { title: n.nietUitgekozenTitel, body: vulIn(n.nietUitgekozenBody, { klus: o.shiftTitle }) },
            ),
          );
        } else if (o.status === "expired" && recent(o.respondedAt)) {
          // de klus begon zonder keuze (lib/offers/expire.ts); een week zichtbaar
          out.push(
            werkerMelding(
              { id: `offer:${o.id}`, kind: "offer", href: "/dashboard/klussen", at: o.respondedAt ?? o.at, urgent: false },
              teksten,
              (n) => ({ title: n.helaasTitel, body: vulIn(n.helaasBody, { klus: o.shiftTitle }) }),
            ),
          );
        }
      }
      for (const m of notChosen) {
        if (!recent((m.respondedAt ?? m.expiresAt ?? m.createdAt).toISOString())) continue;
        out.push(
          werkerMelding(
            { id: `match:${m.id}`, kind: "shift", href: "/dashboard/diensten", at: (m.respondedAt ?? m.expiresAt ?? m.createdAt).toISOString(), urgent: false },
            teksten,
            (n) => ({ title: n.matchTitel, body: vulIn(n.matchBody, { klus: m.shift.title }) }),
          ),
        );
      }
      const myOpenReplacements = replacements.filter((r) => r.userId === principal.userId && r.status === "open");
      for (const r of myOpenReplacements) {
        out.push(
          werkerMelding(
            { id: `repl:${r.id}`, kind: "shift", href: "/dashboard/diensten", at: r.at, urgent: false },
            teksten,
            (n) => ({ title: n.vervangerTitel, body: vulIn(n.vervangerBody, { klus: r.shiftTitle }) }),
          ),
        );
      }
    }
  }

  // ── aanbrengbonus (10 dec 2026, lib/rewards/aanbrengbonus-server.ts): verdiend of uitbetaald, de laatste 14 dagen ──
  // Niet in de apps uit de winkels (een geldbeloning voor aanbrengen geeft de app een 18+-keuring, lib/app-mode.ts): daar
  // staat ook het scherm niet. Los geladen en in try/catch: de bel mag hier nooit op vastlopen.
  if (werkerKant && hasRole(principal, "FREELANCER") && !admin) {
    try {
      const { inAndroidApp } = await import("@/lib/app-mode-server");
      if (!(await inAndroidApp().catch(() => false))) {
        const { recenteAanbrengMeldingen } = await import("@/lib/rewards/aanbrengbonus-server");
        for (const m of await recenteAanbrengMeldingen(principal.userId, now)) {
          const waarden = { bedrijf: m.bedrijf, bedrag: bedragTekst(m.centen), dagen: UITBETAAL_DAGEN };
          out.push(
            werkerMelding(
              { id: `aanbreng:${m.soort}:${m.tenantId}`, kind: "info", href: AANBRENG_PAGINA, at: m.at, urgent: false },
              teksten,
              (n) =>
                m.soort === "uitbetaald"
                  ? { title: n.aanbrengUitbetaaldTitel, body: vulIn(n.aanbrengUitbetaaldBody, waarden) }
                  : { title: n.aanbrengVerdiendTitel, body: vulIn(n.aanbrengVerdiendBody, waarden) },
            ),
          );
        }
      }
    } catch {
      /* geen aanbrengmeldingen: de rest van de bel gaat door */
    }
  }

  if (bedrijfKant && hasRole(principal, "LOCAL_MANAGER", "HQ_ADMIN", "DISPUTE_MANAGER") && !admin) {
    const scope = await resolveEmployerScope(principal);
    const bf = scope.branchIds ? { id: { in: scope.branchIds } } : { tenantId: { in: scope.tenantIds } };
    const [toApprove, openShifts, myShifts] = await Promise.all([
      prisma.timesheet.count({ where: { branch: bf, status: "SUBMITTED" } }),
      prisma.shift.findMany({
        where: {
          branch: bf,
          status: { in: ["OPEN", "MATCHING", "PARTIALLY_FILLED"] },
          startsAt: { gte: new Date(), lte: new Date(now + 48 * 3600_000) },
        },
        select: { id: true, title: true, startsAt: true, positions: true, _count: { select: { assignments: { where: { cancelledAt: null } } } } },
      }),
      // Pending counter-offers on THIS employer's shifts — getNotifications()
      // used to call offersForUser("__none__"), a literal placeholder id that
      // matches nothing, so a freelancer's "reactie" never reached the bell.
      // alleen klussen waarop je nog kunt kiezen: na de start + marge vervalt een reactie (lib/offers/verval.ts)
      prisma.shift.findMany({
        where: { branch: bf, startsAt: { gte: new Date(now - REACTIE_MARGE_MS) } },
        select: { id: true },
        take: 500,
      }),
    ]);
    const myShiftIds = new Set(myShifts.map((s) => s.id));
    const pendingOffers =
      myShiftIds.size > 0
        ? (await listCounterOffers(500)).filter((o) => o.status === "pending" && myShiftIds.has(o.shiftId))
        : [];
    for (const o of pendingOffers) {
      const tegenbod = o.proposedRateCents !== o.listedRateCents;
      out.push(
        bedrijfMelding(
          { id: `emp:offer:${o.id}`, kind: "offer", href: `/werkgever/diensten/${o.shiftId}`, at: o.at, urgent: true },
          bedrijf,
          (n) =>
            tegenbod
              ? { title: n.tegenbodTitel, body: vulIn(n.tegenbodBody, { naam: o.freelancerName, tarief: (o.proposedRateCents / 100).toFixed(2), dienst: o.shiftTitle }) }
              : { title: n.reactieTitel, body: vulIn(n.reactieBody, { naam: o.freelancerName, dienst: o.shiftTitle }) },
        ),
      );
    }
    if (toApprove > 0) {
      out.push(
        bedrijfMelding(
          { id: "emp:approve", kind: "action", href: "/werkgever/uren", at: new Date(now).toISOString(), urgent: toApprove > 3 },
          bedrijf,
          (n) => ({ title: vulIn(toApprove === 1 ? n.urenEen : n.urenMeer, { n: toApprove }), body: n.urenBody }),
        ),
      );
    }
    for (const s of openShifts) {
      const free = s.positions - s._count.assignments;
      const inH = Math.round((s.startsAt.getTime() - now) / 3600_000);
      if (free > 0) {
        out.push(
          bedrijfMelding(
            { id: `emp:shift:${s.id}`, kind: "shift", href: `/werkgever/diensten/${s.id}`, at: new Date(now).toISOString(), urgent: inH <= 24 },
            bedrijf,
            (n) => ({ title: n.nietVolTitel, body: vulIn(n.nietVolBody, { dienst: s.title, vrij: free, uren: inH }) }),
          ),
        );
      }
    }
  }

  // ── ZekerFlex Bank (only an existing account — never opens one) ──
  // De bank staat uit (lib/app-mode.ts, BANK_AAN): dan ook geen bankmeldingen meer.
  if (BANK_AAN) try {
    const employerGrant = principal.grants.find((g) => ["HQ_ADMIN", "LOCAL_MANAGER", "DISPUTE_MANAGER"].includes(g.role));
    const account = admin
      ? null
      : await prisma.bankAccount.findUnique({
          where: employerGrant ? { tenantId: employerGrant.organizationId } : { userId: principal.userId },
          select: { id: true },
        });
    if (account) {
      const href = employerGrant ? "/werkgever/bank" : "/dashboard/bank";
      for (const n of (await recentNotes(account.id)).filter((n) => now - new Date(n.at).getTime() < 3 * 86_400_000).slice(0, 8)) {
        out.push({ id: `bank:${n.id}`, kind: "info", title: n.title, body: n.body, href, at: n.at, urgent: n.kind === "lowBalance" || n.title.includes("geweigerd") });
      }
    }
  } catch {
    /* ignore */
  }

  // Server-side "gelezen": filter weggeklikte meldingen vóór het afkappen op 25,
  // zodat de bel echt 25 zichtbare items kan tonen.
  const dismissed = await getDismissed(principal.userId).catch(() => new Set<string>());
  return out
    .filter((i) => !dismissed.has(i.sig ?? notifSignature(i.id, i.body)))
    .sort((a, b) => (a.urgent === b.urgent ? (a.at < b.at ? 1 : -1) : a.urgent ? -1 : 1))
    .slice(0, 25)
    .map((i) => ({ ...i, sig: i.sig ?? notifSignature(i.id, i.body), group: groupOf(i) }));
}
