// F-016 T034 (TS-25 scan; FR-014, NFR-002, ADR-F016-05): no file under services/bff/src/interactions or
// services/bff/src/timeline names a role id. What a user may do with an interaction is F-006's decision (a right and its
// condition), never a test of "is this person an S&E Lead", so a change of who holds a right never needs a change here.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/** The role ids of F-006's vocabulary (contracts/access-bff.openapi.yaml Role). */
const ROLE_IDS = [
  "engager", "relationship_owner", "se_lead", "approver", "data_steward", "executive", "hub_administrator", "compliance_reviewer", "support_admin",
];
const FOLDERS = ["services/bff/src/interactions", "services/bff/src/timeline"];

function filesUnder(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    return entry.isDirectory() ? filesUnder(path) : [path];
  });
}

describe("TS-25 no role id in the interaction or timeline code", () => {
  const files = FOLDERS.flatMap(filesUnder).filter((path) => /\.(ts|tsx)$/.test(path));

  it("fr_014 the folders hold files to scan", () => {
    expect(files.length).toBeGreaterThan(5);
  });

  it.each(ROLE_IDS)("fr_014 no file names the role id %s", (role) => {
    const naming = files.filter((path) => new RegExp(`\\b${role}\\b`).test(readFileSync(path, "utf8")));
    expect(naming).toEqual([]);
  });
});
