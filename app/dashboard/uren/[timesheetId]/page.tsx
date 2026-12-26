import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requirePrincipal } from "@/lib/auth";
import { TimesheetSubmitForm } from "@/components/app/TimesheetSubmitForm";
import { HoursCorrectionPrompt } from "@/components/app/HoursCorrectionPrompt";
import { getPayoutDestination } from "@/lib/bank/earnings";
import { fastPayAvailable, getFastPay, hasAcceptedTerms } from "@/lib/payouts/fastpay";
import { ShiftCard } from "@/components/app/ShiftCard";
import { getPayoutPrefs } from "@/lib/payouts/preferences";
import { getFiscal, invoiceModeFor } from "@/lib/fiscal/store";
import { SHIFT_SELECT, toShift } from "@/lib/dashboard/my-work";
import { PageHeader, Panel, dateTime, moneyExact } from "@/components/app/ui";
import { getFreelancerDict } from "@/lib/i18n/server";
import { urenIndienenOpen } from "@/lib/timesheets/indienen";
import { UITCHECK_NA_MS } from "@/lib/timesheets/offline";
import { incheckenVereist } from "@/lib/checkin/vereist";
import { zonderInchecken, zonderIncheckenStand } from "@/lib/checkin/vereist-kern";
import { leesNaarHuis } from "@/lib/timesheets/naar-huis-server";

export const dynamic = "force-dynamic";

