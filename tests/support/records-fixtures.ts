// Shared readers for the F-005 records tests: the generated pack and the records seed (SYS-006).
import { readFileSync } from "node:fs";
import { seededUsers } from "../../data/synthetic/seeded-users";

export interface SeedRecord {
  itemId: string;
  scope: string;
  sensitivity: "general" | "sensitive" | "restricted";
  responsiblePersonId: string;
  permittedViewers: string[];
  dateOffset: number;
  realInterfaceForm: Record<string, unknown>;
  mockSeedForm: Record<string, unknown>;
  rebasingRuleId: string;
  simulatedMarking: boolean;
  dataClass?: string;
}

export interface RecordsSeed {
  seedName: string;
  marker: string;
  packId: string;
  packVersion: string;
  targetSysId: string;
  targetConId: string;
  records: SeedRecord[];
}

export interface PackHubRecord {
  table: string;
  entitySet: string;
}

export interface PackItemWithHubRecord {
  itemId: string;
  kind: string;
  hubRecord?: PackHubRecord;
  [key: string]: unknown;
}

export interface GeneratedPack {
  packId: string;
  packVersion: string;
  items: PackItemWithHubRecord[];
}

/** The nine hub-record kinds FR-036 names, by Web API entity set. */
export const HUB_KIND_ENTITY_SETS = [
  "accounts", "contacts", "srih_interactions", "srih_links", "srih_commitments",
  "srih_issues", "srih_positions", "srih_risks", "srih_assessments",
] as const;

export const SCOPES = ["network", "retail-facing"] as const;
export const SENSITIVITIES = ["general", "sensitive", "restricted"] as const;

/** The pack version the generator is configured to build; tests read it here, never as a fixed string. */
export function configuredPackVersion(): string {
  return (JSON.parse(readFileSync("data/synthetic/config/pack.json", "utf8")) as { packVersion: string }).packVersion;
}

export function loadPack(): GeneratedPack {
  return JSON.parse(readFileSync("data/synthetic/generated/pack.json", "utf8")) as GeneratedPack;
}

export function loadRecordsSeed(): RecordsSeed {
  return JSON.parse(readFileSync("data/synthetic/seeds/sys-006.json", "utf8")) as RecordsSeed;
}

/** The two fault fixtures of every seed come from F-048's generator and are named for the system (FR-041). */
export function isFaultFixture(record: { itemId: string }): boolean {
  return record.itemId.startsWith("FAULT-SYS-006-");
}

/** The access plants the pack lists for the records connector (CON-08); F-005 adds none of its own. */
export function recordsAccessPlants(): Array<{ plantId: string; itemId: string; targetConId: string }> {
  const plants = JSON.parse(readFileSync("data/synthetic/generated/plants.json", "utf8")) as {
    accessPlants: Array<{ plantId: string; itemId: string; targetConId: string }>;
  };
  return plants.accessPlants.filter((plant) => plant.targetConId === "CON-08");
}

/** The Web API entity set a pack item is held in for the records seed (SYS-006), or undefined if SYS-006 does not hold it. */
export function entitySetOfPackItem(item: PackItemWithHubRecord): string | undefined {
  if (!(item.seedTargets as string[]).includes("SYS-006")) return undefined;
  if (item.hubRecord) return item.hubRecord.entitySet;
  return { interaction: "srih_interactions", commitment: "srih_commitments", issue: "srih_issues" }[item.kind];
}

const CLEARANCE_RANK = { general: 0, sensitive: 1, restricted: 2 } as const;

// Data-model sections 2 and 3, for the tables the records seed holds (T046).
const BUSINESS_ENTITY_SETS: ReadonlySet<string> = new Set([
  "accounts", "contacts", "srih_interactions", "srih_links", "srih_issues", "srih_positions", "srih_positionversions",
  "srih_commitments", "srih_risks", "srih_documents", "srih_assessments",
]);
const CONFIGURATION_ENTITY_SETS: ReadonlySet<string> = new Set(["srih_roles", "srih_settings", "srih_stakeholdergroups"]);
const ROLES_THAT_VIEW_BUSINESS: ReadonlySet<string> = new Set(["engager", "relationship_owner", "se_lead", "approver", "data_steward", "executive"]);

/**
 * The one records-seed row that no seeded user may see, on purpose: F-018's CAP-C32 capture item. Only its owner
 * could see it (RS-21), and the owner has lost the scope it is in. A test that expects every row to have a viewer
 * leaves out this row by name and no other.
 */
export const ROW_ITS_OWNER_LOST_ACCESS_TO = "PACK-CAI-8014";

/**
 * The seeded users who may see a row, worked out here from the rule in data-model.md (RS-09) and not by the mock's
 * own code, so a test can catch the mock getting it wrong. A row without its `mockSeedForm` is judged by scope and
 * clearance only.
 */
export function expectedViewers(row: { scope: string; sensitivity: keyof typeof CLEARANCE_RANK; mockSeedForm?: Record<string, unknown> }): string[] {
  // F-006 (T031 (d)): the users are the seeded hub users, by hub user id; a clearance is held per scope.
  const clearedTo = (level: keyof typeof CLEARANCE_RANK | undefined) => level !== undefined && CLEARANCE_RANK[level] >= CLEARANCE_RANK[row.sensitivity];
  // F-006 (T046): a business row needs a role that views business records (data-model section 3; decision D5), and a
  // configuration row needs any role. Written here again, so the mock's copy is checked against a third reading.
  const entitySet = String(row.mockSeedForm?.["@srih.entitySet"] ?? "");
  const roleAllows = (roles: readonly string[]) => {
    if (BUSINESS_ENTITY_SETS.has(entitySet)) return roles.some((role) => ROLES_THAT_VIEW_BUSINESS.has(role));
    if (CONFIGURATION_ENTITY_SETS.has(entitySet)) return roles.length > 0;
    return true;
  };
  // F-018 (RS-21): a capture record names its user and is seen by that user alone.
  const owner = row.mockSeedForm?._srih_user_value;
  return seededUsers()
    .filter((user) => owner === undefined || user.hubUserId === owner)
    .filter((user) => roleAllows(user.roles))
    .filter((user) => {
      if (row.scope === "hub-wide") return clearedTo(user.hubWideClearance);
      if (row.scope === "network-and-retail-facing") return clearedTo(user.clearance.network) && clearedTo(user.clearance["retail-facing"]);
      return (row.scope === "network" || row.scope === "retail-facing") && clearedTo(user.clearance[row.scope]);
    })
    .map((user) => user.hubUserId);
}

/** The Web API entity set a seed row belongs to. */
export function entitySetOf(record: SeedRecord): string {
  return record.mockSeedForm["@srih.entitySet"] as string;
}

export function countBy<T>(items: readonly T[], key: (item: T) => string): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const item of items) counts[key(item)] = (counts[key(item)] ?? 0) + 1;
  return counts;
}
