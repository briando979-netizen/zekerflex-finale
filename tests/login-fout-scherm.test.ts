import { readFileSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

// 29 nov 2026 (onderzoek "is ZekerFlex af"): na één foute poging waren e-mail én wachtwoord leeg, zodat opnieuw proberen
// kapot leek; na vijf pogingen bleef "Ongeldige inloggegevens." staan, ook met het juiste wachtwoord (het slot van
// 15 minuten, lib/auth/login-throttle.ts). Nu blijft het adres staan en zegt het scherm dat het slot erop zit.

const { NepAuthError, signIn } = vi.hoisted(() => {
  class NepAuthError extends Error {
    constructor(public code: string) {
      super(code);
    }
  }
  return { NepAuthError, signIn: vi.fn() };
});
vi.mock("next-auth", () => ({ AuthError: NepAuthError }));
vi.mock("next/navigation", () => ({ redirect: vi.fn(), RedirectType: { replace: "replace" } }));
vi.mock("@/lib/env", () => ({ env: { APP_BASE_URL: "https://zekerflex.com" } }));
vi.mock("@/lib/auth/nextauth", () => ({ signIn }));
vi.mock("@/lib/auth/apple", () => ({ appleConfig: () => null }));
vi.mock("@/lib/auth/two-factor", () => ({ mintLoginChallenge: () => "c", openLoginChallenge: () => null }));

import { loginAction } from "@/app/login/actions";

const formulier = (velden: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(velden)) f.set(k, v);
  return f;
};

describe("inloggen na een fout", () => {
  beforeEach(() => {
    signIn.mockReset();
  });

  it("een fout wachtwoord laat het e-mailadres staan", async () => {
    signIn.mockRejectedValue(new NepAuthError("credentials"));
    const r = await loginAction({ error: null }, formulier({ email: "jan@voorbeeld.nl", password: "fout" }));
    expect(r.error).toBe("Ongeldige inloggegevens.");
    expect(r.email).toBe("jan@voorbeeld.nl");
  });

  it("na te veel pogingen zegt het scherm dat het slot erop zit", async () => {
    signIn.mockRejectedValue(new NepAuthError("locked"));
    const r = await loginAction({ error: null }, formulier({ email: "jan@voorbeeld.nl", password: "goed" }));
    expect(r.error).toContain("15 minuten geblokkeerd");
    expect(r.needsCode).toBeUndefined();
  });

  it("het formulier vult het adres van de vorige poging weer in", () => {
    const src = readFileSync(path.join(process.cwd(), "components/auth/LoginForm.tsx"), "utf8");
    expect(src).toMatch(/name="email" defaultValue=\{state\.email \?\? ""\}/);
  });
});
