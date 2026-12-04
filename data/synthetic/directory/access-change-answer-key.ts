// The access-change answer key (T008; FR-021, SYN-KEY-01, SYN-KEY-04, SYN-KEY-06; data-model.md section 8).
// For every planned change and elevation: what the user may do before and after (or during and after the elevation),
// the backends seeded for it and the tests that read it. It is written BEFORE the change records are generated, from
// the plan alone, and works access out with the generator's own rule (`accessOfGroups`), never the hub's code: the key
// is the oracle the hub is tested against. Read by tests only; no mock and not the hub loads it.
import type { AccessSettingValues } from "../access-settings-seed";
import { accessOfGroups } from "../derive-seeded-hub-users";
import type { Sensitivity } from "../types";

export type ChangeKind =
  | "history_leave" | "history_join" | "joiner" | "mover" | "leaver_removed" | "leaver_disabled"
  | "acting_role_start" | "acting_role_end" | "scope_removal" | "clearance_gain" | "clearance_loss" | "joiner_reenabled";
export type ElevationKind = "elevation_approved" | "elevation_overlap" | "elevation_removal_fails" | "elevation_never_approved";

/** An account's state in the directory: enabled or not, and its groups (data-model §2 `before` and `after`). */
export interface AccountState {
  accountEnabled: boolean;
  groupIds: string[];
}

type Outcome = "signed_in" | "not_signed_in" | "not_allowed";
type ExpectedResult = "pass_allowed" | "pass_refused" | "pass_no_data" | "pass_alert_raised" | "pass_member" | "pass_not_member";
type SeededBackend = "SYS-001" | "SYS-004" | "SYS-006" | "SYS-012";

export interface ExpectedAccess {
  outcome: Outcome;
  roles: string[];
  scopes: string[];
  clearance: Sensitivity[];
}

export interface AccessChangeAnswerKeyEntry {
  itemId: string;
  directoryObjectId: string;
  change: ChangeKind | ElevationKind;
  expectedBefore: ExpectedAccess;
  expectedAfterHour?: ExpectedAccess;
  expectedDuring?: ExpectedAccess;
  expectedFromApprovedEnd?: ExpectedAccess;
  supportGroupMemberAfterEnd?: boolean;
  seededBackends: SeededBackend[];
  tests: Array<{ testId: string; expectedResult: ExpectedResult }>;
}

/** data/synthetic/answer-key/access-change-answer-key.json (contracts/access-change-answer-key.schema.json). */
export interface AccessChangeAnswerKey {
  packId: string;
  packVersion: string;
  seedName: "access-change-answer-key";
  entries: AccessChangeAnswerKeyEntry[];
}

/** A planned change, as the key needs it: who, what, and the state before and after. */
export interface PlannedChangeForKey {
  changeId: string;
  changeKind: ChangeKind;
  directoryObjectId: string;
  before: AccountState;
  after: AccountState;
  /** The paired leaver_disabled is also removed from every group (FR-019 item 9; TS-F009-CONF-09). */
  removesAllGroups: boolean;
  /** The user is the responsible person of at least one hub record (FR-020 item 1). */
  ownsRecords: boolean;
}

/** A planned elevation: who, and the scopes and levels its support roles open. */
export interface PlannedElevationForKey {
  itemId: string;
  elevationKind: ElevationKind;
  directoryObjectId: string;
  state: AccountState;
  opens: { scopes: string[]; levels: Sensitivity[] };
}

const LEVELS: readonly Sensitivity[] = ["general", "sensitive", "restricted"];
const NO_ACCESS = { roles: [], scopes: [], clearance: [] };

/** Every level up to the highest one the user is cleared to in any scope (data-model section 6 of F-006). */
function levelsUpTo(clearance: Partial<Record<string, Sensitivity>>): Sensitivity[] {
  const highest = Math.max(-1, ...Object.values(clearance).map((level) => LEVELS.indexOf(level as Sensitivity)));
  return LEVELS.slice(0, highest + 1);
}

/** What a user in this state gets: refused while disabled (F-004 FR-035), refused with no role, otherwise signed in. */
export function expectedAccessOf(state: AccountState, settings: AccessSettingValues): ExpectedAccess {
  if (!state.accountEnabled) return { outcome: "not_signed_in", ...NO_ACCESS };
  const access = accessOfGroups(state.groupIds, settings);
  if (access.roles.length === 0) return { outcome: "not_allowed", ...NO_ACCESS };
  return { outcome: "signed_in", roles: [...access.roles], scopes: [...access.scopes], clearance: levelsUpTo(access.clearance) };
}

const test = (testId: string, expectedResult: ExpectedResult) => ({ testId, expectedResult });

