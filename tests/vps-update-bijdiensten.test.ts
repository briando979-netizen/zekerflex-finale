import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// 25 dec 2026 (eigenaar: "ja"): de bijdiensten die op 22 dec zijn gestopt (metabase, outline, forgejo, ollama, whisper,
// coturn, headscale, vpn-uitgang) gingen bij elke uitrol weer aan, want vps-update.sh deed `up -d` met hun namen. Daarna
// was er te weinig geheugen vrij en wachtte de volgende Auto-uitrol. Een uitrol houdt ze nu alleen bij als ze al draaiden.

const script = readFileSync(join(process.cwd(), "deploy/scripts/vps-update.sh"), "utf8").replace(/\r\n/g, "\n");
const blok = /# --- bijdiensten begin ---\n([\s\S]*?)# --- bijdiensten eind ---/.exec(script)?.[1] ?? "";
const heeftBash = spawnSync("bash", ["-c", "true"]).status === 0;
const BIJ = ["coturn", "headscale", "vpn-uitgang", "metabase", "outline", "whisper", "forgejo", "ollama"];

/** Draait het blok met een nagemaakte `sudo docker ps` die deze containers als draaiend toont. */
function draai(draaiend: string[], erna = "") {
  const namen = draaiend.map((n) => `zekerflex-${n}-1`).join("\\n");
  const code = `sudo() { if [ "$1 $2" = "docker ps" ]; then printf '${namen}\\n'; fi; }\n${blok}\necho "LIJST=[$BIJDIENSTEN]"\n${erna}`;
  const r = spawnSync("bash", ["-c", code], { encoding: "utf8" });
  return r.stdout;
}

describe("vps-update.sh en de bijdiensten", () => {
  it("noemt bij `up -d` alleen de vaste diensten plus de bijdiensten die al draaiden", () => {
    expect(blok).not.toBe("");
    expect(script).toContain("sudo $C up -d app backup crowdsec $BIJDIENSTEN");
    for (const d of BIJ) {
      expect(script, d).toMatch(new RegExp(`for d in [^\\n]*\\b${d}\\b`));
      // geen enkele `up -d`-regel noemt een bijdienst nog bij naam (behalve coturn bij een gewijzigd opstartscript)
      for (const regel of script.split("\n").filter((r) => /\bup -d\b/.test(r) && !r.trim().startsWith("#"))) {
        if (d === "coturn" && regel.includes("--force-recreate coturn")) continue;
        expect(regel, `${d} in: ${regel.trim()}`).not.toMatch(new RegExp(`\\b${d}\\b`));
      }
    }
  });

  it("maakt coturn alleen opnieuw aan als hij draait", () => {
    expect(script).toMatch(/if bijdienst_aan coturn && \[ "\$\(sudo docker exec zekerflex-coturn-1/);
  });

  it.runIf(heeftBash)("neemt alleen de draaiende bijdiensten op", () => {
    expect(draai([])).toContain("LIJST=[]");
    expect(draai([])).toContain("bijdiensten die draaien: geen");
    const uit = draai(["metabase", "ollama", "app", "postgres"]);
    expect(uit).toContain("LIJST=[ metabase ollama]");
    // een container met een langere naam telt niet mee (grep -x)
    expect(draai(["metabase-extra"])).toContain("LIJST=[]");
  });

  it.runIf(heeftBash)("bijdienst_aan herkent alleen een hele naam", () => {
    const uit = draai(["vpn-uitgang"], 'bijdienst_aan vpn-uitgang && echo JA1; bijdienst_aan vpn || echo NEE2; bijdienst_aan coturn || echo NEE3');
    expect(uit).toContain("JA1");
    expect(uit).toContain("NEE2");
    expect(uit).toContain("NEE3");
  });
});