export default async function TimesheetPage(props: { params: Promise<{ timesheetId: string }> }) {
  const params = await props.params;
  const principal = await requirePrincipal();
  const ft = await getFreelancerDict();
  const H = ft.hoursPage;
  const profile = await prisma.freelancerProfile.findUnique({
    where: { userId: principal.userId },
    select: { id: true, homeLatitude: true, homeLongitude: true },
  });
  if (!profile) notFound();

  const timesheet = await prisma.timesheet.findFirst({
    where: { id: params.timesheetId, freelancerId: profile.id },
    select: {
      id: true,
      status: true,
      scheduledStart: true,
      scheduledEnd: true,
      actualStart: true,
      actualEnd: true,
      breakMinutes: true,
      billableMinutes: true,
      hourlyRateCents: true,
      assignment: { select: { shiftId: true, shift: { select: SHIFT_SELECT } } },
      branch: { select: { name: true, tenant: { select: { id: true, name: true } } } },
      dispute: { select: { id: true, status: true, raisedById: true, claimedMinutes: true, proposedMinutes: true, reason: true } },
      // is er echt ingecheckt? (actualStart zegt dat niet meer zodra de uren zijn ingediend)
      gpsEvents: { where: { type: "CHECK_IN" }, select: { id: true }, take: 1 },
    },
  });
  if (!timesheet) notFound();
  // Dit bedrijf vraagt geen inchecken en er is ook niet ingecheckt (lib/checkin/vereist.ts): "dien na afloop je uren in"
  const zonderCheckin = zonderInchecken(await incheckenVereist(timesheet.branch.tenant.id), timesheet.gpsEvents.length > 0);
  // Tijdens de klus is er alleen inchecken (eigen pagina); de uren pas na afloop (lib/timesheets/indienen.ts). Zonder inchecken:
  // de klus zelf, waar staat wat de werker doet.
  const nu = Date.now();
  if (timesheet.status === "DRAFT" && !urenIndienenOpen(timesheet, nu)) {
    redirect(zonderCheckin ? `/dashboard/klussen/${timesheet.assignment.shiftId}` : `/dashboard/inchecken/${timesheet.id}`);
  }
  const nogIngecheckt =
    timesheet.status === "DRAFT" && timesheet.actualStart && !timesheet.actualEnd && nu <= timesheet.scheduledEnd.getTime() + UITCHECK_NA_MS;

  const correctionProposal =
    timesheet.dispute &&
    timesheet.dispute.status === "OPEN" &&
    timesheet.dispute.raisedById &&
    timesheet.dispute.proposedMinutes !== timesheet.dispute.claimedMinutes
      ? timesheet.dispute
      : null;
  const [payoutPrefs, fiscal, destination, fastPaySettings, termsAccepted] = await Promise.all([
    getPayoutPrefs(principal.userId),
    getFiscal(principal.userId),
    getPayoutDestination(principal.userId),
    getFastPay(timesheet.branch.tenant.id),
    hasAcceptedTerms(principal.userId),
  ]);
  const isPayroll = invoiceModeFor(fiscal) === "payroll";

  const home = Number.isFinite(profile.homeLatitude)
    ? { lat: profile.homeLatitude, lng: profile.homeLongitude }
    : null;
  const cardShift = timesheet.assignment?.shift ? toShift(timesheet.assignment.shift, home) : null;
  const zonderTekst = zonderCheckin
    ? { open: ft.checkinPage.geenInchecken, ingediend: H.zonderIngediend, goedgekeurd: H.zonderGoedgekeurd }[zonderIncheckenStand(timesheet.status)]
    : null;

  return (
    <div className="mx-auto max-w-3xl">
      <Link
        href="/dashboard/diensten"
        className="text-sm font-medium text-neutralx-500 hover:text-brand-600"
      >
        {H.back}
      </Link>
      <PageHeader
        eyebrow={H.eyebrow}
        title={H.title}
        subtitle={`${timesheet.branch.name} · ${dateTime(timesheet.scheduledStart)}`}
      />
      {correctionProposal && (
        <div className="mb-6">
          <HoursCorrectionPrompt
            disputeId={correctionProposal.id}
            timesheetId={timesheet.id}
            claimedHours={correctionProposal.claimedMinutes / 60}
            proposedHours={correctionProposal.proposedMinutes / 60}
            reason={correctionProposal.reason}
          />
        </div>
      )}
      <div className="grid gap-6 md:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-4">
          {/* geen inchecken bij dit bedrijf: wat er met je uren gebeurt (nog in te dienen, ingediend, door het bedrijf goedgekeurd) */}
          {zonderTekst && (
            <p role="status" className="card p-5 text-sm font-semibold text-ink">
              {zonderTekst}
            </p>
          )}
          {nogIngecheckt && (
            <div className="card space-y-3 p-5">
              <p className="text-sm text-warn">{ft.checkinPage.stillIn}</p>
              <Link href={`/dashboard/inchecken/${timesheet.id}`} className="btn-primary block w-full py-2.5 text-center text-sm">
                {ft.checkinPage.toCheckin}
              </Link>
            </div>
          )}
          {cardShift && (
            <ShiftCard shift={cardShift} t={ft} href={`/dashboard/klussen/${cardShift.id}`} idReminder footerOverride={null} />
          )}
          <Panel title={H.registration}>
            <dl className="divide-y divide-hair text-sm">
              <Row
                label={H.planned}
                value={`${dateTime(timesheet.scheduledStart)} – ${dateTime(timesheet.scheduledEnd)}`}
              />
              <Row label={H.rate} value={`${moneyExact(timesheet.hourlyRateCents)} ${ft.ts.gross}`} />
              {!zonderCheckin && (
                <Row
                  label={H.gpsHours}
                  value={
                    timesheet.actualStart && timesheet.actualEnd
                      ? `${dateTime(timesheet.actualStart)} – ${dateTime(timesheet.actualEnd)}`
                      : H.notYet
                  }
                />
              )}
              <Row
                label={H.status}
                value={timesheet.status === "DRAFT" ? H.toSubmit : timesheet.status}
              />
            </dl>
          </Panel>
        </div>
        <TimesheetSubmitForm
          timesheetId={timesheet.id}
          scheduledStart={timesheet.actualStart ?? timesheet.scheduledStart}
          scheduledEnd={timesheet.actualEnd ?? timesheet.scheduledEnd}
          breakMinutes={timesheet.breakMinutes}
          status={timesheet.status}
          clientName={timesheet.branch.tenant.name}
          payoutSpeed={payoutPrefs.speed}
          payroll={isPayroll}
          hourlyRateCents={timesheet.hourlyRateCents}
          gpsBacked={Boolean(timesheet.actualStart && timesheet.actualEnd)}
          earningsToBank={destination === "bank"}
          fastPay={fastPayAvailable(fastPaySettings)}
          termsAccepted={termsAccepted}
          gepland={{ start: timesheet.scheduledStart, end: timesheet.scheduledEnd, breakMinutes: timesheet.assignment.shift.breakMinutes }}
          naarHuis={timesheet.status === "DRAFT" || timesheet.status === "SUBMITTED" ? await leesNaarHuis(timesheet.id) : null}
        />
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 px-5 py-3">
      <dt className="text-neutralx-500">{label}</dt>
      <dd className="text-right font-medium text-ink">{value}</dd>
    </div>
  );
}
