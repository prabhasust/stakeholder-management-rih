// The directory step of the pack generator (FR-024 to FR-033, FR-035, FR-036): builds the content type 24 items
// (users, groups, memberships) as pack items routed to SYS-001, the identity answer key, and the generation log.
// It runs inside the pack generator, so the identity seed is derived through the seed routing like every other seed.
// Nothing here is written by hand and no display text is written here: labels come from the baseline tables.
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { canonicalJson } from "../canonical-json";
import type { MockSeed, MockSeedItem } from "../seed-access";
import { createSeededRandom } from "../seeded-random";
import type { DirectoryAccountKind, PackItem } from "../types";
import type { InventedNames } from "./derive-invented-names";
import type { HubRoleId } from "../../../packages/navigation-catalogue";
import { failedDirectoryChecks, rolesOfGroupKeys, type AccessPlacementConfig, type AccountPlacement, type DirectoryConfig } from "./directory-checks";
import { DEFAULT_BASELINE, DirectoryStopped, readDirectoryLabels, type BaselineFiles, type DirectoryLabels } from "./directory-labels";

export { DirectoryStopped };

const IDENTITY_TARGET = "SYS-001";
const NAMES_SCHEMA = "specs/004-sign-in-with-entra/contracts/invented-names.schema.json";
export const DEFAULT_REVIEW_FOLDER = "governance/approvals/004-sign-in-with-entra";

/** Where the directory step reads its inputs. A test may point any of them elsewhere. */
export interface DirectoryOptions {
  configPath?: string;
  namesPath?: string;
  castPlanPath?: string;
  baseline?: BaselineFiles;
  /** The log as it stands. Absent means there is none yet, so this is the first generation. */
  logPath?: string;
  reviewFolder?: string;
  /** F-010: the file that points at the fixture profile the shell answer key is made from. */
  shellConfigPath?: string;
}

export interface DirectoryInputs {
  fixedSeed: string;
  packId: string;
  packVersion: string;
  calendarAnchorT: string;
  /** Full names the pack already uses; the directory does not reuse them. */
  excludedFullNames: ReadonlySet<string>;
  options: DirectoryOptions;
}

export interface AnswerKeyEntry {
  itemId: string;
  accountKind?: DirectoryAccountKind;
  expectedOutcome?: "signed_in" | "not_signed_in" | "not_allowed";
  seededBackends: ["SYS-001"];
  connectorTests: Array<{ testId: string; expectedResult: string }>;
}

export interface IdentityAnswerKey {
  packId: string;
  packVersion: string;
  seedName: "sys-001";
  entries: AnswerKeyEntry[];
}

export interface Directory {
  items: PackItem[];
  /** F-010: the planned accounts with their roles, the group object ids, the labels and the configuration used. */
  accounts: DirectoryAccount[];
  /** Group key (a persona key, the non-hub group key or an F-006 team group key) to the group's object id. */
  groupIds: Record<string, string>;
  labels: DirectoryLabels;
  config: DirectoryConfig;
  /** F-006: the team placement and persona-role table the access settings are made from (directory.json `access`). */
  access?: AccessPlacementConfig;
  tenants: NonNullable<MockSeed["tenants"]>;
  answerKey: IdentityAnswerKey;
  hashes: { configHash: string; nameListHash: string; baselineHashes: DirectoryLabels["baselineHashes"] };
}

export interface GenerationLogEntry {
  generationId: string;
  generatedOn: string;
  packVersion: string;
  configHash: string;
  nameListHash: string;
  recordCount: number;
  checksFailed: string[];
  regenerationOf: string | null;
  baselineHashes: DirectoryLabels["baselineHashes"];
  seedSha256: string;
  review: { recordPath: string; recordSha256: string | null; outcome: "pending" | "approved" | "rejected" };
}

/** F-009: one generation of the change records (`sys-001-changes.json`), reviewed like the identity seed. */
export interface ChangeRecordGenerationEntry {
  generationId: string;
  generatedOn: string;
  packVersion: string;
  configHash: string;
  recordCount: number;
  regenerationOf: string | null;
  seedSha256: string;
  review: { recordPath: string; recordSha256: string | null; outcome: "pending" | "approved" | "rejected" };
}

