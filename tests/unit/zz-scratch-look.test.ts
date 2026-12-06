import { readFileSync } from "node:fs";
import { it } from "vitest";
it("look", () => {
  const read = (p: string) => JSON.parse(readFileSync(p, "utf8"));
  const records = read("data/synthetic/seeds/sys-006.json");
  const documents = read("data/synthetic/seeds/sys-004.json");
  const assistant = read("data/synthetic/seeds/sys-009.json");
  const items = new Map([...records.records, ...documents.records].map((r: any) => [r.itemId, r]));
  const out: string[] = [];
  const current = new Set(records.records.filter((r: any) => r.mockSeedForm["@srih.entitySet"] === "srih_positions").map((r: any) => r.mockSeedForm._srih_currentapprovedversion_value));
  const bad = new Map<string, string>();
  for (const q of assistant.questionSet) for (const part of q.answerParts) for (const s of part.sources) {
    const f = (items.get(s.itemId) as any).mockSeedForm;
    const set = f["@srih.entitySet"];
    let why = "";
    if (f.statecode !== undefined && f.statecode !== 0) why = "inactive";
    else if ((set === "srih_interactions" || set === "srih_captureitems") && f.srih_status !== "confirmed") why = `status ${f.srih_status}`;
    else if (set === "contacts" && f.srih_verified === false) why = "unverified";
    else if (set === "srih_positionversions" && !current.has(f.srih_positionversionid)) why = "noncurrent";
    else if (set === "srih_migrationrows" && f.srih_verified !== true) why = "migration";
    if (why) bad.set(`${q.questionId} ${s.itemId}`, why);
  }
  out.push(`violations ${bad.size}`, ...[...bad].slice(0, 30).map(([k, v]) => `${k} ${v}`));
  out.push("people-of-ACT: sample contacts");
  const names = records.records.filter((r: any) => r.mockSeedForm["@srih.entitySet"] === "contacts").map((r: any) => `${r.itemId}:${r.mockSeedForm.fullname}:${r.scope}/${r.sensitivity}`);
  out.push(names.slice(16).join(" | "));
  throw new Error("\n" + out.join("\n"));
});
