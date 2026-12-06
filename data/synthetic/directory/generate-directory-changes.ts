// The change-record generator (T009; FR-019, FR-022 to FR-024, SYN-TIM-01, SYN-PRN-07, SYN-GEN-06; data-model.md §2).
// It plans every access change of the pack from the identity directory just built, then writes, in this order:
//   1. the answer key, from the plan alone (SYN-KEY-04: written before the changes are generated);
//   2. the change records (`sys-001-changes.json`), which the identity mock's engine intake plays at run time.
// Users are picked by account kind, persona, role or clearance (config/directory-changes.json), never by name, and
// every record starts from the account's seeded state or from the end of the record before it for the same user.
// Nothing here is random: the same directory and configuration always give the same bytes (FR-023).
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { canonicalJson } from "../canonical-json";
import type { AccessSettingValues } from "../access-settings-seed";
import { accessOfGroups } from "../derive-seeded-hub-users";
import type { PackItem, Sensitivity } from "../types";
import {
  buildAccessChangeAnswerKey, type AccessChangeAnswerKey, type AccountState, type ChangeKind, type ElevationKind,
  type PlannedChangeForKey, type PlannedElevationForKey,
} from "./access-change-answer-key";
import { HELD_AT_REVIEWED_VERSION } from "../held-seeds";
import { readReviewAt, type ChangeRecordGenerationEntry, type GenerationLog } from "./generate-directory";

export type { ChangeRecordGenerationEntry };

export const CHANGE_RECORDS_SEED_NAME = "sys-001-changes";
export const DIRECTORY_CHANGES_CONFIG = "data/synthetic/config/directory-changes.json";
const CONTRACTS = "specs/009-joiners-movers-and-leavers/contracts";

/** A refusal with a fixed code, never a name: the pack command prints the code only. */
export class DirectoryChangesStopped extends Error {}

// --- Configuration (config/directory-changes.json) ---

/** Which user a change is about. Every field given must match; `nth` counts the matches in the seed's account order. */
interface UserPick {
  accountKind?: string;
  personaKey?: string;
  storylineRole?: string;
  role?: string;
  clearance?: Partial<Record<string, Sensitivity>>;
  nth?: number;
}

interface ChangeSpec {
  changeId: string;
  changeKind: ChangeKind;
  offsetDays: number;
  pick?: UserPick;
  /** The same user as an earlier record; this record starts where that one ended. */
  sameUserAs?: string;
  addGroups?: string[];
  removeGroups?: string[];
  removeScope?: string;
  removeAllGroups?: boolean;
  targetScope?: "Network" | "Retail-facing";
}

interface ElevationSpec {
  itemId: string;
  elevationKind: ElevationKind;
  pick: UserPick;
  roles: string[];
}

export interface DirectoryChangesConfig {
  configVersion: string;
  generatorVersion: string;
  reviewRecordId: string;
  reviewFolder: string;
  changes: ChangeSpec[];
  supportRoles: Array<{ roleId: string; scopes: string[]; levels: Sensitivity[] }>;
  elevations: ElevationSpec[];
}

// --- The change records file (contracts/directory-change-records.schema.json) ---

type DirectoryChangeName = "enable_account" | "disable_account" | "add_membership" | "remove_membership";

export interface DirectoryChangeStep {
  directoryObjectId: string;
  change: DirectoryChangeName;
  groupId?: string;
}

export interface ChangeRecord {
  changeId: string;
  directoryObjectId: string;
  changeKind: ChangeKind;
  engineAction: "joiner" | "mover" | "leaver" | "none";
  offsetDays: number;
  playedAtRunTime: boolean;
  steps: DirectoryChangeStep[];
  before: AccountState;
  after: AccountState;
  targetScope?: "Network" | "Retail-facing";
  simulated: true;
}

export interface ChangeRecordsFile {
  packId: string;
  packVersion: string;
  seedName: typeof CHANGE_RECORDS_SEED_NAME;
  simulated: true;
  generation: { generatorVersion: string; configVersion: string; fixedSeed: string; reviewRecordId: string };
  changes: ChangeRecord[];
}