export interface GenerationLog {
  logVersion: "1.0.0";
  entries: GenerationLogEntry[];
  /** F-009: the generations of the change records, kept apart so the directory's own numbering is unchanged. */
  changeRecordGenerations?: ChangeRecordGenerationEntry[];
}

const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;
const sha256 = (value: string | Buffer): string => createHash("sha256").update(value).digest("hex");

/** A fixed-shape identifier made from the fixed seed, in the simulated family that no real identifier is in (R-14). */
const objectIdFor = (fixedSeed: string, key: string): string => `0e5a1000-0000-5000-8000-${sha256(`${fixedSeed}|${key}`).slice(0, 12)}`;

function readNameList(path: string): InventedNames {
  if (!existsSync(path)) throw new DirectoryStopped("The invented name list is missing. Run npm run generate:names first. Nothing was written.");
  const list = readJson<InventedNames>(path);
  const ajv = new Ajv2020({ strict: true, strictTypes: false, strictRequired: false });
  addFormats(ajv);
  if (!ajv.compile(readJson<object>(NAMES_SCHEMA))(list)) throw new DirectoryStopped("The invented name list does not match its schema. Nothing was written.");
  return list;
}

function shuffled<T>(values: readonly T[], fixedSeed: string, stream: string): T[] {
  const next = createSeededRandom(fixedSeed, stream);
  const copy = [...values];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const other = Math.floor(next() * (index + 1));
    [copy[index], copy[other]] = [copy[other], copy[index]];
  }
  return copy;
}

// --- The accounts, before names and identifiers are given ---

interface PlannedAccount {
  tenantKey: "evo-sim" | "gov-sim";
  accountKind: DirectoryAccountKind;
  personaKey: string | null;
  storylineRole: string | null;
  jobTitle: string;
  /** Group keys: a persona key, or the non-hub group key. */
  groupKeys: string[];
  joinedOffsetDays: number | null;
  leftOffsetDays: number | null;
}

function cellOf(cells: readonly string[], row: number, table: string): string {
  const cell = cells[row - 1];
  if (cell === undefined) throw new DirectoryStopped(`The ${table} table has no row ${row}, so the directory labels cannot be made. Nothing was written.`);
  return cell;
}

function planAccounts(config: DirectoryConfig, labels: DirectoryLabels, govTitles: readonly string[]): PlannedAccount[] {
  const accounts: PlannedAccount[] = [];
  const othersKey = config.nonHubGroup.groupKey;
  for (const persona of config.personas) {
    const title = cellOf(labels.personaCells, persona.simRow, "SIM 6.2");
    for (let index = 0; index < persona.accounts; index += 1) {
      const alsoHeld = config.personas.filter((other) => other.alsoHeldByAccountsOf === persona.personaKey && index < (other.alsoHeldByCount ?? 0)).map((other) => other.personaKey);
      accounts.push({ tenantKey: "evo-sim", accountKind: "hub_user_active", personaKey: persona.personaKey, storylineRole: null, jobTitle: title, groupKeys: [persona.personaKey, ...alsoHeld, othersKey], joinedOffsetDays: null, leftOffsetDays: null });
    }
  }
  for (const story of config.storylineAccounts) {
    accounts.push({
      tenantKey: "evo-sim", accountKind: story.accountKind, personaKey: null, storylineRole: story.roleKey,
      jobTitle: cellOf(labels.characterCells, story.characterRow, "SYN 5.3"),
      groupKeys: [...story.hubGroupPersonaKeys, othersKey],
      joinedOffsetDays: story.joinedOffsetDays, leftOffsetDays: story.leftOffsetDays,
    });
  }
  for (let index = 0; index < config.govSimMailboxAccounts; index += 1) {
    if (govTitles.length === 0) throw new DirectoryStopped("The cast plan has no government positions for the Gov-Sim accounts. Nothing was written.");
    accounts.push({ tenantKey: "gov-sim", accountKind: "gov_sim_mailbox", personaKey: null, storylineRole: null, jobTitle: govTitles[index % govTitles.length], groupKeys: [], joinedOffsetDays: null, leftOffsetDays: null });
  }
  return accounts;
}

