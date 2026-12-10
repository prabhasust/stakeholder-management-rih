// F-014 T015: what the register's read tests share. It calls the register's read doors on a started system as a
// seeded user, checks replies against the register contract, and reads the register answer key and the records seed,
// so every expected value comes from the pack (FR-030, FR-031) and never from a hand-written fixture.
// Test-only: nothing here is loaded by the hub or a mock (tests/security/answer-key-not-loaded.test.ts).
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { userSeesRecord } from "../../data/synthetic/access-answer-key";
import type { SeededHubUserEntry } from "../../data/synthetic/seeded-users";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import { dereference, followRef, type Json } from "../helpers/openapi-refs";
import type { StartedSystem } from "../helpers/started-system";
import { DEFAULT_LOCAL_PROFILE } from "../../scripts/local-system/start-system";
import { PATHS, recordsSeed, type Row, type SeedRecord } from "./register-pack";

export type { DoorReply };

export const REGISTER_CONTRACT = "specs/014-stakeholder-register-and-organisation/contracts/register-bff.openapi.yaml";

/** The read doors built so far, by operation id: T016's six, `checkDuplicates` (T019) and `getOrganisationTree` (T026). */
export const BUILT_READ_DOORS = [
  "listStakeholders", "searchStakeholders", "getPersonRecord", "getOrganisationRecord", "listOrganisationPeople", "listReferenceValues",
  "checkDuplicates", "getOrganisationTree",
] as const;

/** The probe's ids for the read doors built so far (mocks/ring-fence-probe/door-registry.ts `RECORD_DOORS`). */
export const REGISTER_PROBE_DOORS = [
  "register-list", "register-search", "register-person", "register-organisation", "register-organisation-people", "register-reference-values",
  "register-duplicate-check", "register-organisation-tree", "register-person-card", "register-organisation-card",
  "register-counts",
] as const;

/**
 * The local profile with the backend's per-address rate limit raised, for the sweeps that call every register door
 * for every seeded user (TS-03, TS-05). Thousands of calls from one test address would otherwise be throttled (429),
 * which the probe counts as "not tested". The rate limit itself is F-010's and is tested there; F-013's e2e setup
 * raises it the same way (tests/e2e/global-setup.ts).
 */
export function sweepProfilePath(): string {
  const profile = JSON.parse(readFileSync(DEFAULT_LOCAL_PROFILE, "utf8"));
  // 10,000 is the highest value the profile schema allows.
  profile.backend.rateLimit = { requests: 10_000, unit: "minute" };
  const folder = mkdtempSync(join(tmpdir(), "srih-register-sweep-"));
  const path = join(folder, "profile.json");
  writeFileSync(path, JSON.stringify(profile, null, 2));
  return path;
}

export const REFERENCE_LISTS = ["stakeholder-group", "role", "category", "organisation-type", "organisation-status"] as const;
export type ReferenceList = typeof REFERENCE_LISTS[number];

// ----- the register answer key (FR-031) -----

export interface KeyRecord {
  id: string;
  found?: boolean;
  lastContact: string | null;
  commitments: string[];
  issues: string[];
  risks: string[];
  documents: string[];
  visibleOrganisation?: string | null;
  earlierName?: string | null;
  nameChangedOffsetDays?: number | null;
  rollUpComplete?: boolean;
}

export interface KeyRolesSeen { person: string; roles: Array<{ roleId: string; count: number; lastDate: string; retired: boolean }> }

export interface KeyEntry {
  caseId: string;
  frItem: number;
  seededUser: string;
  record?: KeyRecord;
  rolesSeen?: KeyRolesSeen;
  list?: Array<{ filter: Record<string, string | boolean>; expected: string[] }>;
  search?: Array<{ query: string; kind?: string; expected: string[] }>;
  archive?: { id: string; inDefaultList: boolean; inIncludeArchived: boolean; archiveOutcome: string };
  unverified?: { id: string; badge: boolean; confirmOutcome: string };
  owners?: { stakeholder: string; primary: string | null; secondary: string[]; ended: string[] };
  tree?: { focus: string; ancestors: string[]; descendants: Record<string, unknown>; truncated: boolean };
}

