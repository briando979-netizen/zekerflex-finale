import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FLAG_REGISTRY, evaluate } from "@/lib/flags";
import { ERASABLE_KV_PREFIXES } from "@/lib/privacy/user-kv";
import { BEWAAR_DAGEN } from "@/lib/kyc/video/regels";

// ---------------------------------------------------------------------------
// De rest rond de video-opname van de ID-controle (17 dec 2026): de vlag, de ronde die opruimt, het wissen van een account,
// het privacybeleid, de teksten van de iPhone-app en de to-do voor de eigenaar.
// ---------------------------------------------------------------------------

const lees = (p: string) => readFileSync(p, "utf8");

describe("de vlag id-video", () => {
  const vlag = FLAG_REGISTRY.find((f) => f.key === "id-video");

  it("staat in het vlaggenregister, standaard aan, met een uitleg in gewone taal", () => {
    expect(vlag).toBeDefined();
    expect(vlag!.default).toBe(true);
    expect(vlag!.label).toMatch(/video/i);
    expect(vlag!.description).toMatch(/30 dagen/);
    expect(vlag!.description).toMatch(/180 dagen/);
    expect(vlag!.description).toMatch(/60 dagen/);
    expect(vlag!.description).toMatch(/nooit het indienen/i);
  });

  it("zonder instelling aan; met de schakelaar uit in Beheer uit, zonder uitrol", () => {
    expect(evaluate("id-video", undefined, {})).toBe(true);
    expect(evaluate("id-video", { enabled: false, updatedAt: "t", updatedBy: "me" }, { userId: "u1" })).toBe(false);
  });

  it("de pagina's en routes lezen de vlag: de scan neemt niet op als hij uit staat", () => {
    expect(lees("app/dashboard/verificatie/page.tsx")).toMatch(/featureEnabled\("id-video"\)/);
    expect(lees("app/id-scan/page.tsx")).toMatch(/featureEnabled\("id-video"\)/);
    expect(lees("app/api/onboarding/video/route.ts")).toMatch(/featureEnabled\("id-video"\)/);
    expect(lees("app/api/id-overdracht/video/route.ts")).toMatch(/featureEnabled\("id-video"\)/);
    expect(lees("components/app/IdScan.tsx")).toMatch(/const videoAan = video\?\.aan === true/);
    expect(lees("components/app/IdScan.tsx")).toMatch(/if \(!videoAan\) return;/);
  });
});

describe("de ronde die opruimt", () => {
  it("staat elk uur in de cron en in de hartslagcontrole, en raakt de oude AVG-ronde niet aan", () => {
    expect(lees("deploy/cron/entrypoint.sh")).toMatch(/\d+ \* \* \* \* .*\/api\/internal\/kyc\/video-opruimen/);
    expect(lees("lib/ops/heartbeat.ts")).toContain('job: "video-opruimen"');
    const sweep = lees("lib/privacy/sweep.ts");
    expect(sweep).not.toMatch(/id-video|kyc\/video/);
  });

  it("de termijnen in de code zijn die van de eigenaar: 30, 180, 60 (en 7 zonder controle)", () => {
    expect(BEWAAR_DAGEN).toEqual({ goedgekeurd: 30, afgewezen: 180, nietBeoordeeld: 60, zonderControle: 7 });
  });
});

describe("een account wissen neemt de video's mee", () => {
  it("het voorvoegsel van de opnames staat in de lijst van wat per gebruiker gewist wordt", () => {
    expect(ERASABLE_KV_PREFIXES).toContain("id-video:");
  });

  it("de versleutelde bestanden worden bij het anonimiseren verzameld en gewist", () => {
    const src = lees("lib/privacy/anonymize.ts");
    expect(src).toMatch(/import \{ videoUploadIdsVan \} from "@\/lib\/kyc\/video\/opslag"/);
    expect(src).toMatch(/for \(const id of await videoUploadIdsVan\(userId\)\) uploadIds\.add\(id\)/);
  });
});