/** One distinct given and family name for each account, none the pack already uses, and no address used twice. */
function assignNames(count: number, names: InventedNames, fixedSeed: string, taken: ReadonlySet<string>, domains: readonly string[]): Array<{ given: string; family: string }> {
  const givens = shuffled(names.givenNames, fixedSeed, "directory-given");
  const families = shuffled(names.familyNames, fixedSeed, "directory-family");
  const chosen: Array<{ given: string; family: string }> = [];
  const usedAddresses = new Set<string>();
  for (let index = 0; index < count; index += 1) {
    const given = givens[index];
    const at = families.findIndex((family) => !taken.has(`${given} ${family}`) && domains.every((domain) => !usedAddresses.has(`${given}.${family}@${domain}`.toLowerCase())));
    if (given === undefined || at < 0) throw new DirectoryStopped("The invented name list is too short for the number of accounts. Nothing was written.");
    const [family] = families.splice(at, 1);
    chosen.push({ given, family });
    for (const domain of domains) usedAddresses.add(`${given}.${family}@${domain}`.toLowerCase());
  }
  return chosen;
}

// --- Items ---

const numbered = (prefix: "USER" | "GROUP" | "MEMBER", number: number): string => `DIR-${prefix}-${String(number).padStart(3, "0")}`;

function directoryItem(itemId: string, config: DirectoryConfig, tenantKey: "evo-sim" | "gov-sim", viewers: string[], dataClass: "general" | "general-personal", form: Record<string, unknown>, detail: Omit<NonNullable<PackItem["directory"]>, "tenantKey" | "responsiblePersonId">): PackItem {
  return {
    itemId, kind: "directory", scope: `directory:${tenantKey}`, sensitivity: "general", dataClass,
    realInterfaceForm: { ...form }, mockSeedForm: { ...form },
    simulatedMarking: true, rebasingRuleId: "rebasing-t", dateOffsetDays: 0,
    // The viewers are the pack's own rule for an ordinary item, the two personas. `viewers` adds to them if a caller asks.
    seedTargets: [IDENTITY_TARGET], permittedViewers: [...config.permittedViewers, ...viewers],
    directory: { ...detail, tenantKey, responsiblePersonId: config.responsiblePersonId },
  };
}

// --- F-006 team groups and placements (T029; test configuration, A-04) ---

/**
 * The eight team groups: two scope teams and six owning teams, one per (scope, level) (FR-009). Their names are made
 * from the configuration's identifiers, not written text, and start with the simulated-data marker (DIR-CHK-07).
 * They are not hub groups: membership of a team gives a scope and a clearance, never entry to the hub, which only a
 * persona group gives (F-004 FR-004; the profile's 11 hub groups stay as F-004 and F-010 test them, pr feedback 1).
 * The backend reads team membership from the token's `groups` claim, which holds every group of the user.
 */
function teamGroups(access: AccessPlacementConfig | undefined): Array<{ key: string; displayName: string; hubGroup: false }> {
  if (!access) return [];
  return [
    ...access.scopeTeams.map((team) => ({ key: team.groupKey, displayName: `SIM team ${team.scope}`, hubGroup: false as const })),
    ...access.owningTeams.map((team) => ({ key: team.groupKey, displayName: `SIM owning team ${team.scope} ${team.level}`, hubGroup: false as const })),
  ];
}

/** The placement of each planned account, by its position in `accounts`; an account with none holds no team group. */
function placementsOf(accounts: readonly PlannedAccount[], access: AccessPlacementConfig | undefined): Array<AccountPlacement | undefined> {
  const seenOfPersona = new Map<string, number>();
  return accounts.map((account) => {
    if (!access || account.accountKind !== "hub_user_active") return undefined;
    const placement = access.placements.find((entry) => (account.personaKey !== null && entry.personaKey === account.personaKey)
      || (account.storylineRole !== null && entry.storylineRole === account.storylineRole));
    if (!placement) return undefined;
    const key = account.personaKey ?? account.storylineRole ?? "";
    const index = seenOfPersona.get(key) ?? 0;
    seenOfPersona.set(key, index + 1);
    return placement.accounts[index];
  });
}

/** The group keys a placement adds to its account: extra role groups, then each scope team and its owning team. */
function teamGroupKeysOf(placement: AccountPlacement | undefined, access: AccessPlacementConfig | undefined): string[] {
  if (!placement || !access) return [];
  const keys = [...(placement.alsoInGroups ?? [])];
  for (const team of access.scopeTeams) {
    const level = placement.clearance[team.scope];
    if (level === undefined) continue;
    const owning = access.owningTeams.find((candidate) => candidate.scope === team.scope && candidate.level === level);
    if (!owning) throw new DirectoryStopped(`The directory configuration has no owning team for ${team.scope} ${level}. Nothing was written.`);
    keys.push(team.groupKey, owning.groupKey);
  }
  return keys;
}