let loadedKey: KeyEntry[] | undefined;

/** Every entry of the register answer key. */
export function keyEntries(): KeyEntry[] {
  loadedKey ??= (JSON.parse(readFileSync(PATHS.registerKey, "utf8")) as { entries: KeyEntry[] }).entries;
  return loadedKey;
}

/** The hub user ids the key names, each once, in the key's order: "each seeded user" of the test strategy. */
export function keyUsers(): string[] {
  return [...new Set(keyEntries().map((entry) => entry.seededUser))];
}

// ----- dates: the key is written at the pack's day T; the records mock moves every seed date to the run day -----
// In its own file so the browser specs use the same rule (tests/support/run-day.ts).
export { onRunDay } from "./run-day";

// ----- the records seed, as each seeded user may see it (F-006's rule, as the key generator uses it) -----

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

export const isArchived = (row: SeedRow): boolean => row.row.statecode === 1;

/** The organisation a person's row points at (its unit or organisation). */
export const organisationOfPerson = (person: SeedRow): string => String(person.row._parentcustomerid_value);

/** An organisation row's parent id, or undefined at the top. */
export const parentOf = (organisation: SeedRow): string | undefined =>
  typeof organisation.row._parentaccountid_value === "string" ? organisation.row._parentaccountid_value : undefined;

/** The ids of every organisation below one, at any depth (the whole table, as the store holds it). */
export function descendantIds(organisationId: string): string[] {
  const children = seedTable("accounts").filter((row) => parentOf(row) === organisationId);
  return children.flatMap((child) => [child.id, ...descendantIds(child.id)]);
}

// ----- the doors -----

export interface StakeholderQuery {
  kind?: "person" | "organisation";
  organisation?: string;
  owner?: string;
  roleSeen?: string;
  status?: string;
  personType?: "external" | "internal";
  includeArchived?: boolean;
  pageSize?: number;
  cursor?: string;
}

function queryOf(parameters: Record<string, string | number | boolean | undefined>): string {
  const query = new URLSearchParams();
  for (const [name, value] of Object.entries(parameters)) if (value !== undefined) query.set(name, String(value));
  const text = query.toString();
  return text === "" ? "" : `?${text}`;
}

export const registerDoors = {
  listStakeholders: (system: StartedSystem, token: string, query: StakeholderQuery = {}, requestId?: string) =>
    callBackend(system, token, "GET", `/api/v1/register/stakeholders${queryOf({ ...query })}`, { requestId }),
  searchStakeholders: (system: StartedSystem, token: string, body: Record<string, unknown>, requestId?: string) =>
    callBackend(system, token, "POST", "/api/v1/register/stakeholders/search", { body, requestId }),
  getPersonRecord: (system: StartedSystem, token: string, id: string, requestId?: string) =>
    callBackend(system, token, "GET", `/api/v1/register/people/${id}`, { requestId }),
  getOrganisationRecord: (system: StartedSystem, token: string, id: string, requestId?: string) =>
    callBackend(system, token, "GET", `/api/v1/register/organisations/${id}`, { requestId }),
  listOrganisationPeople: (system: StartedSystem, token: string, id: string, query: { includeArchived?: boolean; pageSize?: number; cursor?: string } = {}, requestId?: string) =>
    callBackend(system, token, "GET", `/api/v1/register/organisations/${id}/people${queryOf({ ...query })}`, { requestId }),
  listReferenceValues: (system: StartedSystem, token: string, list: string, query: { includeRetired?: boolean; pageSize?: number; cursor?: string } = {}, requestId?: string) =>
    callBackend(system, token, "GET", `/api/v1/register/reference-values/${list}${queryOf({ ...query })}`, { requestId }),
};

