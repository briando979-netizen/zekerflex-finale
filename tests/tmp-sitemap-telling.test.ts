import { describe, it, vi } from "vitest";
vi.mock("@/lib/prisma", () => ({ prisma: {} }));
vi.mock("@/lib/public-shifts", () => ({ publicOpenShifts: async () => [] }));
vi.mock("@/lib/ontwerp/paginas-store", () => ({ paginaLijst: async () => [] }));
import sitemap from "@/app/sitemap";
describe("telling", () => {
  it("telt", async () => {
    const r = await sitemap();
    const urls = r.map((x) => x.url);
    const dubbel = urls.filter((u, i) => urls.indexOf(u) !== i);
    const groep: Record<string, number> = {};
    for (const u of urls) { const p = new URL(u).pathname.split("/")[1] ?? ""; groep[p] = (groep[p] ?? 0) + 1; }
    require("node:fs").appendFileSync("C:/Users/pc/AppData/Local/Temp/claude/s/817203639335/scratchpad/sitemap-telling.txt", "TOTAAL"+ " " + urls.length + " DUBBEL " + dubbel.length + "\n" + JSON.stringify(Object.entries(groep).sort((a, b) => b[1] - a[1]).slice(0, 40)) + "\n" + "lastmod " + r.filter((x) => x.lastModified).length + "\n"); console.log("TOTAAL", urls.length, "DUBBEL", dubbel.length, dubbel.slice(0, 5));
    console.log(JSON.stringify(Object.entries(groep).sort((a, b) => b[1] - a[1]).slice(0, 40)));
    console.log("met lastmod", r.filter((x) => x.lastModified).length);
  });
});