/** One planned account as the shell answer key needs it (F-010): who it is, which groups it holds, which roles those give. */
export interface DirectoryAccount {
  itemId: string;
  tenantKey: "evo-sim" | "gov-sim";
  accountKind: DirectoryAccountKind;
  displayName: string;
  personaKey: string | null;
  storylineRole: string | null;
  groupKeys: string[];
  /** In `HubRoleId` order. Empty for an account that holds no hub group, and for the board reader. */
  roles: HubRoleId[];
}

interface BuiltItems {
  items: PackItem[];
  accounts: DirectoryAccount[];
  /** Persona or group key to the group's object id, so a profile's `hubGroupRoles` can be checked against the seed. */
  groupIds: Record<string, string>;
}

/** The words the cast plan gives the directory: Gov-Sim job titles, and (F-014) the client's own units. */
interface CastPlanWords {
  govTitles: readonly string[];
  clientUnits: readonly string[];
}

/**
 * F-014 CR-F014-02: the unit of each Evo-Sim account, the client units taken in turn. A Gov-Sim mailbox has none.
 * No account gets a work phone: no fictional-use range is recorded in the world facts file (F-003 D-001).
 */
function unitsOf(accounts: readonly PlannedAccount[], clientUnits: readonly string[]): Array<string | undefined> {
  if (clientUnits.length === 0) throw new DirectoryStopped("The cast plan has no client units for the Evo-Sim accounts. Nothing was written.");
  let evoSimIndex = 0;
  return accounts.map((account) => (account.tenantKey === "evo-sim" ? clientUnits[evoSimIndex++ % clientUnits.length] : undefined));
}