/** The tests that read each change kind (test-strategy.md), and what each expects. */
const TESTS_BY_KIND: Record<ChangeKind, Array<{ testId: string; expectedResult: ExpectedResult }>> = {
  history_leave: [test("TS-F009-GEN-01", "pass_refused")],
  history_join: [test("TS-F009-GEN-01", "pass_allowed")],
  joiner: [test("TS-F009-JNR-01", "pass_allowed"), test("TS-F009-MSG-02", "pass_allowed"), test("TS-F009-EVT-01", "pass_alert_raised")],
  mover: [test("TS-F009-MOV-01", "pass_no_data"), test("TS-F009-MOV-02", "pass_no_data"), test("TS-F009-RFP-01", "pass_no_data"), test("TS-F009-MOV-04", "pass_allowed"), test("TS-F009-EVT-01", "pass_alert_raised")],
  leaver_removed: [test("TS-F009-CONF-03", "pass_refused"), test("TS-F009-LVR-01", "pass_refused"), test("TS-F009-JOB-01", "pass_refused"), test("TS-F009-EVT-01", "pass_alert_raised")],
  leaver_disabled: [test("TS-F009-CONF-02", "pass_refused"), test("TS-F009-JOB-02", "pass_refused"), test("TS-F009-EVT-01", "pass_alert_raised")],
  acting_role_start: [test("TS-F009-ROLE-01", "pass_allowed"), test("TS-F009-ROLE-02", "pass_allowed"), test("TS-F009-EVT-01", "pass_alert_raised")],
  acting_role_end: [test("TS-F009-ROLE-01", "pass_refused"), test("TS-F009-ROLE-02", "pass_refused"), test("TS-F009-EVT-01", "pass_alert_raised")],
  scope_removal: [test("TS-F009-MOV-03", "pass_no_data"), test("TS-F009-EVT-01", "pass_alert_raised")],
  clearance_gain: [test("TS-F009-ROLE-03", "pass_allowed"), test("TS-F009-EVT-01", "pass_alert_raised")],
  clearance_loss: [test("TS-F009-ROLE-03", "pass_no_data"), test("TS-F009-EVT-01", "pass_alert_raised")],
  joiner_reenabled: [test("TS-F009-JNR-02", "pass_allowed"), test("TS-F009-EVT-01", "pass_alert_raised")],
};

/** The paired leaver is disabled and removed from every group: refused 401, not 403 (CONF-09), then re-enabled. */
const TESTS_OF_PAIRED_LEAVER = [test("TS-F009-CONF-09", "pass_refused"), test("TS-F009-JNR-02", "pass_refused"), test("TS-F009-EVT-01", "pass_alert_raised")];

const TESTS_BY_ELEVATION: Record<ElevationKind, Array<{ testId: string; expectedResult: ExpectedResult }>> = {
  elevation_approved: [test("TS-F009-ELV-02", "pass_allowed"), test("TS-F009-ELV-03", "pass_refused"), test("TS-F009-MCK-05", "pass_not_member")],
  elevation_overlap: [test("TS-F009-ELV-02", "pass_allowed"), test("TS-F009-MCK-05", "pass_not_member")],
  elevation_removal_fails: [test("TS-F009-ELV-04", "pass_refused"), test("TS-F009-MCK-05", "pass_member")],
  elevation_never_approved: [test("TS-F009-ELV-01", "pass_refused")],
};

/** SYS-001 always; the records backend for a user who owns records; the documents backend for a mover (FR-020, FR-021). */
function backendsOfChange(change: PlannedChangeForKey): SeededBackend[] {
  const backends: SeededBackend[] = ["SYS-001"];
  if (change.ownsRecords) backends.push("SYS-006");
  if (change.changeKind === "mover") backends.push("SYS-004");
  return backends;
}

function changeEntry(change: PlannedChangeForKey, settings: AccessSettingValues): AccessChangeAnswerKeyEntry {
  return {
    itemId: change.changeId,
    directoryObjectId: change.directoryObjectId,
    change: change.changeKind,
    expectedBefore: expectedAccessOf(change.before, settings),
    expectedAfterHour: expectedAccessOf(change.after, settings),
    seededBackends: backendsOfChange(change),
    tests: change.removesAllGroups ? TESTS_OF_PAIRED_LEAVER : TESTS_BY_KIND[change.changeKind],
  };
}

/** During an approved elevation the support administrator keeps their roles and gets exactly what the check opens. */
function elevationEntry(elevation: PlannedElevationForKey, settings: AccessSettingValues): AccessChangeAnswerKeyEntry {
  const before = expectedAccessOf(elevation.state, settings);
  const opened = { ...before, scopes: [...elevation.opens.scopes], clearance: [...elevation.opens.levels] };
  return {
    itemId: elevation.itemId,
    directoryObjectId: elevation.directoryObjectId,
    change: elevation.elevationKind,
    expectedBefore: before,
    expectedDuring: elevation.elevationKind === "elevation_never_approved" ? before : opened,
    expectedFromApprovedEnd: before,
    // Only a failed removal leaves the account in the support group; the hub refuses it anyway (FR-029).
    supportGroupMemberAfterEnd: elevation.elevationKind === "elevation_removal_fails",
    seededBackends: ["SYS-012", "SYS-001", "SYS-006", "SYS-004"],
    tests: TESTS_BY_ELEVATION[elevation.elevationKind],
  };
}

/** The whole key, from the plan only: changes in plan order, then elevations. */
export function buildAccessChangeAnswerKey(
  pack: { packId: string; packVersion: string },
  changes: readonly PlannedChangeForKey[],
  elevations: readonly PlannedElevationForKey[],
  settings: AccessSettingValues,
): AccessChangeAnswerKey {
  return {
    packId: pack.packId,
    packVersion: pack.packVersion,
    seedName: "access-change-answer-key",
    entries: [...changes.map((change) => changeEntry(change, settings)), ...elevations.map((elevation) => elevationEntry(elevation, settings))],
  };
}
