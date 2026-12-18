// The F-009 change world (T025 to T028, T032, T039, T040, T042): the pack's own joiners, movers and leavers, played on
// a scripted directory, read by the real pick-up (createDirectoryPickup) and decided by the real backend server.
//
// What is real and what is scripted:
// - The users, their groups before the change and the steps of each change come from the generated change records
//   (`data/synthetic/seeds/sys-001-changes.json`); what each user must get comes from the answer key. Nothing is typed in.
// - The directory is a scripted copy of CON-01's two reads. CON-01 itself is proved against the identity mock
//   (tests/contract/con-01-member-accounts.test.ts); here the point is what the hub does with what the directory says.
// - The token check is the fake verifier (F-004 proves the real one). A token carries the groups the user held when it
//   was issued and that time as `iat`, as Entra ID writes them.
// - Records go through F-006's AccessControlledRecords over an in-memory store (tests/support/access-world.ts), with the
//   groups the backend's own decision confirmed (`decideAuthOutcome`, the function the server calls). The backend has
//   no records route yet, so this is the records path every later route will use.
// The hub clock is the world's: tests move it in simulated minutes. Synthetic data only.
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import type { RequestContext } from "../../connectors/shared/request-context";
import type { ConnectorResult } from "../../connectors/shared/result";
import { accessOf, type Sensitivity } from "../../packages/access-model";
import type { AccessControlledRecords } from "../../services/bff/src/access/access-controlled-records";
import { createAccessSettingsReader } from "../../services/bff/src/access/access-settings-reader";
import { decideAuthOutcome, type AuthOutcome, type MembershipSource } from "../../services/bff/src/auth/auth-decision";
import {
  createDirectoryPickup, type DirectoryMemberAccount, type DirectoryPickup, type PickupDirectory,
} from "../../services/bff/src/directory-access/directory-pickup";
import type { SecurityEventOutbox } from "../../packages/security-domain/src/ports";
import { createAccessChangeEvents } from "../../services/bff/src/directory-access/access-change-events";
import type { AccessChange, HubClock } from "../../services/bff/src/directory-access/membership-record";
import { createPickupHealth } from "../../services/bff/src/directory-access/pickup-health";
import { createPickupHealthTimer, type PickupHealthTimer } from "../../services/bff/src/directory-access/pickup-health-timer";
import type { JobControlServices } from "../../services/bff/src/job-control/relay";
import { startBackendForTest, type BackendHarness } from "../helpers/backend-harness";
import type { TestResponse } from "../helpers/identity-mock-harness";
import { FakeClaimsVerifier, fakeTokenFor } from "./access-backend";
import { AccessWorld } from "./access-world";
import { seededSettingsStore } from "./seeded-access-settings";

// ----- the generated change records and the answer key -----

export interface ChangeStep {
  change: "enable_account" | "disable_account" | "add_membership" | "remove_membership";
  directoryObjectId: string;
  groupId?: string;
}

export interface AccountState { accountEnabled: boolean; groupIds: string[] }

export interface ChangeRecord {
  changeId: string;
  changeKind: string;
  directoryObjectId: string;
  before: AccountState;
  after: AccountState;
  steps: ChangeStep[];
  playedAtRunTime: boolean;
}

export interface ExpectedAccess {
  outcome: "signed_in" | "not_allowed" | "not_signed_in";
  roles: string[];
  scopes: string[];
  clearance: string[];
}

export interface AnswerKeyEntry {
  itemId: string;
  change: string;
  directoryObjectId: string;
  expectedBefore: ExpectedAccess;
  expectedAfterHour?: ExpectedAccess;
  expectedDuring?: ExpectedAccess;
  expectedFromApprovedEnd?: ExpectedAccess;
  tests: Array<{ testId: string; expectedResult: string }>;
}

const CHANGE_RECORDS = (JSON.parse(readFileSync("data/synthetic/seeds/sys-001-changes.json", "utf8")) as { changes: ChangeRecord[] }).changes;
const ANSWER_KEY = (JSON.parse(readFileSync("data/synthetic/answer-key/access-change-answer-key.json", "utf8")) as { entries: AnswerKeyEntry[] }).entries;

/** Every generated change record, in file order. */
export function changeRecords(): readonly ChangeRecord[] {
  return CHANGE_RECORDS;
}

/** The change records of one kind, in file order. Fails when the pack has none, so a test never passes on nothing. */
export function changesOfKind(changeKind: string): ChangeRecord[] {
  const found = CHANGE_RECORDS.filter((record) => record.changeKind === changeKind);
  if (found.length === 0) throw new Error(`The change records hold no ${changeKind} change.`);
  return found;
}

export function changeRecord(changeId: string): ChangeRecord {
  const found = CHANGE_RECORDS.find((record) => record.changeId === changeId);
  if (!found) throw new Error(`The change records hold no ${changeId}.`);
  return found;
}