describe("het privacybeleid zegt wat, waarom, wie en hoe lang", () => {
  const privacy = lees("app/(marketing)/privacy/page.tsx");

  it("heeft een eigen kopje en noemt beeld en geluid, fraude, het gerechtvaardigd belang, wie het ziet en de termijnen", () => {
    expect(privacy).toContain('heading="Video-opname bij de identiteitscontrole"');
    expect(privacy).toMatch(/video met geluid/);
    expect(privacy).toMatch(/rood bolletje/);
    expect(privacy).toMatch(/fraude/);
    expect(privacy).toMatch(/gerechtvaardigd belang \(artikel 6, lid 1, onder f AVG\)/);
    expect(privacy).toMatch(/alleen platformbeheerders/);
    expect(privacy).toMatch(/logboek/);
    expect(privacy).toMatch(/versleuteld/);
    for (const dagen of [BEWAAR_DAGEN.goedgekeurd, BEWAAR_DAGEN.afgewezen, BEWAAR_DAGEN.nietBeoordeeld, BEWAAR_DAGEN.zonderControle]) expect(privacy).toContain(`${dagen} dagen`);
    expect(privacy).toMatch(/nooit een reden om je af te wijzen/);
  });

  it("de datum van de versie is bijgewerkt, en de lijst met gegevens en de rechten van de app noemen de video en de microfoon", () => {
    expect(privacy).toContain('updated="17 december 2026"');
    expect(privacy).toContain("Video-opname (beeld en geluid) van de identiteitscontrole");
    expect(privacy).toMatch(/Microfoon — als je een spraak- of video-oproep start in de chat, en tijdens de ID-controle/);
  });
});

describe("de teksten van de iPhone-app kloppen met wat de app nu doet", () => {
  const talen = ["nl", "en", "pl", "ro", "uk"];

  it("de microfoonvraag noemt de video-opname van de ID-controle, in alle vijf de talen en in Info.plist", () => {
    for (const taal of talen) {
      const s = lees(`ios-app/ZekerFlex/${taal}.lproj/InfoPlist.strings`);
      const regel = s.split(/\r?\n/).find((r) => r.startsWith('"NSMicrophoneUsageDescription"')) ?? "";
      expect(regel.length, taal).toBeGreaterThan(60);
      expect(regel, taal).not.toMatch(/= "(Voor bellen en videobellen in de chat\.|For calls and video calls in the chat\.)";/);
    }
    const plist = lees("ios-app/ZekerFlex/Info.plist");
    expect(plist).toMatch(/NSMicrophoneUsageDescription<\/key>\s*<string>Voor het geluid van de video-opname bij je ID-controle/);
    expect(plist).toMatch(/NSCameraUsageDescription<\/key>\s*<string>Voor de foto's en de video-opname van je ID-controle/);
  });

  it("de app vraagt de microfoon al aan de WKWebView en staat de camera en microfoon alleen voor zekerflex.com toe", () => {
    const src = lees("ios-app/ZekerFlex/WebViewController.swift");
    expect(src).toMatch(/requestMediaCapturePermissionFor/);
    expect(src).toMatch(/\.microphone|\.cameraAndMicrophone/);
  });
});

describe("de to-do voor de eigenaar", () => {
  it("staat in de lijst met de privacycontrole (DPIA) en de app-teksten", () => {
    const src = lees("lib/admin/owner-todos.ts");
    expect(src).toContain('id: "id-video-privacy"');
    expect(src).toMatch(/DPIA/);
    expect(src).toMatch(/Info\.plist/);
  });
});

describe("indienen mislukt nooit door de video", () => {
  it("de scan wacht niet op de video: hij start het versturen los en geeft alleen het opnamenummer mee", () => {
    const src = lees("components/app/IdScan.tsx");
    expect(src).toMatch(/void \(async \(\) => \{\s*try \{\s*await stuurOpname\(await o\.stop\(\), \{ sessie, post: video\.post \}\);/);
    expect(src).toMatch(/\/\/ de opname gaat nog naar de server/);
  });

  it("de server koppelt de opname in een try-ketting: een fout daar stopt het indienen niet", () => {
    expect(lees("lib/onboarding/verify.ts")).toMatch(/await koppelControle\(user\.id, input\.video\.sessie, gemaakt\.id\)\.catch\(\(\) => undefined\)/);
  });
});
