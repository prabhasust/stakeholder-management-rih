// F-025 T034 (TS-31; FR-008, FR-020, FS-SOC-05, Story 6 sc. 6): no relationship door, domain or web file names a role.
// Who may record an assessment, or see a view, is F-006's decision (`decideAction`, grants, the column profile), so no
// relationship code holds a role id, in code or in a comment.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ROLE_IDS } from "../../packages/access-model/vocabulary";

const FOLDERS: ReadonlyArray<{ folder: string; keep: (name: string) => boolean }> = [
  { folder: "services/bff/src/relationships", keep: () => true },
  { folder: "services/bff/src/api", keep: (name) => name.startsWith("relationship-") },
  // relationship-types.ts is generated from the contract; its comments are the contract's own descriptions, not code.
  { folder: "apps/web/src/features/relationships", keep: (name) => !name.includes(".test.") && name !== "relationship-types.ts" },
];

const relationshipFiles = (): string[] => FOLDERS.flatMap(({ folder, keep }) => (existsSync(folder)
  ? readdirSync(folder).filter((name) => /\.tsx?$/.test(name) && keep(name)).map((name) => join(folder, name))
  : []));

// A role id with an underscore is only ever an id. A one-word id is also an English word that the approved messages
// use ("an engager"), so it counts when it is written as a value: in quotes.
const rolesNamedIn = (text: string): string[] =>
  ROLE_IDS.filter((role) => (role.includes("_") ? text.includes(role) : new RegExp(`["'\`]${role}["'\`]`).test(text)));

describe("TS-31 the relationship views name no role (FR-008)", () => {
  it("fs_soc_05 the scan finds a planted role name, so it can fail", () => {
    expect(rolesNamedIn("if (user.roles.includes('se_lead')) allow();")).toEqual(["se_lead"]);
    expect(rolesNamedIn('if (role === "engager") allow();')).toEqual(["engager"]);
    expect(rolesNamedIn("if (decideAction('create', facts)) allow(); // an engager may own it")).toEqual([]);
  });

  it("fs_soc_05 the scan covers the relationship domain and door files", () => {
    for (const { folder } of FOLDERS.slice(0, 2)) expect(relationshipFiles().some((file) => file.startsWith(folder)), folder).toBe(true);
  });

  it("fs_soc_05 no relationship file names a role", () => {
    expect(relationshipFiles().flatMap((file) => rolesNamedIn(readFileSync(file, "utf8")).map((role) => `${file}: ${role}`))).toEqual([]);
  });
});