/** What one build of the change records gives: the answer key, the file, and the log with its generation added. */
export interface BuiltDirectoryChanges {
  answerKey: AccessChangeAnswerKey;
  changeRecords: ChangeRecordsFile;
  log: GenerationLog;
}

// --- The accounts of the directory, as the picks read them ---

interface Account {
  directoryObjectId: string;
  accountKind: string;
  personaKey: string | null;
  storylineRole: string | null;
  state: AccountState;
  roles: string[];
  clearance: Partial<Record<string, Sensitivity>>;
}

function accountsOf(items: readonly PackItem[], settings: AccessSettingValues): Account[] {
  const groupsOf = new Map<string, string[]>();
  for (const item of items.filter((candidate) => candidate.directory?.itemKind === "membership")) {
    const link = item.realInterfaceForm as { groupObjectId: string; memberObjectId: string };
    groupsOf.set(link.memberObjectId, [...(groupsOf.get(link.memberObjectId) ?? []), link.groupObjectId]);
  }
  return items.filter((item) => item.directory?.itemKind === "user").map((item) => {
    const directoryObjectId = String(item.realInterfaceForm.id);
    const groupIds = [...(groupsOf.get(directoryObjectId) ?? [])].sort();
    const access = accessOfGroups(groupIds, settings);
    return {
      directoryObjectId,
      accountKind: String(item.directory?.accountKind),
      personaKey: item.directory?.personaKey ?? null,
      storylineRole: item.directory?.storylineRole ?? null,
      state: { accountEnabled: item.realInterfaceForm.accountEnabled === true, groupIds },
      roles: access.roles,
      clearance: access.clearance,
    };
  });
}

function matches(account: Account, pick: UserPick): boolean {
  if (pick.accountKind !== undefined && account.accountKind !== pick.accountKind) return false;
  if (pick.personaKey !== undefined && account.personaKey !== pick.personaKey) return false;
  if (pick.storylineRole !== undefined && account.storylineRole !== pick.storylineRole) return false;
  if (pick.role !== undefined && !account.roles.includes(pick.role)) return false;
  return Object.entries(pick.clearance ?? {}).every(([scope, level]) => account.clearance[scope] === level);
}

function pickAccount(accounts: readonly Account[], pick: UserPick, itemId: string): Account {
  const found = accounts.filter((account) => matches(account, pick))[pick.nth ?? 0];
  if (!found) throw new DirectoryChangesStopped(`directory-changes-no-user ${itemId}`);
  return found;
}

// --- Planning one change: its steps and its end state ---

type GroupIds = Record<string, string>;

function groupIdOf(groupIds: GroupIds, key: string, itemId: string): string {
  const id = groupIds[key];
  if (!id) throw new DirectoryChangesStopped(`directory-changes-unknown-group ${itemId}`);
  return id;
}

/** The groups a user loses and gains in a change; the account change, if any, is decided by the kind. */
function membershipChanges(spec: ChangeSpec, state: AccountState, account: Account, groupIds: GroupIds, othersGroupId: string) {
  const held = new Set(state.groupIds);
  const keyOf = new Map(Object.entries(groupIds).map(([key, id]) => [id, key]));
  let removed: string[] = (spec.removeGroups ?? []).map((key) => groupIdOf(groupIds, key, spec.changeId));
  let added: string[] = (spec.addGroups ?? []).map((key) => groupIdOf(groupIds, key, spec.changeId));

  // A leaver loses every hub and team group; the non-hub group grants nothing and is left alone.
  if (spec.changeKind === "leaver_removed" || spec.removeAllGroups) removed = state.groupIds.filter((id) => id !== othersGroupId);
  if (spec.removeScope) {
    removed = state.groupIds.filter((id) => {
      const key = keyOf.get(id) ?? "";
      return key === `team-${spec.removeScope}` || key.startsWith(`owning-${spec.removeScope}-`);
    });
  }
  // A mover leaves the old scope's team and owning group and joins the new scope's at the same level.
  if (spec.changeKind === "mover") {
    const newScope = spec.targetScope === "Network" ? "network" : "retail-facing";
    const oldScope = newScope === "network" ? "retail-facing" : "network";
    const level = account.clearance[oldScope];
    if (!level) throw new DirectoryChangesStopped(`directory-changes-mover-has-no-scope ${spec.changeId}`);
    removed = [groupIdOf(groupIds, `team-${oldScope}`, spec.changeId), groupIdOf(groupIds, `owning-${oldScope}-${level}`, spec.changeId)];
    added = [groupIdOf(groupIds, `team-${newScope}`, spec.changeId), groupIdOf(groupIds, `owning-${newScope}-${level}`, spec.changeId)];
  }
  return { removed: removed.filter((id) => held.has(id)).sort(), added: added.filter((id) => !held.has(id)).sort() };
}

