import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// 30 nov 2026 (eigenaar: zekerflex.nl "behouden" en "laten doorwijzen"): zekerflex.nl kwam uit op een 401 van de Vimexx-
// sitebouwer. Zodra de A-records naar de VPS wijzen, stuurt Caddy elke bezoeker door naar zekerflex.com met hetzelfde pad.

const caddy = readFileSync(path.join(process.cwd(), "deploy/caddy/Caddyfile"), "utf8").split("\r\n").join("\n");

describe("zekerflex.nl gaat naar zekerflex.com", () => {
  const start = caddy.indexOf("zekerflex.nl, www.zekerflex.nl {");
  const blok = caddy.slice(start, caddy.indexOf("\n}\n", start) + 2);

  it("een eigen blok voor het kale en het www-domein, vóór het vangnet voor klantdomeinen", () => {
    expect(start).toBeGreaterThan(-1);
    expect(start).toBeLessThan(caddy.indexOf("https:// {"));
  });

  it("alleen een definitieve doorverwijzing met hetzelfde pad, geen app erachter", () => {
    expect(blok).toContain("redir https://zekerflex.com{uri} 308");
    expect(blok).not.toContain("reverse_proxy");
  });
});
