// F-023 T026 (TS-37; FR-010, FS-ACC-01): no risk door, domain or web file names a role. Who may escalate, close or
// archive is F-006's decision (`decideAction`, grants), so no risk code holds a role id, in code or in a comment.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ROLE_IDS } from "../../packages/access-model/vocabulary";

const FOLDERS: ReadonlyArray<{ folder: string; keep: (name: string) => boolean }> = [
  { folder: "services/bff/src/risks", keep: () => true },
  { folder: "services/bff/src/api", keep: (name) => name.startsWith("risk-") },
  // risk-types.ts is generated from the contract; its comments are the contract's own descriptions, not code.
  { folder: "apps/web/src/features/risks", keep: (name) => !name.includes(".test.") && name !== "risk-types.ts" },
];

const riskFiles = (): string[] => FOLDERS.flatMap(({ folder, keep }) => (existsSync(folder)
  ? readdirSync(folder).filter((name) => /\.tsx?$/.test(name) && keep(name)).map((name) => join(folder, name))
  : []));

// A role id with an underscore is only ever an id. A one-word id is also an English word that the approved messages
// use ("an engager", M-04), so it counts when it is written as a value: in quotes.
const rolesNamedIn = (text: string): string[] =>
  ROLE_IDS.filter((role) => (role.includes("_") ? text.includes(role) : new RegExp(`["'\`]${role}["'\`]`).test(text)));

describe("TS-37 the risk register names no role (FR-010)", () => {
  it("fs_acc_01 the scan finds a planted role name, so it can fail", () => {
    expect(rolesNamedIn("if (user.roles.includes('se_lead')) allow();")).toEqual(["se_lead"]);
    expect(rolesNamedIn('if (role === "engager") allow();')).toEqual(["engager"]);
    expect(rolesNamedIn("if (decideAction('approve', facts)) allow(); // an engager may own it")).toEqual([]);
  });

  it("fs_acc_01 the scan covers the risk doors, domain and web files", () => {
    for (const { folder } of FOLDERS) expect(riskFiles().some((file) => file.startsWith(folder)), folder).toBe(true);
    expect(riskFiles().some((file) => file.endsWith(".tsx")), "a risk screen").toBe(true);
  });

  it("fs_acc_01 no risk file names a role", () => {
    expect(riskFiles().flatMap((file) => rolesNamedIn(readFileSync(file, "utf8")).map((role) => `${file}: ${role}`))).toEqual([]);
  });
});
