// Scratch probe (deleted after use): prints facts about the 2.5.0 mail and calendar items.
import { readFileSync } from "node:fs";
import { it } from "vitest";

it("prints", () => {
  const pack = JSON.parse(readFileSync("data/synthetic/generated/pack.json", "utf8"));
  const plants = JSON.parse(readFileSync("data/synthetic/generated/plants.json", "utf8"));
  const out: string[] = [];
  const email = pack.items.find((i: any) => i.kind === "email" && i.itemId.startsWith("SRC-"));
  const meeting = pack.items.find((i: any) => i.kind === "meeting" && i.itemId.startsWith("SRC-"));
  out.push(`email ${JSON.stringify(email)}`);
  out.push(`meeting ${JSON.stringify(meeting)}`);
  for (const id of ["ACCESS-002", "ACCESS-005"]) out.push(`plantitem ${JSON.stringify(pack.items.find((i: any) => i.itemId.includes(id)))}`);
  out.push(`accessPlants ${JSON.stringify(plants.accessPlants.filter((p: any) => ["CON-02", "CON-03"].includes(p.targetConId)))}`);
  out.push(`plants keys ${Object.keys(plants).join(",")}`);
  const users = JSON.parse(readFileSync("data/synthetic/generated/seeded-hub-users.json", "utf8"));
  out.push(`engager ${JSON.stringify(users.seededHubUsers.find((u: any) => u.personaKey === "engager"))}`);
  out.push(`personaKeys ${JSON.stringify(users.seededHubUsers.reduce((a: any, u: any) => ((a[u.personaKey] = (a[u.personaKey] ?? 0) + 1), a), {}))}`);
  out.push(`screening ${JSON.stringify(pack.screening).slice(0, 400)}`);
  out.push(`evo ${JSON.stringify(pack.syntheticPersons.filter((p: any) => p.personKind === "evoenergy").slice(0, 2))}`);
  console.log(out.join("\n"));
});
