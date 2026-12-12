"use server";

import { AuthError } from "next-auth";
import { signIn } from "@/lib/auth/nextauth";
import { registerAccount, registerSchema } from "@/lib/auth/register";
import { sendVerificationEmail } from "@/lib/auth/email-verify";
import { onthoudAanmeldTaal } from "@/lib/i18n/aanmeld-taal";
import { wachtwoordProbleem } from "@/lib/auth/password";
import { AppError } from "@/lib/errors";
import { normaliseerTelefoon } from "@/lib/spoed/regels";
import { logger } from "@/lib/logger";
import { bezorgingMislukt } from "@/lib/mail/test-adres";
import { cookies } from "next/headers";
import { bewaarConceptVoorGebruiker, leesConceptUitFormulier } from "@/lib/klusconcept/server-opslag";
import { TIP_COOKIE, normaliseerCode } from "@/lib/rewards/aanbrengbonus";

export interface RegisterState {
  error: string | null;
}

export async function registerAction(
  _prev: RegisterState,
  formData: FormData,
): Promise<RegisterState> {
  const parsed = registerSchema.safeParse({
    type: formData.get("type"),
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    password: formData.get("password"),
    passwordConfirm: formData.get("passwordConfirm") ?? undefined,
    phone: formData.get("phone") || undefined,
    companyName: formData.get("companyName") || undefined,
    kvkNumber: formData.get("kvkNumber") || undefined,
    land: formData.get("land") || undefined,
    workerKind: formData.get("workerKind") || undefined,
    dashboard: formData.get("dashboard") || undefined,
  });

  if (!parsed.success) {
    const first = parsed.error.issues[0]?.message ?? "Controleer de ingevulde gegevens.";
    return { error: first };
  }

  // Het telefoonnummer hoort bij het aanmaken van het account en is verplicht, voor werkers en bedrijven (7 dec 2026,
  // eigenaar): "Je gegevens" vraagt het daarna niet meer. Alleen in dit formulier; /api/register en de demo-accounts
  // blijven zoals ze waren.
  {
    const nummer = normaliseerTelefoon(parsed.data.phone);
    if (!nummer) return { error: "Vul je telefoonnummer in, bijvoorbeeld 06 12345678." };
    parsed.data.phone = nummer;
  }

  // Wachtwoordkwaliteit, aan de serverkant (dezelfde controle als /api/register: lib/auth/password.ts).
  const probleem = await wachtwoordProbleem(parsed.data.password, [parsed.data.email, parsed.data.fullName]);
  if (probleem) return { error: probleem };

  let account;
  try {
    account = await registerAccount(parsed.data);
  } catch (err) {
    if (err instanceof AppError) return { error: err.message };
    return { error: "Aanmaken van het account is mislukt. Probeer het opnieuw." };
  }

  // Het klusconcept van /klus-plaatsen (verborgen veld) bij de gebruiker bewaren: NewShiftForm haalt het op als
  // deze browser er lokaal geen heeft. Een kapot of te oud concept houdt het aanmelden niet tegen.
  if (parsed.data.type === "bedrijf") {
    const concept = leesConceptUitFormulier(formData.get("klusConcept"));
    if (concept) {
      await bewaarConceptVoorGebruiker(account.userId, concept).catch((err: unknown) =>
        logger.warn("klusconcept bewaren mislukt", { userId: account.userId, error: (err as Error).message }),
      );
    }
    // De aanbrengbonus (lib/rewards/aanbrengbonus.ts): kwam het bedrijf binnen via de link van een werker (/tip/<code>), dan
    // staat de code in het verborgen veld van het formulier (de pagina las hem uit de cookie zf_tip) of nog in die cookie. Dit
    // legt de eerste werker vast; daarna verandert dat niet meer. Gooit nooit: het aanmelden gaat altijd door.
    try {
      const jar = await cookies();
      const veld = formData.get("aanbreng");
      const code = normaliseerCode(typeof veld === "string" ? veld : null) ?? normaliseerCode(jar.get(TIP_COOKIE)?.value);
      if (code) {
        const { legAanbrengVast } = await import("@/lib/rewards/aanbrengbonus-server");
        await legAanbrengVast({ code, nieuweUserId: account.userId });
        // de cookie heeft zijn werk gedaan: een volgende aanmelding op deze computer telt niet meer voor deze werker
        jar.delete(TIP_COOKIE);
      }
    } catch (err) {
      logger.warn("aanbrengbonus bij aanmelden mislukt", { userId: account.userId, error: (err as Error).message });
    }
    // De uitnodiging van een sales partner (lib/sales-partners/uitnodiging-server.ts): kwam het bedrijf via die link, dan
    // koppelt zijn registratie nu vanzelf aan dit nieuwe bedrijfsaccount. Gooit nooit: het aanmelden gaat altijd door.
    if (account.tenantId) {
      const { koppelUitnodigingNaAanmelden } = await import("@/lib/sales-partners/uitnodiging-server");
      await koppelUitnodigingNaAanmelden(formData.get("invite"), { id: account.tenantId, naam: parsed.data.companyName ?? "" });
    }
  }

  // Uitgenodigd door het beheer als verkoper (lib/sales-partners) of als klantenservicemedewerker (lib/klantenservice), als
  // werker of als bedrijf? Dan staat die werkplek vanzelf aan (lib/medewerkers). Gooit nooit: het aanmelden gaat altijd door.
  {
    const { activeerVerkoperNaAanmelden } = await import("@/lib/sales-partners/verkoper-uitnodiging-server");
    await activeerVerkoperNaAanmelden(account.userId, parsed.data.email);
    const { klantenserviceUitnodiger } = await import("@/lib/klantenservice/uitnodiging-server");
    await klantenserviceUitnodiger.activeerNaAanmelden(account.userId, parsed.data.email);
  }

  // De gebruiker komt hierna op /verifieer-email, waar hij zelf een nieuwe mail kan aanvragen: alleen loggen.
  try {
    // de taal die de werker zelf koos (cookie), onthouden voor zijn mails en pushes; nooit een gok, nooit overschrijven
    await onthoudAanmeldTaal(account.userId, parsed.data.type);
    const mail = await sendVerificationEmail(account.userId, account.email, parsed.data.fullName);
    if (mail.sent && bezorgingMislukt(mail, account.email)) logger.warn("verificatiemail niet afgeleverd", { userId: account.userId, transport: mail.transport });
  } catch (err) {
    logger.warn("verificatiemail versturen mislukt", { userId: account.userId, error: (err as Error).message });
  }

  try {
    await signIn("credentials", {
      email: parsed.data.email.toLowerCase().trim(),
      password: parsed.data.password,
      redirectTo: "/verifieer-email",
    });
    return { error: null };
  } catch (err) {
    // A successful signIn throws NEXT_REDIRECT which must propagate.
    if (err instanceof AuthError) {
      return { error: "Account aangemaakt, maar automatisch inloggen lukte niet. Log handmatig in." };
    }
    throw err;
  }
}