const ENGINE_ACTION: Record<ChangeKind, ChangeRecord["engineAction"]> = {
  history_leave: "none", history_join: "none", joiner: "joiner", joiner_reenabled: "joiner", mover: "mover",
  leaver_removed: "leaver", leaver_disabled: "leaver", acting_role_start: "none", acting_role_end: "none",
  scope_removal: "none", clearance_gain: "none", clearance_loss: "none",
};

const isHistory = (kind: ChangeKind) => kind === "history_leave" || kind === "history_join";

interface PlannedChange extends PlannedChangeForKey {
  spec: ChangeSpec;
  steps: DirectoryChangeStep[];
}

/** The steps from `before` to `after`, in a fixed order: account first, then removals, then additions. */
function stepsBetween(directoryObjectId: string, before: AccountState, after: AccountState): DirectoryChangeStep[] {
  const steps: DirectoryChangeStep[] = [];
  if (before.accountEnabled !== after.accountEnabled) steps.push({ directoryObjectId, change: after.accountEnabled ? "enable_account" : "disable_account" });
  for (const groupId of before.groupIds.filter((id) => !after.groupIds.includes(id))) steps.push({ directoryObjectId, change: "remove_membership", groupId });
  for (const groupId of after.groupIds.filter((id) => !before.groupIds.includes(id))) steps.push({ directoryObjectId, change: "add_membership", groupId });
  return steps;
}

/** One change. History has already happened by T, so it ends in the seeded state; a run-time change starts from it. */
function planOne(spec: ChangeSpec, account: Account, current: AccountState, earlier: Map<string, PlannedChange>, groupIds: GroupIds, othersGroupId: string) {
  let before: AccountState;
  let after: AccountState;
  if (spec.changeKind === "history_leave") {
    after = current;
    before = { ...current, accountEnabled: true };
  } else if (spec.changeKind === "history_join") {
    after = current;
    const joined = (spec.addGroups ?? []).map((key) => groupIdOf(groupIds, key, spec.changeId));
    before = { ...current, groupIds: current.groupIds.filter((id) => !joined.includes(id)) };
  } else if (spec.changeKind === "joiner_reenabled") {
    // Back to the state the paired leaver started from: enabled, with the groups they lost.
    const leaver = earlier.get(spec.sameUserAs ?? "");
    if (!leaver) throw new DirectoryChangesStopped(`directory-changes-no-pair ${spec.changeId}`);
    before = current;
    after = leaver.before;
  } else {
    before = current;
    const { removed, added } = membershipChanges(spec, current, account, groupIds, othersGroupId);
    const accountEnabled = spec.changeKind === "leaver_disabled" ? false : current.accountEnabled;
    after = { accountEnabled, groupIds: [...current.groupIds.filter((id) => !removed.includes(id)), ...added].sort() };
  }
  return { before, after, steps: stepsBetween(account.directoryObjectId, before, after) };
}