export interface Card {
  id: string;
  kind: "person" | "organisation";
  displayName: string;
  positionTitle?: string | null;
  organisation: { id: string; name: string } | null;
  personStatus?: string;
  organisationStatus?: { id: string; name: string; retired: boolean } | null;
  personType?: string;
  hubUser?: string;
  lastContact: string | null;
  primaryOwner: { id: string; displayName: string } | null;
  sensitivity: string;
  archived: boolean;
  unverified: boolean;
}

/** Every card of a list, following nextCursor; fails the test when a page is not 200. */
export async function allCards(system: StartedSystem, token: string, query: StakeholderQuery = {}): Promise<Card[]> {
  const cards: Card[] = [];
  let cursor: string | undefined;
  let pages = 0;
  do {
    const reply = await registerDoors.listStakeholders(system, token, { ...query, pageSize: 100, cursor });
    if (reply.status !== 200) throw new Error(`listStakeholders page ${pages + 1} answered ${reply.status}: ${reply.text}`);
    cards.push(...(reply.body.cards as Card[]));
    cursor = reply.body.nextCursor as string | undefined;
    pages += 1;
  } while (cursor !== undefined && pages < 50);
  return cards;
}

/** Every person card of an organisation's people list, following nextCursor. */
export async function allOrganisationPeople(system: StartedSystem, token: string, id: string): Promise<Card[]> {
  const cards: Card[] = [];
  let cursor: string | undefined;
  let pages = 0;
  do {
    const reply = await registerDoors.listOrganisationPeople(system, token, id, { pageSize: 100, cursor });
    if (reply.status !== 200) throw new Error(`listOrganisationPeople page ${pages + 1} answered ${reply.status}: ${reply.text}`);
    cards.push(...(reply.body.cards as Card[]));
    cursor = reply.body.nextCursor as string | undefined;
    pages += 1;
  } while (cursor !== undefined && pages < 50);
  return cards;
}

export interface ReferenceValueReply { id: string; list: string; name: string; active: boolean; version: string }

/** Every value of one reference list, following nextCursor. */
export async function allReferenceValues(system: StartedSystem, token: string, list: string, includeRetired: boolean): Promise<ReferenceValueReply[]> {
  const values: ReferenceValueReply[] = [];
  let cursor: string | undefined;
  let pages = 0;
  do {
    const reply = await registerDoors.listReferenceValues(system, token, list, { includeRetired, pageSize: 100, cursor });
    if (reply.status !== 200) throw new Error(`listReferenceValues ${list} page ${pages + 1} answered ${reply.status}: ${reply.text}`);
    values.push(...(reply.body.values as ReferenceValueReply[]));
    cursor = reply.body.nextCursor as string | undefined;
    pages += 1;
  } while (cursor !== undefined && pages < 50);
  return values;
}

// ----- the contract -----

const validators = new Map<string, (value: unknown) => string[]>();

/** The errors of a body against one named schema of the register contract (cross-file references followed). */
export function registerContractErrors(schemaName: string, body: unknown): string[] {
  let validate = validators.get(schemaName);
  if (!validate) {
    const ajv = new Ajv2020({ strict: false, allErrors: true });
    addFormats(ajv);
    const compiled = ajv.compile(dereference(REGISTER_CONTRACT, followRef(REGISTER_CONTRACT, `#/components/schemas/${schemaName}`).node) as Json);
    validate = (value: unknown) => (compiled(value) ? [] : (compiled.errors ?? []).map((error) => `${error.instancePath} ${error.message}`));
    validators.set(schemaName, validate);
  }
  return validate(body);
}

/** A problem reply's body without its request id: two replies the user must not tell apart compare equal. */
export function problemWithoutRequestId(reply: DoorReply): unknown {
  const { requestId: _requestId, ...rest } = (reply.body ?? {}) as Record<string, unknown>;
  return rest;
}
