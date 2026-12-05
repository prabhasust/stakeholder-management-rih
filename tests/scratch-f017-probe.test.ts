// Scratch probe (deleted after use): prints facts about the 2.5.0 pack for the F-017 generator.
import { readFileSync } from "node:fs";
import { it } from "vitest";

it("prints", () => {
  const pack = JSON.parse(readFileSync("data/synthetic/generated/pack.json", "utf8"));
  const users = JSON.parse(readFileSync("data/synthetic/generated/seeded-hub-users.json", "utf8")).seededHubUsers;
  const out: string[] = [];
  const sorted = [...users].sort((a: any, b: any) => a.hubUserId.localeCompare(b.hubUserId));
  out.push(`engagers ${sorted.filter((u: any) => u.personaKey === "engager").map((u: any) => u.hubUserId).join(" ")}`);
  out.push(`others ${sorted.filter((u: any) => ["strategy-and-engagement-lead", "regulatory-manager", "gas-transition-lead", "connections-manager"].includes(u.personaKey)).map((u: any) => `${u.personaKey}=${u.hubUserId}`).join(" ")}`);
  const evo = new Set(pack.syntheticPersons.filter((p: any) => p.personKind === "evoenergy").map((p: any) => p.personId));
  const noEvo = (ids: string[]) => !ids.some((id) => evo.has(id));
  out.push(`emails without evo ${pack.items.filter((i: any) => i.kind === "email" && noEvo([i.mockSeedForm.from, ...(i.mockSeedForm.to ?? [])].filter(Boolean))).map((i: any) => i.itemId).join(" ")}`);
  out.push(`meetings without evo ${pack.items.filter((i: any) => i.kind === "meeting" && noEvo([i.mockSeedForm.organiser, ...(i.mockSeedForm.attendees ?? [])].filter(Boolean))).map((i: any) => i.itemId).join(" ")}`);
  out.push(`multi-evo emails ${pack.items.filter((i: any) => i.kind === "email" && [i.mockSeedForm.from, ...(i.mockSeedForm.to ?? [])].filter((x: string) => evo.has(x)).length > 1).length}`);
  out.push(`multi-evo meetings ${pack.items.filter((i: any) => i.kind === "meeting" && [i.mockSeedForm.organiser, ...(i.mockSeedForm.attendees ?? [])].filter((x: string) => evo.has(x)).length > 1).length}`);
  out.push(`email offsets max ${Math.max(...pack.items.filter((i: any) => i.kind === "email").map((i: any) => i.dateOffsetDays))} meeting max ${Math.max(...pack.items.filter((i: any) => i.kind === "meeting").map((i: any) => i.dateOffsetDays))}`);
  const docs = pack.items.filter((i: any) => i.kind === "document" && !i.plant);
  out.push(`doc form keys ${[...new Set(docs.map((i: any) => Object.keys(i.mockSeedForm).sort().join("+")))].join(" | ")}`);
  out.push(`doc types ${JSON.stringify(docs.map((i: any) => [i.itemId, i.mockSeedForm.documentType ?? i.mockSeedForm.contentType ?? i.mockSeedForm.title]).slice(0, 30))}`);
  out.push(`email form keys ${[...new Set(pack.items.filter((i: any) => i.kind === "email").map((i: any) => Object.keys(i.mockSeedForm).sort().join("+")))].join(" | ")}`);
  out.push(`meeting form keys ${[...new Set(pack.items.filter((i: any) => i.kind === "meeting").map((i: any) => Object.keys(i.mockSeedForm).sort().join("+")))].join(" | ")}`);
  console.log(out.join("\n"));
});