function planChanges(config: DirectoryChangesConfig, accounts: readonly Account[], groupIds: GroupIds, othersGroupId: string, ownerIds: ReadonlySet<string>): PlannedChange[] {
  const planned = new Map<string, PlannedChange>();
  const stateOf = new Map<string, AccountState>();
  // A user is the subject of one chain of records only, so one test's change never meets another's.
  const chainOf = new Map<string, string>();
  for (const spec of config.changes) {
    const pairedWith = spec.sameUserAs ? planned.get(spec.sameUserAs) : undefined;
    if (spec.sameUserAs && !pairedWith) throw new DirectoryChangesStopped(`directory-changes-no-pair ${spec.changeId}`);
    const account = pairedWith
      ? accounts.find((candidate) => candidate.directoryObjectId === pairedWith.directoryObjectId)!
      : pickAccount(accounts, spec.pick ?? {}, spec.changeId);
    if (!pairedWith && chainOf.has(account.directoryObjectId)) throw new DirectoryChangesStopped(`directory-changes-user-reused ${spec.changeId}`);
    chainOf.set(account.directoryObjectId, pairedWith ? chainOf.get(account.directoryObjectId)! : spec.changeId);

    const current = stateOf.get(account.directoryObjectId) ?? account.state;
    const { before, after, steps } = planOne(spec, account, current, planned, groupIds, othersGroupId);
    if (steps.length === 0) throw new DirectoryChangesStopped(`directory-changes-no-step ${spec.changeId}`);
    if (!isHistory(spec.changeKind)) stateOf.set(account.directoryObjectId, after);
    planned.set(spec.changeId, {
      spec, steps, before, after,
      changeId: spec.changeId,
      changeKind: spec.changeKind,
      directoryObjectId: account.directoryObjectId,
      removesAllGroups: spec.removeAllGroups === true,
      ownsRecords: ownerIds.has(account.directoryObjectId),
    });
  }
  return [...planned.values()];
}

function planElevations(config: DirectoryChangesConfig, accounts: readonly Account[]): PlannedElevationForKey[] {
  const LEVELS: readonly Sensitivity[] = ["general", "sensitive", "restricted"];
  return config.elevations.map((spec) => {
    const account = pickAccount(accounts, spec.pick, spec.itemId);
    const roles = config.supportRoles.filter((role) => spec.roles.includes(role.roleId));
    if (roles.length !== spec.roles.length) throw new DirectoryChangesStopped(`directory-changes-unknown-support-role ${spec.itemId}`);
    // Overlapping elevations open the union of their scopes and levels (F-008 P-05).
    const scopes = [...new Set(roles.flatMap((role) => role.scopes))].sort();
    const levels = LEVELS.filter((level) => roles.some((role) => role.levels.includes(level)));
    return { itemId: spec.itemId, elevationKind: spec.elevationKind, directoryObjectId: account.directoryObjectId, state: account.state, opens: { scopes, levels } };
  });
}

// --- Building, checking and logging ---

const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;
const sha256 = (value: string | Buffer): string => createHash("sha256").update(value).digest("hex");
export const changeRecordsFileText = (file: ChangeRecordsFile): string => `${canonicalJson(file)}\n`;

/** Both outputs must match their contracts before anything is written. */
function assertValid(schemaFile: string, value: unknown, code: string): void {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, strictRequired: false });
  addFormats(ajv);
  if (!ajv.compile(readJson<object>(join(CONTRACTS, schemaFile)))(value)) throw new DirectoryChangesStopped(code);
}

function changeRecordOf(change: PlannedChange): ChangeRecord {
  const record: ChangeRecord = {
    changeId: change.changeId,
    directoryObjectId: change.directoryObjectId,
    changeKind: change.changeKind,
    engineAction: ENGINE_ACTION[change.changeKind],
    offsetDays: change.spec.offsetDays,
    playedAtRunTime: !isHistory(change.changeKind),
    steps: change.steps,
    before: change.before,
    after: change.after,
    simulated: true,
  };
  if (change.spec.targetScope) record.targetScope = change.spec.targetScope;
  return record;
}

/**
 * The generation id for these change records. The same records as the latest entry keep its id, so a repeat build adds
 * nothing; any change takes the next revision (`GEN-009-R1`, `-R2`, …) and names the one before (FR-023).
 */
function nextGeneration(entries: readonly ChangeRecordGenerationEntry[], config: DirectoryChangesConfig, fileWith: (id: string) => ChangeRecordsFile) {
  const latest = entries.at(-1);
  if (latest && sha256(changeRecordsFileText(fileWith(latest.generationId))) === latest.seedSha256) return { generationId: latest.generationId, isNew: false, latest };
  const base = config.reviewRecordId.replace(/-R\d+$/, "");
  const generationId = latest ? `${base}-R${Number(/-R(\d+)$/.exec(latest.generationId)?.[1] ?? "0") + 1}` : config.reviewRecordId;
  return { generationId, isNew: true, latest };
}

