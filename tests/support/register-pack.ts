// F-014 T013 (TS-37, TS-38): reads the generated pack, the seeds, the register plan and the register answer key, and
// answers the questions the pack tests ask of them (which rows are the register's, who may see a row, the hierarchy).
// Test-only: nothing here is loaded by the hub or a mock.
import { existsSync, readFileSync, statSync } from "node:fs";

export type Row = Record<string, unknown>;
export type Sensitivity = "general" | "sensitive" | "restricted";

export interface SeedRecord {
  itemId: string;
  mockSeedForm: Row;
  realInterfaceForm: Row;
  scope?: string;
  sensitivity?: string;
  responsiblePersonId?: string;
  permittedViewers?: string[];
  dateOffset?: number;
}

export interface SeededHubUser {
  hubUserId: string;
  roles: string[];
  scopes: string[];
  clearance: Partial<Record<string, Sensitivity>>;
  /** F-016 T010 reads it too: whether the user may read the opinion columns (notes, stakeholder views). */
  holdsColumnProfile?: boolean;
}

export interface OrganisationReference {
  organisationId: string;
  officialName: string;
  parent: string | null;
  inventedUnits?: string[];
  isStakeholderOrganisation: boolean;
}

export interface CastPlanEntry { personId: string; personKind: "government" | "evoenergy"; organisationId: string; unit: string; position: string }

const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;
export const readJsonIfThere = <T>(path: string): T | undefined => (existsSync(path) ? readJson<T>(path) : undefined);

export const PATHS = {
  pack: "data/synthetic/generated/pack.json",
  packConfig: "data/synthetic/config/pack.json",
  recordsSeed: "data/synthetic/seeds/sys-006.json",
  identitySeed: "data/synthetic/seeds/sys-001.json",
  registerPlan: "data/synthetic/config/register-plan.json",
  registerKey: "data/synthetic/answer-key/register-answer-key.json",
  registerKeySchema: "specs/014-stakeholder-register-and-organisation/contracts/register-answer-key.schema.json",
  generationLog: "data/synthetic/generated/register-generation-log.json",
  organisations: "data/synthetic/organisations/organisations.json",
  castPlan: "data/synthetic/persons/cast-plan.json",
  seededHubUsers: "data/synthetic/generated/seeded-hub-users.json",
  writingAudit: "data/synthetic/answer-key/writing-audit.json",
} as const;

export const packVersion = (): string => readJson<{ packVersion: string }>(PATHS.packConfig).packVersion;
type RecordsSeed = { packVersion: string; records: SeedRecord[] };
let recordsSeedCache: { key: string; seed: RecordsSeed } | undefined;
/**
 * The records seed is large and tests ask for it thousands of times, so it is parsed once and kept until the file changes
 * (size and modified time are the key). Callers read it; none changes it.
 */
export const recordsSeed = (): RecordsSeed => {
  const file = statSync(PATHS.recordsSeed);
  const key = `${file.size}:${file.mtimeMs}`;
  if (recordsSeedCache?.key !== key) recordsSeedCache = { key, seed: readJson<RecordsSeed>(PATHS.recordsSeed) };
  return recordsSeedCache.seed;
};
export const identitySeed = () => readJson<{ packVersion: string; records: Array<SeedRecord & { itemKind: string; accountKind?: string; tenantKey?: string }> }>(PATHS.identitySeed);
export const organisationReference = () => readJson<OrganisationReference[]>(PATHS.organisations);
export const castPlan = () => readJson<CastPlanEntry[]>(PATHS.castPlan);
export const seededHubUsers = () => readJson<{ users: SeededHubUser[] } | SeededHubUser[]>(PATHS.seededHubUsers);

/** The seeded hub users, whichever of the two shapes the generated file has. */
export function hubUsers(): SeededHubUser[] {
  const file = seededHubUsers() as unknown;
  if (Array.isArray(file)) return file as SeededHubUser[];
  const shaped = file as { users?: SeededHubUser[]; seededHubUsers?: SeededHubUser[] };
  return shaped.users ?? shaped.seededHubUsers ?? [];
}