function buildItems(inputs: DirectoryInputs, config: DirectoryConfig, labels: DirectoryLabels, names: InventedNames, words: CastPlanWords): BuiltItems {
  const accounts = planAccounts(config, labels, words.govTitles);
  const units = unitsOf(accounts, words.clientUnits);
  const domainOf = new Map(config.tenants.map((tenant) => [tenant.tenantKey, tenant.mailDomain]));
  const pairs = assignNames(accounts.length, names, inputs.fixedSeed, inputs.excludedFullNames, [...domainOf.values()]);

  // Groups: one hub group for each persona line of SIM 6.2, then the one non-hub group from SYN 5.3 "Others",
  // then F-006's eight team groups. Appended last, so the identifiers of the groups before them do not move.
  const groups = [
    ...config.personas.map((persona) => ({ key: persona.personaKey, displayName: `SIM ${cellOf(labels.personaCells, persona.simRow, "SIM 6.2")}`, hubGroup: true })),
    { key: config.nonHubGroup.groupKey, displayName: `SIM ${cellOf(labels.characterCells, config.nonHubGroup.characterRow, "SYN 5.3")}`, hubGroup: false },
    ...teamGroups(config.access),
  ].map((group, index) => ({ ...group, itemId: numbered("GROUP", index + 1), id: objectIdFor(inputs.fixedSeed, `group|${group.key}`) }));

  const users = accounts.map((account, index) => {
    const itemId = numbered("USER", index + 1);
    const { given, family } = pairs[index];
    const address = `${given}.${family}@${domainOf.get(account.tenantKey)}`.toLowerCase();
    const unit = units[index];
    return { account, itemId, id: objectIdFor(inputs.fixedSeed, itemId), form: { id: objectIdFor(inputs.fixedSeed, itemId), displayName: `${given} ${family}`, givenName: given, surname: family, userPrincipalName: address, mail: address, jobTitle: account.jobTitle, accountEnabled: account.accountKind !== "disabled_leaver", ...(unit === undefined ? {} : { department: unit }) } };
  });

  const items: PackItem[] = [];
  for (const user of users) {
    items.push(directoryItem(user.itemId, config, user.account.tenantKey, [], "general-personal", user.form, {
      itemKind: "user", accountKind: user.account.accountKind, personaKey: user.account.personaKey, storylineRole: user.account.storylineRole,
      joinedOffsetDays: user.account.joinedOffsetDays, leftOffsetDays: user.account.leftOffsetDays,
    }));
  }
  for (const group of groups) {
    items.push(directoryItem(group.itemId, config, "evo-sim", [], "general", { id: group.id, displayName: group.displayName }, { itemKind: "group", hubGroup: group.hubGroup }));
  }
  let memberNumber = 0;
  for (const user of users) {
    for (const key of user.account.groupKeys) {
      const group = groups.find((candidate) => candidate.key === key);
      if (!group) throw new DirectoryStopped("The directory configuration names a group that has no baseline label. Nothing was written.");
      memberNumber += 1;
      items.push(directoryItem(numbered("MEMBER", memberNumber), config, user.account.tenantKey, [], "general", { groupObjectId: group.id, memberObjectId: user.id }, { itemKind: "membership" }));
    }
  }
  // F-006: the placement memberships come after every other one, so the earlier membership identifiers do not move.
  const placements = placementsOf(accounts, config.access);
  const placedKeys = users.map((_, index) => teamGroupKeysOf(placements[index], config.access));
  users.forEach((user, index) => {
    for (const key of placedKeys[index]) {
      const group = groups.find((candidate) => candidate.key === key);
      if (!group) throw new DirectoryStopped(`The directory configuration places an account in an unknown group ${key}. Nothing was written.`);
      memberNumber += 1;
      items.push(directoryItem(numbered("MEMBER", memberNumber), config, user.account.tenantKey, [], "general", { groupObjectId: group.id, memberObjectId: user.id }, { itemKind: "membership" }));
    }
  });
  // F-010's account list carries every group the account really holds, the F-006 placement groups included, so the
  // shell answer key matches the memberships written above.
  const planned: DirectoryAccount[] = users.map((user, index) => {
    const groupKeys = [...user.account.groupKeys, ...placedKeys[index]];
    return {
      itemId: user.itemId, tenantKey: user.account.tenantKey, accountKind: user.account.accountKind,
      displayName: user.form.displayName, personaKey: user.account.personaKey, storylineRole: user.account.storylineRole,
      groupKeys, roles: rolesOfGroupKeys(groupKeys, config),
    };
  });
  return { items, accounts: planned, groupIds: Object.fromEntries(groups.map((group) => [group.key, group.id])) };
}

// --- The answer key ---

type Outcome = NonNullable<AnswerKeyEntry["expectedOutcome"]>;

const OUTCOME = { hub_user_active: "signed_in", no_hub_group: "not_allowed", disabled_leaver: "not_signed_in", gov_sim_mailbox: "not_signed_in" } as const;

/** The backend refuses an active hub account whose groups grant no role, as it refuses one with no hub group (F-010 step 9). */
function outcomeOf(kind: DirectoryAccountKind, roles: readonly HubRoleId[]): Outcome {
  return kind === "hub_user_active" && roles.length === 0 ? "not_allowed" : OUTCOME[kind];
}

function accountTests(kind: DirectoryAccountKind, roles: readonly HubRoleId[]): AnswerKeyEntry["connectorTests"] {
  const kindTest = { testId: "FR-035-account-kind", expectedResult: `Outcome ${outcomeOf(kind, roles)}, the same in every mode` };
  const listed = { testId: "CON-01-contract-list-users", expectedResult: "Listed once, with the values in the seed" };
  if (kind === "hub_user_active" && roles.length === 0) return [{ testId: "F010-no-hub-role", expectedResult: "A valid token is refused as not allowed (no_hub_role); no hub data" }, kindTest, listed];
  if (kind === "hub_user_active") return [{ testId: "IT-102-sign-in", expectedResult: "Signs in; the backend answers 200 with exactly the groups seeded" }, kindTest, listed, { testId: "IT-115-parity", expectedResult: "Same outcome in simulated and sandbox mode" }];
  if (kind === "no_hub_group") return [{ testId: "FR-034-not-allowed", expectedResult: "A valid token is refused as not allowed; no hub data" }, kindTest, listed];
  if (kind === "disabled_leaver") return [{ testId: "FR-005-not-signed-in", expectedResult: "Sign-in is refused and no token is issued" }, kindTest, listed];
  return [{ testId: "FR-005-not-signed-in", expectedResult: "A Gov-Sim token is refused by the backend as not signed in; no hub data" }, kindTest, listed];
}