export interface DirectoryChangesInputs {
  pack: { packId: string; packVersion: string; fixedSeed: string; calendarAnchorT: string };
  directoryItems: readonly PackItem[];
  groupIds: GroupIds;
  othersGroupKey: string;
  settings: AccessSettingValues;
  /** Responsible people of the records seed (SYS-006), so the key can name the records backend for them. */
  recordOwnerIds: ReadonlySet<string>;
  /** The generation log as the directory step left it. */
  log: GenerationLog;
  configPath?: string;
  reviewFolder?: string;
}

/** Plans, writes the answer key from the plan, then the change records; logs the generation. Writes no file. */
export function buildDirectoryChanges(inputs: DirectoryChangesInputs): BuiltDirectoryChanges {
  const config = readJson<DirectoryChangesConfig>(inputs.configPath ?? DIRECTORY_CHANGES_CONFIG);
  const accounts = accountsOf(inputs.directoryItems, inputs.settings);
  const othersGroupId = groupIdOf(inputs.groupIds, inputs.othersGroupKey, "others");
  const changes = planChanges(config, accounts, inputs.groupIds, othersGroupId, inputs.recordOwnerIds);
  const elevations = planElevations(config, accounts);

  // 1. The answer key, from the plan alone.
  const answerKey = buildAccessChangeAnswerKey(inputs.pack, changes, elevations, inputs.settings);
  assertValid("access-change-answer-key.schema.json", answerKey, "directory-changes-answer-key-invalid");

  // 2. The change records, under the generation id the log decides.
  const fileWith = (reviewRecordId: string): ChangeRecordsFile => ({
    packId: inputs.pack.packId,
    // The change records are held at their reviewed generation (held-seeds.ts); the answer key above is at the pack's version.
    packVersion: HELD_AT_REVIEWED_VERSION[CHANGE_RECORDS_SEED_NAME] ?? inputs.pack.packVersion,
    seedName: CHANGE_RECORDS_SEED_NAME,
    simulated: true,
    generation: { generatorVersion: config.generatorVersion, configVersion: config.configVersion, fixedSeed: inputs.pack.fixedSeed, reviewRecordId },
    changes: changes.map(changeRecordOf),
  });
  const entries = inputs.log.changeRecordGenerations ?? [];
  const { generationId, isNew, latest } = nextGeneration(entries, config, fileWith);
  const changeRecords = fileWith(generationId);
  assertValid("directory-change-records.schema.json", changeRecords, "directory-changes-records-invalid");

  const reviewFolder = inputs.reviewFolder ?? config.reviewFolder;
  const review = readReviewAt(join(reviewFolder, `change-records-review-${generationId}.yaml`));
  const entry: ChangeRecordGenerationEntry = isNew
    ? {
      generationId,
      // The pack's fixed date, so the entry does not depend on the day the generator is run.
      generatedOn: inputs.pack.calendarAnchorT,
      packVersion: changeRecords.packVersion,
      configHash: sha256(canonicalJson(config)),
      recordCount: changeRecords.changes.length,
      regenerationOf: latest?.generationId ?? null,
      seedSha256: sha256(changeRecordsFileText(changeRecords)),
      review,
    }
    : { ...latest!, review };
  const logged = isNew ? [...entries, entry] : [...entries.slice(0, -1), entry];
  return { answerKey, changeRecords, log: { ...inputs.log, changeRecordGenerations: logged } };
}

/** Writes the answer key first, then the change records (SYN-KEY-04). `write` is the pack's canonical file writer. */
export function writeDirectoryChangeFiles(
  built: Pick<BuiltDirectoryChanges, "answerKey" | "changeRecords">,
  places: { seedsPath: string; answerKeyPath: string },
  write: (path: string, value: unknown) => void,
): void {
  write(join(places.answerKeyPath, "access-change-answer-key.json"), built.answerKey);
  write(join(places.seedsPath, `${CHANGE_RECORDS_SEED_NAME}.json`), built.changeRecords);
}
