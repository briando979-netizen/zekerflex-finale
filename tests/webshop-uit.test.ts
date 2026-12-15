import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { WEBSHOP_AAN } from "@/lib/shop/aan";

// 21 nov 2026 (eigenaar): "de webshop en alles eromheen is niet meer nodig en kan weg". Eén schakelaar (lib/shop/aan.ts):
// /shop naar de voorpagina, de taken van de webshop (CJ, voorraadmelding, productlijst voor AI-assistenten) doen niets meer
// (de CJ-ronde gaf duizenden foutmeldingen per dag), en de webshoptaken staan niet meer in Beheer → Te doen. De code blijft.

const lees = (f: string) => readFileSync(path.join(process.cwd(), f), "utf8");

describe("de webshop staat uit", () => {
  it("de schakelaar staat uit", () => {
    expect(WEBSHOP_AAN).toBe(false);
  });

  // 22 nov 2026: de shoppagina's zijn weg uit deze app. De foto's in public/shop blijven gewoon werken.
  // 15 dec 2026 (eigenaar: "maak de webshop weer die wij eerder hadden ... ook met de doorverwijslink onder zekerflex.com"):
  // de webshop is terug als eigen dienst op shop.zekerflex.com (een eigen container, niet in deze code). /shop en de oude
  // shopadressen gaan daarheen, tijdelijk (307). In deze app zelf blijft de shop uit: geen app/shop, de schakelaar uit.
  it("elke /shop-pagina gaat naar de webshop op shop.zekerflex.com", async () => {
    expect(existsSync(path.join(process.cwd(), "app/shop/page.tsx"))).toBe(false);
    expect(existsSync(path.join(process.cwd(), "app/shop/layout.tsx"))).toBe(false);
    type Regel = { source: string; destination: string; permanent: boolean };
    const mod = (await import(pathToFileURL(path.join(process.cwd(), "next.config.mjs")).href)) as { default: { redirects: () => Promise<Regel[]> } };
    const regels = await mod.default.redirects();
    for (const bron of ["/shop", "/shop/:slug([^./]+)", "/shop/bestelling/:id", "/shop/p/:code"]) {
      const r = regels.find((x) => x.source === bron);
      expect(r, bron).toBeDefined();
      expect(r?.destination, bron).toBe("https://shop.zekerflex.com/");
      expect(r?.permanent, bron).toBe(false);
    }
    expect(existsSync(path.join(process.cwd(), "app/shop"))).toBe(false);
  });

  // 22 nov 2026 (fase C): de taken van CJ en de productlijst voor AI-assistenten zijn weg; de voorraadmelding blijft (die ruimt oude adressen op)
  it("de taken van CJ en de productlijst voor AI-assistenten zijn weg", () => {
    for (const r of ["agent-catalogus", "cj-bijwerken", "cj-fotos-verhuizen", "cj-volgen", "cj-wachtrij"]) {
      expect(existsSync(path.join(process.cwd(), `app/api/internal/shop/${r}/route.ts`)), r).toBe(false);
      expect(lees("deploy/cron/entrypoint.sh"), r).not.toContain(`/api/internal/shop/${r}"`);
    }
  });

  // 29 nov 2026 (eigenaar: de webshop helemaal weg, Beheer blijft): de openbare kant is uit de code. Alleen wat Beheer nog
  // leest blijft: de cijfers (/api/shop/stats) en de productfoto's (/api/shop/media/<id>).
  it("de openbare webshop, zijn taken en de bestelling via Stripe zijn weg", () => {
    for (const r of ["orders", "products", "voorraadmelding", "feed", "beeld", "model3d"]) {
      expect(existsSync(path.join(process.cwd(), `app/api/shop/${r}`)), r).toBe(false);
    }
    for (const r of ["stats/route.ts", "media/[id]/route.ts"]) expect(existsSync(path.join(process.cwd(), `app/api/shop/${r}`)), r).toBe(true);
    expect(existsSync(path.join(process.cwd(), "app/api/internal/shop"))).toBe(false);
    expect(existsSync(path.join(process.cwd(), "app/api/internal/winkel-agent"))).toBe(false);
    expect(existsSync(path.join(process.cwd(), "components/shop"))).toBe(false);
    const cron = lees("deploy/cron/entrypoint.sh");
    expect(cron).not.toContain("/api/internal/shop/");
    expect(cron).not.toContain("/api/internal/winkel-agent/");
    const hartslag = lees("lib/ops/heartbeat.ts");
    expect(hartslag).not.toContain('job: "voorraadmelding"');
    expect(hartslag).not.toContain('job: "winkel-agent"');
    const stripe = lees("app/api/webhooks/stripe/route.ts");
    expect(stripe).not.toMatch(/from "@\/lib\/shop\//);
    expect(stripe).toContain("de webshop is weg — terugbetalen");
  });

  it("de webshoptaken van de eigenaar vallen weg", () => {
    const todos = lees("lib/admin/owner-todos.ts");
    expect(todos).toContain("(WEBSHOP_AAN || !WEBSHOP_TAKEN.has(t.id))");
    for (const id of ["webshop-leverancier", "product-photos", "3d-models", "stripe-agentische-handel"]) expect(todos).toContain(`id: "${id}"`);
  });
});
