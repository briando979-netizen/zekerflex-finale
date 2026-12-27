// ---------------------------------------------------------------------------
// Tunable policy constants for the cancellation / no-show penalty system.
// No "opzegtermijn" (notice period) or collections timeline existed anywhere
// in the codebase before this — these are reasonable defaults, not a legal
// requirement baked into the platform; change them here if the business
// decides on different numbers.
// ---------------------------------------------------------------------------

/** Cancelling an accepted shift at least this many hours before it starts is free. */
export const NOTICE_HOURS = 24;

/** A shift this far past its start time with no check-in and no cancellation counts as a no-show. */
export const NO_SHOW_GRACE_MINUTES = 60;

/** Days a cancellation-penalty invoice has to be paid before the free statutory reminder goes out; also the term of the platform invoice (PLATFORM_FEE, voorwaarden art. 4: 14 dagen). */
export const INVOICE_DUE_DAYS = 14;

/** Dagen die het bedrijf heeft voor de factuur van de werker (SELF_BILL_FREELANCER): 30, zoals de site en de voorwaarden beloven. De platformfactuur blijft op INVOICE_DUE_DAYS. */
export const WERKER_FACTUUR_DAGEN = 30;

/** Days the WIK-mandated free 14-day notice gives on top of the due date before incassokosten may apply. */
export const WIK_REMINDER_GRACE_DAYS = 14;

/** Days after escalation (incassokosten charged) before the debtor is banned from the platform. */
export const INCASSO_TO_BAN_DAYS = 14;

/** Reliability-score penalty applied on a late cancellation (reliabilityScore lives on FreelancerProfile). */
export const LATE_CANCEL_RELIABILITY_PENALTY = 0.05;

/** Reliability-score penalty applied on a confirmed no-show — steeper than a late cancel. */
export const NO_SHOW_RELIABILITY_PENALTY = 0.15;

/**
 * Vergoedingen bij afzeggen, als percentage van de waarde van de klus (uren min pauze × uurtarief). Eigenaar 27 dec 2026:
 * zegt het bedrijf binnen een dag vóór aanvang af nadat iemand was uitgekozen, dan krijgt die kracht de hele klus betaald;
 * zegt het bedrijf af na zijn eigen annuleringstermijn maar eerder dan een dag vooraf, dan de helft. Zegt de kracht te laat af
 * zonder vervanger, of komt hij niet opdagen, dan kan het bedrijf de helft claimen. Alleen bij een zzp-klus (modelovereenkomst
 * artikel 7, lib/claims/zzp-klus.ts): bij uitzendwerk is het bureau de werkgever en mag een boete nooit naar de werkgever of
 * inlener gaan (artikel 7:650 BW).
 */
export const VOLLEDIG_BINNEN_UREN = 24;
export const PCT_BEDRIJF_NA_TERMIJN = 50;
export const PCT_BEDRIJF_LAATSTE_DAG = 100;
export const PCT_WERKER_TE_LAAT = 50;
export const PCT_WERKER_NO_SHOW = 50;