function buildAnswerKey(inputs: DirectoryInputs, items: readonly PackItem[], accounts: readonly DirectoryAccount[]): IdentityAnswerKey {
  const rolesOf = new Map(accounts.map((account) => [account.itemId, account.roles]));
  const entries: AnswerKeyEntry[] = items.map((item) => {
    const base = { itemId: item.itemId, seededBackends: [IDENTITY_TARGET] as ["SYS-001"] };
    if (item.directory?.itemKind === "user") {
      const kind = item.directory.accountKind as DirectoryAccountKind;
      const roles = rolesOf.get(item.itemId) ?? [];
      return { ...base, accountKind: kind, expectedOutcome: outcomeOf(kind, roles), connectorTests: accountTests(kind, roles) };
    }
    if (item.directory?.itemKind === "group") return { ...base, connectorTests: [{ testId: "CON-01-contract-list-groups", expectedResult: "Listed once, with the values in the seed" }] };
    return { ...base, connectorTests: [{ testId: "CON-01-contract-list-members", expectedResult: "Listed once under its group" }] };
  });
  // The service-level tests use the first hub user and the two fault fixtures the seed holds (FR-031, FR-029).
  const first = entries.find((entry) => entry.expectedOutcome === "signed_in") as AnswerKeyEntry;
  first.connectorTests.push(
    { testId: "FR-037-guest-account", expectedResult: "A token for this account with the guest claim is refused as not allowed" },
    { testId: "IT-124-identity-down", expectedResult: "With the identity service down, no request is accepted and the reply is 503" },
    { testId: "CON-01-fault-down", expectedResult: "unavailable after the retries; the circuit opens" },
    { testId: "CON-01-fault-slow", expectedResult: "timeout at the call time limit, then retried" },
    { testId: "CON-01-fault-throttled", expectedResult: "throttled after waiting the Retry-After time" },
    { testId: "CON-01-data-class-filter", expectedResult: "Only the approved data classes leave the connector" },
    { testId: "CON-01-request-identifier", expectedResult: "The request identifier sent is the one the mock logs" },
  );
  entries.push(
    { itemId: "FAULT-SYS-001-DUPLICATE", seededBackends: [IDENTITY_TARGET], connectorTests: [{ testId: "CON-01-fault-duplicate", expectedResult: "One item for each id; the duplicate is dropped" }] },
    { itemId: "FAULT-SYS-001-MALFORMED", seededBackends: [IDENTITY_TARGET], connectorTests: [{ testId: "CON-01-fault-bad_data", expectedResult: "bad_data and no partial list" }] },
  );
  return { packId: inputs.packId, packVersion: inputs.packVersion, seedName: "sys-001", entries };
}

// --- The directory ---

/** Builds the directory in memory. Stops, with nothing written, if an input is missing or a check fails. */
export function buildDirectory(inputs: DirectoryInputs): Directory {
  const { options } = inputs;
  const configPath = options.configPath ?? "data/synthetic/config/directory.json";
  const namesPath = options.namesPath ?? "data/synthetic/config/invented-names.json";
  const config = readJson<DirectoryConfig>(configPath);
  const names = readNameList(namesPath);
  const labels = readDirectoryLabels(options.baseline ?? DEFAULT_BASELINE);
  const castPlan = readJson<Array<{ personKind: string; position: string; unit: string }>>(options.castPlanPath ?? "data/synthetic/persons/cast-plan.json");
  // Gov-Sim job titles are the positions the F-048 cast plan already holds; nothing is written here.
  const govTitles = castPlan.filter((person) => person.personKind === "government").map((person) => person.position);
  // F-014 CR-F014-02: Evo-Sim units are the client units the cast plan already holds, each once, in name order.
  const clientUnits = [...new Set(castPlan.filter((person) => person.personKind === "evoenergy").map((person) => person.unit))].sort();

  const { items, accounts, groupIds } = buildItems(inputs, config, labels, names, { govTitles, clientUnits });
  const failed = failedDirectoryChecks(items, config, accounts, groupIds);
  if (failed.length > 0) throw new DirectoryStopped(`directory-check-failed ${failed.join(",")}`);

  return {
    items,
    accounts,
    groupIds,
    labels,
    config,
    access: config.access,
    tenants: config.tenants,
    answerKey: buildAnswerKey(inputs, items, accounts),
    hashes: { configHash: sha256(canonicalJson(config)), nameListHash: sha256(canonicalJson(names)), baselineHashes: labels.baselineHashes },
  };
}