/** The answer-key entry for a change record or an elevation scenario. */
export function answerKeyEntry(itemId: string): AnswerKeyEntry {
  const found = ANSWER_KEY.find((entry) => entry.itemId === itemId);
  if (!found) throw new Error(`The answer key holds no entry for ${itemId}.`);
  return found;
}

/**
 * The seeded display name and sign-in name of a user, read from the identity seed file, so a test can show neither
 * reached a log line or an event. Read as a file: the mock's loader refuses the seed until its review is recorded.
 */
export function seededNamesOf(directoryObjectId: string): { displayName: string; userPrincipalName: string } {
  const seed = JSON.parse(readFileSync("data/synthetic/seeds/sys-001.json", "utf8")) as { records: Array<{ itemKind: string; mockSeedForm: Record<string, string> }> };
  const user = seed.records.find((record) => record.itemKind === "user" && record.mockSeedForm.id === directoryObjectId);
  if (!user) throw new Error(`The identity seed holds no user ${directoryObjectId}.`);
  return { displayName: user.mockSeedForm.displayName, userPrincipalName: user.mockSeedForm.userPrincipalName };
}

// ----- the scripted directory -----

const success = <T>(value: T): ConnectorResult<T> => ({ status: "success", operation: "test", value, durationMilliseconds: 0, retryCount: 0 });
const notFound = (): ConnectorResult<never> => ({
  status: "failure", operation: "test", error: { category: "not_found", retryable: false }, durationMilliseconds: 0, retryCount: 0,
});

const unavailable = (): ConnectorResult<never> => ({
  status: "failure", operation: "test", error: { category: "unavailable", retryable: true }, durationMilliseconds: 0, retryCount: 0,
});

/** The directory as CON-01's two reads see it, starting from each user's state before their first change. */
export class ScriptedDirectory {
  private readonly accounts = new Map<string, { accountEnabled: boolean; groupIds: Set<string> }>();
  /** Every group read the pick-up made, in order, so a test can show which groups were read. */
  readonly groupReads: string[] = [];

  constructor(changes: readonly ChangeRecord[]) {
    for (const change of changes) {
      if (this.accounts.has(change.directoryObjectId)) continue;
      this.accounts.set(change.directoryObjectId, { accountEnabled: change.before.accountEnabled, groupIds: new Set(change.before.groupIds) });
    }
  }

  /** Applies a change record's steps, as the identity mock's change route does. */
  apply(change: ChangeRecord): void {
    for (const step of change.steps) {
      const account = this.accounts.get(step.directoryObjectId);
      if (!account) throw new Error(`${change.changeId} changes a user the world does not hold.`);
      if (step.change === "enable_account") account.accountEnabled = true;
      if (step.change === "disable_account") account.accountEnabled = false;
      if (step.change === "add_membership") account.groupIds.add(step.groupId!);
      if (step.change === "remove_membership") account.groupIds.delete(step.groupId!);
    }
  }

  /** Adds a membership outside the change records (JNR-03: a group the hub does not use). */
  addMembership(directoryObjectId: string, groupId: string): void {
    this.accounts.get(directoryObjectId)?.groupIds.add(groupId);
  }

  /** The groups a token issued now would carry: every group the user is in. */
  groupsOf(directoryObjectId: string): string[] {
    return [...(this.accounts.get(directoryObjectId)?.groupIds ?? [])].sort();
  }

  isEnabled(directoryObjectId: string): boolean {
    return this.accounts.get(directoryObjectId)?.accountEnabled === true;
  }

  /**
   * An outage for T043: `unavailable` is what CON-01 returns when the identity mock is `down` (proved by T016);
   * `never_answers` is a read whose promise never settles. Undefined: the directory answers.
   */
  outage: "unavailable" | "never_answers" | undefined;

  reads(): PickupDirectory {
    return {
      listGroupMemberAccounts: async (groupId: string, _context: RequestContext) => {
        if (this.outage === "never_answers") return new Promise<never>(() => undefined);
        if (this.outage === "unavailable") return unavailable();
        this.groupReads.push(groupId);
        const members: DirectoryMemberAccount[] = [...this.accounts.entries()]
          .filter(([, account]) => account.groupIds.has(groupId))
          .map(([objectId, account]) => ({ objectId, accountEnabled: account.accountEnabled }));
        return success(members);
      },
      getUserAccount: async (userId: string, _context: RequestContext) => {
        const account = this.accounts.get(userId);
        return account ? success({ objectId: userId, accountEnabled: account.accountEnabled }) : notFound();
      },
    };
  }
}

// ----- records in the access world -----

