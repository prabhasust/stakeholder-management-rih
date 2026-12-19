// F-015: the seed-row reading that hidden-interaction-targets.ts needs, in its own file so that file does not import
// register-doors (which imports the started system, which imports it: an import cycle).
import { readFileSync } from "node:fs";
import { userSeesRecord } from "../../data/synthetic/access-answer-key";
import type { SeededHubUserEntry } from "../../data/synthetic/seeded-users";
import { PATHS, recordsSeed, type Row, type SeedRecord } from "./register-pack";

let loadedUsers: SeededHubUserEntry[] | undefined;

/** A seeded hub user's facts (roles, scopes, clearance) from the generated pack. */
export function hubUser(hubUserId: string): SeededHubUserEntry {
  loadedUsers ??= (JSON.parse(readFileSync(PATHS.seededHubUsers, "utf8")) as { seededHubUsers: SeededHubUserEntry[] }).seededHubUsers;
  const user = loadedUsers.find((candidate) => candidate.hubUserId === hubUserId);
  if (!user) throw new Error(`No seeded hub user ${hubUserId}.`);
  return user;
}

const ID_COLUMN: Record<string, string> = {
  accounts: "accountid", contacts: "contactid", srih_links: "srih_linkid", srih_interactions: "srih_interactionid",
  srih_roles: "srih_roleid", srih_stakeholdergroups: "srih_stakeholdergroupid", srih_categories: "srih_categoryid",
  srih_relationshipassignments: "srih_relationshipassignmentid",
  // The records a page lists as linked (F-026 put them in the register key).
  srih_commitments: "srih_commitmentid", srih_issues: "srih_issueid", srih_risks: "srih_riskid",
  // F-031: a position has a steward too.
  srih_positions: "srih_positionid",
};

export interface SeedRow { id: string; entitySet: string; row: Row; record: SeedRecord }

// The seed does not change during a run, and F-016 made it several times larger, so each table is worked out once: tests
// call this inside loops, and a slow loop between requests lets the started backend close an idle connection.
const seedTables = new Map<string, SeedRow[]>();
// F-025 grew the seed again (assessments, interactions, links), and reading the file once for each of the eight tables took
// about 7 s on the first call of a test, longer than a test may take. The file is read once.
let seedRecords: ReturnType<typeof recordsSeed>["records"] | undefined;

/** The seed rows of one table (fault fixtures left out), each with its id. */
export function seedTable(entitySet: string): SeedRow[] {
  const known = seedTables.get(entitySet);
  if (known) return known;
  seedRecords ??= recordsSeed().records;
  const rows = seedRecords
    .filter((record) => !record.itemId.startsWith("FAULT-") && record.mockSeedForm["@srih.entitySet"] === entitySet)
    .map((record) => ({ id: String(record.mockSeedForm[ID_COLUMN[entitySet]]), entitySet, row: record.mockSeedForm, record }));
  seedTables.set(entitySet, rows);
  return rows;
}

/** One seed row by id, from any of the tables above. */
export function seedRow(id: string): SeedRow | undefined {
  for (const entitySet of Object.keys(ID_COLUMN)) {
    const found = seedTable(entitySet).find((row) => row.id === id);
    if (found) return found;
  }
  return undefined;
}

/** Whether a seeded user may open a seed row (F-006's rule: a viewing role, cleared to its scope and level). */
export function userMayOpen(hubUserId: string, row: SeedRow): boolean {
  return userSeesRecord(hubUser(hubUserId), row.entitySet, String(row.record.scope), row.record.sensitivity as "general" | "sensitive" | "restricted");
}
