import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { isPublicApiRoute } from "@/lib/auth/public-routes";

// De derde deur (21 dec 2026). De middleware weigert elke /api-route zonder sessie (eerste deur). De bewaker
// tests/api-toegang.test.ts eist dat een beschermde route óók controleert WIE er aanklopt (tweede deur).
//
// Maar "ingelogd zijn" is niet genoeg voor een route met een nummer in het adres, zoals /api/invoices/<id> of
// /api/inbox/<threadId>: die moet het object ook aan DEZE persoon koppelen, anders kan een ingelogde gebruiker
// de factuur, chat of pas van iemand anders opvragen door simpelweg een ander nummer te proberen (een "IDOR").
// Precies zo ontstonden vroeger de disputes-console- en GraphQL-lekken (zie lib/auth/handlers.ts).
//
// Deze bewaker eist daarom: elke dynamische [id]-route die niet openbaar is, bevat minstens één spoor van
// object-afscherming — het bedrijf/branch uit de sessie (withOrganizationAccess, eigenOrganisatie, …), een
// expliciete toegangscheck (mayAccess, canAccess, isMember, kanaalToegang, …), of de eigen gebruiker/rekening
// (p.userId, principal.userId, accountForPrincipal, …). Een route die het id rauw opzoekt en teruggeeft zonder
// zo'n spoor valt door de mand — tenzij hij bewust alleen een openbaar plaatje teruggeeft (zie UITZONDERINGEN).

const ROOT = process.cwd();
const rel = (file: string) => relative(ROOT, file).split(sep).join("/");

function routes(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) return routes(full);
    return entry === "route.ts" ? [full] : [];
  });
}

const alle = routes(join(ROOT, "app", "api")).map((f) => ({ pad: rel(f), bron: readFileSync(f, "utf8") }));
const urlVan = (pad: string) => "/" + pad.replace(/^app\//, "").replace(/\/route\.ts$/, "");
// een concreet pad om isPublicApiRoute mee te vragen: [slug] → x, [...pad] → x (zoals openbare-grens-middleware.test.ts)
const concreet = (pad: string) => pad.replace(/\[\[?\.{0,3}[^\]]+\]\]?/g, "x");
// heeft het adres een dynamisch stuk ([id], [...pad], …)?
const isDynamisch = (pad: string) => /\[[^\]]+\]/.test(pad);

// Elke manier waarop dit project een object aan de aanvrager koppelt. Bewust NIET requirePrincipal/withAuth op
// zichzelf: dat is alleen "ingelogd" (tweede deur) en zegt niets over of DIT object van jou is.
const OBJECT_AFSCHERMING =
  /withOrganizationAccess|withBranchAccess|assertOrganizationAccess|assertBranchAccess|requireApiKey|requireRole|withAdminAccess|hasRole|eigenOrganisatie|employerTenant|resolveEmployerScope|resolveTenantScope|accountForPrincipal|kanaalToegang|eisKlantenservice|eis[A-Z][a-z]|mayAccess|canAccess|assertAccess|heeftToegang|magBij|magZien|magSchrijven|isMember|canManage|isSalesPartner|requireMailbox|requireWorker|requireFreelancer|\b(?:p|principal)\.userId\b|\b(?:p|principal)\.sub\b|eigen[A-Z]/;

// Bewust zonder object-afscherming: deze dynamische routes geven alleen een openbaar plaatje of een openbare
// contactkaart terug (geen privégegevens), en zijn voor elke ingelogde gebruiker bedoeld — zo tonen avatars en
// bedrijfslogo's zich in de chat en op profielen. Een route hier toevoegen vraagt een reden.
// (Let op: /api/orgs/<id>/photo staat niet hier maar is al openbaar via isPublicApiRoute — ORG_PHOTO_PATTERN.)
const UITZONDERINGEN = new Set<string>([
  "app/api/profile/[userId]/avatar/route.ts", // openbare profielfoto, zichtbaar in chat en directory
  "app/api/profile/[userId]/card/route.ts", // openbare contactkaart (naam, avatar, online-status), geen privégegevens
]);

const dynamisch = alle.filter((r) => isDynamisch(r.pad) && !isPublicApiRoute(concreet(urlVan(r.pad))));

describe("elke nummer-route koppelt het object aan de aanvrager (geen IDOR)", () => {
  it("er zijn genoeg dynamische routes om te bewaken (anders klopt de scan niet)", () => {
    expect(dynamisch.length).toBeGreaterThan(100);
  });

  it("geen beschermde [id]-route zonder spoor van object-afscherming", () => {
    const open = dynamisch
      .filter((r) => !UITZONDERINGEN.has(r.pad))
      .filter((r) => !OBJECT_AFSCHERMING.test(r.bron))
      .map((r) => r.pad);
    // Staat hier een route: koppel het object aan de aanvrager (bedrijf/branch uit de sessie, een toegangscheck,
    // of p.userId), of — als hij echt alleen een openbaar plaatje teruggeeft — zet hem in UITZONDERINGEN met een reden.
    expect(open).toEqual([]);
  });
});

describe("de uitzonderingen blijven kloppen", () => {
  it("elke uitzondering bestaat nog, is nog dynamisch en nog niet-openbaar", () => {
    for (const pad of UITZONDERINGEN) {
      expect(existsSync(join(ROOT, pad)), `weggehaald? ${pad}`).toBe(true);
      expect(isDynamisch(pad), `niet meer dynamisch: ${pad}`).toBe(true);
      expect(isPublicApiRoute(concreet(urlVan(pad))), `nu openbaar, haal uit de lijst: ${pad}`).toBe(false);
    }
  });

  it("geen uitzondering die inmiddels zelf object-afscherming heeft (dan kan hij uit de lijst)", () => {
    const overbodig = [...UITZONDERINGEN].filter((pad) => {
      const bron = alle.find((r) => r.pad === pad)?.bron ?? "";
      return OBJECT_AFSCHERMING.test(bron);
    });
    expect(overbodig, "deze mogen uit UITZONDERINGEN").toEqual([]);
  });
});