export type TeamScope = "network" | "retail-facing";
const SCOPES: readonly TeamScope[] = ["network", "retail-facing"];
const LEVELS: readonly Sensitivity[] = ["general", "sensitive", "restricted"];

export interface PlacedRecord { id: string; scope: TeamScope; sensitivity: Sensitivity; subject: string; responsiblePerson: string }

/** The words every placed record's subject holds, so one search finds them all. */
export const SEARCH_WORD = "SyntheticF009";

// ----- the world -----

const MINUTE = 60_000;
/** A schedule slot, so slot rounding changes nothing. */
export const WORLD_START = new Date("2026-12-04T00:00:00.000Z").getTime();

export interface ChangeWorldOptions {
  /** The change records whose users the directory holds. */
  changes: readonly ChangeRecord[];
  /** The owners of the placed records; defaults to each change's user. */
  recordOwners?: readonly string[];
  /** Where observed access changes go (T042); dropped by default. */
  recordChanges?: (changes: readonly AccessChange[], readSlot: Date) => Promise<void>;
  /** The job-control relay's services (T032). */
  jobControl?: JobControlServices;
  /** The profile's `jobControl.baseUrl`: a URL to relay to, null to remove `jobControl`, absent to keep the fixture's. */
  jobControlBaseUrl?: string | null;
  /** F-008's outbox (T043): the world then builds the real access-change events and pick-up health check on it. */
  securityEvents?: SecurityEventOutbox;
}

export interface ChangeWorld {
  directory: ScriptedDirectory;
  pickup: DirectoryPickup;
  backend: BackendHarness;
  accessWorld: AccessWorld;
  records: readonly PlacedRecord[];
  membership: MembershipSource;
  /** The hub clock the pick-up and the backend share. */
  clock: HubClock;
  /** The health check's own timer, when the world was given an outbox; a test runs one check per simulated minute. */
  healthTimer?: PickupHealthTimer;
  /** Sets the hub clock to WORLD_START plus these simulated minutes. */
  at(minutes: number, seconds?: number): void;
  /** Applies a change record to the directory, then runs one pick-up (the "next read"). */
  playThenRead(change: ChangeRecord): Promise<void>;
  /** A token issued now: the user's groups now and `iat` now. */
  tokenFor(directoryObjectId: string): string;
  /** One request to the backend with a fresh UUID v4 request id. */
  ask(path: string, token: string): Promise<{ reply: TestResponse; requestId: string }>;
  /** The backend's own decision for the token, then the records path on the groups it confirmed, or the refusal. */
  recordsFor(token: string): Promise<{ records: AccessControlledRecords; confirmedGroups: string[] } | { refused: AuthOutcome }>;
  /** What the token reaches by list, search and direct link: the ids of the placed records it gets. */
  reach(token: string): Promise<{ listed: string[]; found: string[]; opened: string[]; refused?: AuthOutcome }>;
  /** The roles, scopes and clearance the token's confirmed groups give, in the answer key's form. */
  accessSummary(token: string): Promise<Omit<ExpectedAccess, "outcome">>;
  close(): Promise<void>;
}

/** "clearance" in the answer key lists every level up to the highest one held (implementation-notes, T008). */
function levelsUpTo(highest: Sensitivity | undefined): string[] {
  if (highest === undefined) return [];
  return LEVELS.slice(0, LEVELS.indexOf(highest) + 1);
}

function highestOf(levels: Array<Sensitivity | undefined>): Sensitivity | undefined {
  let highest: Sensitivity | undefined;
  for (const level of levels) if (level !== undefined && (highest === undefined || LEVELS.indexOf(level) > LEVELS.indexOf(highest))) highest = level;
  return highest;
}