// --- The identity seed and the log ---

const IDENTITY_FIELDS = ["tenantKey", "accountKind", "personaKey", "storylineRole", "joinedOffsetDays", "leftOffsetDays"] as const;

/** The seed the routing derived, with the identity fields the identity seed schema asks for. */
export function completeIdentitySeed(derived: MockSeed, directory: Directory, generationId: string): MockSeed {
  const records = derived.records.map((record): MockSeedItem => {
    if (record.itemKind) return record;
    const isFaultFixture = typeof record.mockSeedForm.faultFixtureId === "string";
    // A fault fixture may be a copy of a directory item; it is a fixture and carries none of the account's fields.
    const plain: Record<string, unknown> = { ...record };
    for (const field of IDENTITY_FIELDS) delete plain[field];
    return { ...(plain as unknown as MockSeedItem), itemKind: isFaultFixture ? "fault_fixture" : "access_plant" };
  });
  return {
    ...derived,
    generationId,
    tenants: directory.tenants,
    // Name screening against a real list is F-048's; it is not done for these names (decision 5).
    nameScreening: { status: "not_screened", listKind: null, checkedOn: null },
    records,
  };
}

export const seedFileText = (seed: MockSeed): string => `${canonicalJson(seed)}\n`;

/** Reads the review record for its hash and outcome only. Its text, which holds a name, is never kept. */
function readReview(reviewFolder: string, generationId: string): GenerationLogEntry["review"] {
  return readReviewAt(join(reviewFolder, `directory-review-${generationId}.yaml`));
}

/** The same, for a record at a given path (F-009's change-record reviews live in the F-009 approvals folder). */
export function readReviewAt(recordPath: string): GenerationLogEntry["review"] {
  if (!existsSync(recordPath)) return { recordPath, recordSha256: null, outcome: "pending" };
  const bytes = readFileSync(recordPath);
  const outcome = /^outcome:\s*(approved|rejected)\s*$/m.exec(bytes.toString("utf8"))?.[1];
  return { recordPath, recordSha256: sha256(bytes), outcome: outcome === "approved" || outcome === "rejected" ? outcome : "pending" };
}

export interface Generation {
  seed: MockSeed;
  log: GenerationLog;
}

/**
 * Decides which generation this is. The same inputs as the latest entry make the same seed, so no entry is added
 * and the output is stable; any change makes a new entry that names the one before (FR-033).
 */
export function recordGeneration(inputs: DirectoryInputs, directory: Directory, derived: MockSeed): Generation {
  const { options } = inputs;
  const reviewFolder = options.reviewFolder ?? DEFAULT_REVIEW_FOLDER;
  const log: GenerationLog = options.logPath && existsSync(options.logPath) ? readJson<GenerationLog>(options.logPath) : { logVersion: "1.0.0", entries: [] };
  const latest = log.entries.at(-1);

  if (latest) {
    const again = completeIdentitySeed(derived, directory, latest.generationId);
    if (sha256(seedFileText(again)) === latest.seedSha256) {
      const entries = [...log.entries.slice(0, -1), { ...latest, review: readReview(reviewFolder, latest.generationId) }];
      return { seed: again, log: { ...log, entries } };
    }
  }
  const generationId = `GEN-${String(log.entries.length + 1).padStart(3, "0")}`;
  const seed = completeIdentitySeed(derived, directory, generationId);
  const entry: GenerationLogEntry = {
    generationId,
    // The pack's fixed date, so the entry does not depend on the day the generator is run.
    generatedOn: inputs.calendarAnchorT,
    packVersion: inputs.packVersion,
    configHash: directory.hashes.configHash,
    nameListHash: directory.hashes.nameListHash,
    recordCount: directory.items.length,
    checksFailed: [],
    regenerationOf: latest?.generationId ?? null,
    baselineHashes: directory.hashes.baselineHashes,
    seedSha256: sha256(seedFileText(seed)),
    review: readReview(reviewFolder, generationId),
  };
  return { seed, log: { ...log, entries: [...log.entries, entry] } };
}