/** Rows of one entity set in the records seed (fault fixtures left out). */
/**
 * F-030's briefing rows (numbered from 30001, so `PACK-RSK-30001`) are a separate case set with their own tests
 * (tests/support/briefing-pack.ts). Every earlier feature's count of "the rows of the pack" is of the pack before them, so
 * `rowsOf` and `recordsOf` leave them out; a test that wants them reads `recordsSeed()` itself.
 */
const isBriefingRecord = (itemId: string) => /^PACK-[A-Z]+-3\d{4}$/.test(itemId) || /^BRF-CAL-\d{2}(-U\d{3})?$/.test(itemId);

export function rowsOf(entitySet: string, seed = recordsSeed()): Row[] {
  return recordsOf(entitySet, seed).map((record) => record.mockSeedForm);
}

export function recordsOf(entitySet: string, seed = recordsSeed()): SeedRecord[] {
  return seed.records.filter((record) => !record.itemId.startsWith("FAULT-") && !isBriefingRecord(record.itemId) && record.mockSeedForm["@srih.entitySet"] === entitySet);
}

// The option values of the contract's Scope and Sensitivity columns (record-store-webapi.openapi.yaml).
const SCOPE_OF_OPTION: Record<number, string> = { 100000000: "network", 100000001: "retail-facing", 100000002: "network-and-retail-facing", 100000003: "hub-wide" };
const SENSITIVITY_OF_OPTION: Record<number, Sensitivity> = { 100000000: "general", 100000001: "sensitive", 100000002: "restricted" };
export const scopeOf = (row: Row): string => SCOPE_OF_OPTION[Number(row.srih_scope)] ?? "unknown";
export const sensitivityOf = (row: Row): Sensitivity => SENSITIVITY_OF_OPTION[Number(row.srih_sensitivity)] ?? "restricted";

const LEVELS: readonly Sensitivity[] = ["general", "sensitive", "restricted"];
const atLeast = (held: Sensitivity | undefined, needed: Sensitivity) => held !== undefined && LEVELS.indexOf(held) >= LEVELS.indexOf(needed);
const hubWideClearanceOf = (user: SeededHubUser): Sensitivity =>
  (Object.values(user.clearance) as Sensitivity[]).reduce<Sensitivity>((highest, level) => (atLeast(level, highest) ? level : highest), "general");

/**
 * Whether a seeded user may open a row: a role that views business records, and cleared to the row's scope and level
 * (F-006 data-model section 6, written again here as the tests' own reading).
 */
export function maySee(user: SeededHubUser, row: Row): boolean {
  const viewsBusiness = user.roles.some((role) => ["engager", "relationship_owner", "se_lead", "approver", "data_steward", "executive"].includes(role));
  if (!viewsBusiness) return false;
  const scope = scopeOf(row);
  const level = sensitivityOf(row);
  // Hub-wide records are judged against the user's highest clearance in any scope, `general` when none (section 6).
  if (scope === "hub-wide") return atLeast(hubWideClearanceOf(user), level);
  if (scope === "network-and-retail-facing") return atLeast(user.clearance.network, level) && atLeast(user.clearance["retail-facing"], level);
  return user.scopes.includes(scope) && atLeast(user.clearance[scope], level);
}

/** The organisation rows by id, and each one's parent id. */
export function organisationTree(seed = recordsSeed()) {
  const byId = new Map(rowsOf("accounts", seed).map((row) => [String(row.accountid), row]));
  const parentOf = (id: string): string | undefined => {
    const parent = byId.get(id)?._parentaccountid_value;
    return typeof parent === "string" ? parent : undefined;
  };
  const ancestorsOf = (id: string): string[] => {
    const chain: string[] = [];
    for (let parent = parentOf(id); parent !== undefined && !chain.includes(parent); parent = parentOf(parent)) chain.push(parent);
    return chain;
  };
  return { byId, parentOf, ancestorsOf };
}