export async function startChangeWorld(options: ChangeWorldOptions): Promise<ChangeWorld> {
  let time = WORLD_START;
  const clock = { now: () => new Date(time) };
  const directory = new ScriptedDirectory(options.changes);
  let pickup: DirectoryPickup | undefined;
  const membership: MembershipSource = { record: () => pickup!.record(), clock, maxAgeMinutes: 60 };

  const accessWorld = new AccessWorld();
  accessWorld.store.searchFindsSubjects = true;
  const owners = options.recordOwners ?? [...new Set(options.changes.map((change) => change.directoryObjectId))];
  const records: PlacedRecord[] = [];
  for (const owner of owners) {
    for (const scope of SCOPES) {
      for (const sensitivity of LEVELS) {
        const subject = `${SEARCH_WORD} ${scope} ${sensitivity} record`;
        const id = accessWorld.store.put("interaction", {
          scope, sensitivity, responsiblePerson: owner, subject, interactionType: "meeting", occurredAt: "2026-11-02T00:00:00.000Z", status: "confirmed", // confirmed: another user's draft is missing to the reader (F-016 CR-F016-02 A)
        });
        records.push({ id, scope, sensitivity, subject, responsiblePerson: owner });
      }
    }
  }

  const backend = await startBackendForTest({
    verifier: new FakeClaimsVerifier(),
    membership,
    jobControl: options.jobControl,
    changeProfile: (profile) => {
      // Every test sends many requests from one address; F-004's own tests prove the limit.
      profile.backend.rateLimit = { requests: 10_000, unit: "minute" };
      if (options.jobControlBaseUrl === null) delete profile.jobControl;
      else if (options.jobControlBaseUrl !== undefined) profile.jobControl = { baseUrl: options.jobControlBaseUrl };
    },
  });
  const settings = backend.profile.directoryPickup!;
  // With an outbox (T043), the real events and health check, built as startBackend builds them; without, both are off.
  const events = options.securityEvents ? createAccessChangeEvents({ outbox: options.securityEvents, clock }) : undefined;
  const health = events ? createPickupHealth({ events, settings, processStartedAt: clock.now() }) : undefined;
  pickup = createDirectoryPickup({
    directory: directory.reads(),
    settings,
    clock,
    events: events ?? { recordChanges: options.recordChanges ?? (async () => undefined) },
    health: health ?? { onSuccess: () => undefined, onFailure: () => undefined, check: async () => undefined },
    log: () => undefined,
  });
  const running = pickup;
  const verifier = new FakeClaimsVerifier();
  const settingsRead = await createAccessSettingsReader().read(seededSettingsStore());
  if (settingsRead.kind !== "complete") throw new Error(`The seeded access settings should be complete, got ${settingsRead.kind}.`);

  const world: ChangeWorld = {
    directory, pickup: running, backend, accessWorld, records, membership, clock,
    healthTimer: health ? createPickupHealthTimer({ health, clock }) : undefined,
    at: (minutes, seconds = 0) => { time = WORLD_START + minutes * MINUTE + seconds * 1000; },
    playThenRead: async (change) => {
      directory.apply(change);
      const run = await running.runNow();
      if (run.kind !== "succeeded") throw new Error(`The pick-up after ${change.changeId} did not succeed.`);
    },
    tokenFor: (directoryObjectId) =>
      fakeTokenFor({ hubUserId: directoryObjectId, groupIds: directory.groupsOf(directoryObjectId) }, { iat: Math.floor(time / 1000) }),
    ask: async (path, token) => {
      const requestId = randomUUID();
      const reply = await backend.request(path, { headers: { authorization: `Bearer ${token}`, "x-request-id": requestId } });
      return { reply, requestId };
    },
    recordsFor: async (token) => {
      const outcome = await decideAuthOutcome(`Bearer ${token}`, verifier, backend.profile, membership);
      if (outcome.kind !== "allowed") return { refused: outcome };
      const confirmedGroups = outcome.claims.groups ?? [];
      return {
        confirmedGroups,
        records: accessWorld.recordsFor({
          objectId: outcome.claims.oid, tokenGroups: confirmedGroups, requestId: randomUUID(),
          signedInUser: { reference: outcome.claims.oid, token: `test-only-token-${outcome.claims.oid}` },
        }),
      };
    },
    reach: async (token) => {
      const asked = await world.recordsFor(token);
      if ("refused" in asked) return { listed: [], found: [], opened: [], refused: asked.refused };
      const listed = await asked.records.list("interaction", {});
      const found = await asked.records.search(SEARCH_WORD);
      const opened: string[] = [];
      for (const record of records) {
        const read = await asked.records.read("interaction", record.id);
        if (read.status === "success") opened.push(record.id);
      }
      return {
        listed: listed.status === "success" ? listed.value.records.map((record) => record.id).sort() : [],
        found: found.status === "success" ? found.value.hits.map((hit) => hit.id).sort() : [],
        opened: opened.sort(),
      };
    },
    accessSummary: async (token) => {
      const asked = await world.recordsFor(token);
      if ("refused" in asked) return { roles: [], scopes: [], clearance: [] };
      const claims = await verifier.verify(token);
      const access = accessOf(asked.confirmedGroups, settingsRead, claims.oid);
      return {
        roles: [...access.roles].sort(),
        scopes: [...access.scopes].sort(),
        clearance: levelsUpTo(highestOf(access.scopes.map((scope) => access.clearance[scope]))),
      };
    },
    close: () => backend.close(),
  };
  return world;
}

/** The placed records a user with these scopes and this clearance may see (scope and clearance step). */
export function recordsVisibleTo(records: readonly PlacedRecord[], expected: Pick<ExpectedAccess, "scopes" | "clearance">): string[] {
  return records
    .filter((record) => expected.scopes.includes(record.scope) && expected.clearance.includes(record.sensitivity))
    .map((record) => record.id)
    .sort();
}
