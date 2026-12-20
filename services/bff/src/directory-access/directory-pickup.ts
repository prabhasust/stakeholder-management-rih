// The directory pick-up (FR-003, FR-010 to FR-013; data-model §1, §10; ADR-002, ADR-003). It reads the members of
// every pick-up group through CON-01 as the service, on a schedule and on demand, and keeps the result in memory as
// the membership record that confirmMembership reads on every request.
//
// A run, in order:
//   1. take startedAt from the hub clock BEFORE the first request: the record is as old as its first group read;
//   2. read every pick-up group (CON-01 retries time-outs, 429, 503 and 504 itself);
//   3. for each user in the previous record who is now in no group, read that one account: a disabled leaver is kept
//      with no group, so they are refused 401 and not 403 (FR-003, A-04);
//   4. all or nothing: any failure keeps the previous record whole, so one failing group never removes access;
//   5. on success replace the record (readAt = startedAt), then record the changes (none at the baseline).
// Log lines hold counts and categories only, never an id of a person (privacy threat P-01).
import { createRequestContext, type RequestContext } from "../../../../connectors/shared/request-context";
import type { ConnectorResult } from "../../../../connectors/shared/result";
import type { SharedErrorCategory } from "../../../../connectors/shared/types";
import type { AccessChangeEvents } from "./access-change-events";
import { diffMemberships } from "./diff-memberships";
import { NO_MEMBERSHIP_READ, type AccessChange, type HubClock, type MembershipEntry, type MembershipRecord } from "./membership-record";
import type { PickupHealth } from "./pickup-health";
import { slotOf, type DirectoryPickupSettings } from "./pickup-settings";

/**
 * One account as CON-01 returns it (port §1): an id and whether it may sign in, no name and no address. Declared here,
 * not imported, because the backend never imports the identity connector (F-004 rule): the start script hands it in.
 */
export interface DirectoryMemberAccount {
  objectId: string;
  accountEnabled: boolean;
}

/** The two CON-01 reads the pick-up uses (port §1). */
export interface PickupDirectory {
  listGroupMemberAccounts(groupObjectId: string, context: RequestContext): Promise<ConnectorResult<DirectoryMemberAccount[]>>;
  getUserAccount(userObjectId: string, context: RequestContext): Promise<ConnectorResult<DirectoryMemberAccount>>;
}

export type PickupRunResult =
  | { kind: "succeeded"; startedAt: Date; readAt: Date; finishedAt: Date; changes: AccessChange[]; groupsRead: number; usersSeen: number; disabledKept: number }
  | { kind: "failed"; startedAt: Date; category: SharedErrorCategory; groupsRead: number };

/** What the pick-up writes to the log: counts and categories only. */
export type PickupLogLine =
  | { event: "directory_pickup.succeeded"; groupsRead: number; usersSeen: number; changes: number; disabledKept: number }
  | { event: "directory_pickup.failed"; groupsRead: number; category: SharedErrorCategory }
  | { event: "directory_pickup.events_not_queued"; changes: number };

/**
 * F-031 (CR-F031-05, additive): what a listener is given about the run that just succeeded: the membership record before and after it,
 * and the changes between them. A listener written before this took no argument and ignores it.
 */
export interface PickupRun {
  previous: MembershipRecord;
  next: MembershipRecord;
  changes: AccessChange[];
}

export type PickupListener = (run: PickupRun) => unknown;

export interface DirectoryPickup {
  /** One read of every pick-up group. A second call while a run is in progress returns that run. */
  runNow(): Promise<PickupRunResult>;
  /** Runs once now, then at every schedule slot (anchor + n × everyMinutes) on the hub clock. */
  start(): void;
  /** Stops the read timer only. The health timer keeps running (pickup-health-timer.ts). */
  stop(): void;
  record(): MembershipRecord;
  /**
   * F-014 (IPS-01, additive): `listener` is called after every successful run that finishes after it is added, with the
   * record already replaced. It is not waited for and its failure changes nothing: the pick-up is F-009's, the listener's work is not.
   * The start adds it after the backend's first read, so the first read at start does not call it (NFR-INT-09).
   * F-031 (CR-F031-05): the listener is given the run `{ previous, next, changes }`; a listener that takes no argument is unchanged.
   */
  afterSuccessfulPickup(listener: PickupListener): void;
}

export interface DirectoryPickupDeps {
  directory: PickupDirectory;
  settings: DirectoryPickupSettings;
  clock: HubClock;
  events: Pick<AccessChangeEvents, "recordChanges">;
  health: Pick<PickupHealth, "onSuccess" | "onFailure" | "check">;
  log: (line: PickupLogLine) => void;
}

/** The accounts one run saw in the pick-up groups: each user's account state and the groups they are in. */
type SeenAccounts = Map<string, { accountEnabled: boolean; groupIds: Set<string> }>;

type Step<T> = { ok: true; value: T } | { ok: false; category: SharedErrorCategory };

/** Step 2: every pick-up group, one after another. The first failure ends the read. */
async function readGroups(directory: PickupDirectory, groupIds: readonly string[], context: RequestContext) {
  const seen: SeenAccounts = new Map();
  let groupsRead = 0;
  for (const groupId of groupIds) {
    const result = await directory.listGroupMemberAccounts(groupId, context);
    if (result.status === "failure") return { groupsRead, step: { ok: false, category: result.error.category } as Step<SeenAccounts> };
    groupsRead += 1;
    for (const member of result.value) {
      const account = seen.get(member.objectId) ?? { accountEnabled: member.accountEnabled, groupIds: new Set<string>() };
      account.groupIds.add(groupId);
      seen.set(member.objectId, account);
    }
  }
  return { groupsRead, step: { ok: true, value: seen } as Step<SeenAccounts> };
}

/** A disabled leaver kept with no group, so rule 2 refuses them 401 (data-model §1). */
function keptDisabled(directoryObjectId: string): MembershipEntry {
  return { directoryObjectId, accountEnabled: false, groupIds: new Set(), groupSeenAt: new Map() };
}

const isKeptDisabled = (entry: MembershipEntry) => !entry.accountEnabled && entry.groupIds.size === 0;

/**
 * Step 3: users of the previous record who are in no group now. A kept disabled entry is not read again: it stays
 * until the user is back in a group or the process restarts. A 404 drops the user; any other failure fails the run.
 */
async function settleUsersWhoLeftEveryGroup(
  directory: PickupDirectory, previous: MembershipRecord, seen: SeenAccounts, context: RequestContext,
): Promise<Step<MembershipEntry[]>> {
  const kept: MembershipEntry[] = [];
  for (const entry of previous.entries.values()) {
    if (seen.has(entry.directoryObjectId)) continue;
    if (isKeptDisabled(entry)) { kept.push(entry); continue; }
    const account = await directory.getUserAccount(entry.directoryObjectId, context);
    if (account.status === "failure") {
      if (account.error.category === "not_found") continue;
      return { ok: false, category: account.error.category };
    }
    if (!account.value.accountEnabled) kept.push(keptDisabled(entry.directoryObjectId));
  }
  return { ok: true, value: kept };
}

/** Step 5: the next record. A membership already held keeps the time it was first seen; a new one gets finishedAt. */
function buildRecord(previous: MembershipRecord, seen: SeenAccounts, kept: readonly MembershipEntry[], startedAt: Date, finishedAt: Date): MembershipRecord {
  const entries = new Map<string, MembershipEntry>();
  for (const [directoryObjectId, account] of seen) {
    const before = previous.entries.get(directoryObjectId);
    const groupSeenAt = new Map([...account.groupIds].map((groupId) => [groupId, before?.groupSeenAt.get(groupId) ?? finishedAt] as const));
    entries.set(directoryObjectId, { directoryObjectId, accountEnabled: account.accountEnabled, groupIds: account.groupIds, groupSeenAt });
  }
  for (const entry of kept) entries.set(entry.directoryObjectId, entry);
  return { readAt: startedAt, entries };
}

const MILLISECONDS_PER_MINUTE = 60_000;

export function createDirectoryPickup(deps: DirectoryPickupDeps): DirectoryPickup {
  const { directory, settings, clock, events, health, log } = deps;
  let current: MembershipRecord = NO_MEMBERSHIP_READ;
  let running: Promise<PickupRunResult> | undefined;
  let timer: NodeJS.Timeout | undefined;
  const afterSuccess: PickupListener[] = [];

  /** Calls each listener with the run, without waiting; a listener that throws or rejects is ignored (see `afterSuccessfulPickup`). */
  function callListeners(run: PickupRun): void {
    for (const listener of afterSuccess) {
      try { Promise.resolve(listener(run)).catch(() => undefined); } catch { /* a listener's failure is its own */ }
    }
  }

  function failed(startedAt: Date, category: SharedErrorCategory, groupsRead: number): PickupRunResult {
    health.onFailure(clock.now(), category);
    log({ event: "directory_pickup.failed", groupsRead, category });
    return { kind: "failed", startedAt, category, groupsRead };
  }

  /** Changes are logged after the record is replaced: a full outbox must never keep a leaver's old access. */
  async function recordChanges(changes: AccessChange[], readSlot: Date): Promise<void> {
    if (changes.length === 0) return;
    try {
      await events.recordChanges(changes, readSlot);
    } catch {
      log({ event: "directory_pickup.events_not_queued", changes: changes.length });
    }
  }

  async function run(readSlot: Date | undefined): Promise<PickupRunResult> {
    const startedAt = clock.now();
    const context = createRequestContext();
    const previous = current;
    const { groupsRead, step: groups } = await readGroups(directory, settings.groupIds, context);
    if (!groups.ok) return failed(startedAt, groups.category, groupsRead);
    const isBaseline = previous.readAt === undefined;
    const kept = isBaseline ? { ok: true as const, value: [] } : await settleUsersWhoLeftEveryGroup(directory, previous, groups.value, context);
    if (!kept.ok) return failed(startedAt, kept.category, groupsRead);

    const finishedAt = clock.now();
    current = buildRecord(previous, groups.value, kept.value, startedAt, finishedAt);
    const changes = isBaseline ? [] : diffMemberships(previous, current, finishedAt);
    health.onSuccess(startedAt);
    // An on-demand run has no schedule slot; its start names it (data-model §5).
    await recordChanges(changes, readSlot ?? startedAt);
    const disabledKept = [...current.entries.values()].filter(isKeptDisabled).length;
    log({ event: "directory_pickup.succeeded", groupsRead, usersSeen: groups.value.size, changes: changes.length, disabledKept });
    callListeners({ previous, next: current, changes });
    return { kind: "succeeded", startedAt, readAt: startedAt, finishedAt, changes, groupsRead, usersSeen: groups.value.size, disabledKept };
  }

  function runOnce(readSlot?: Date): Promise<PickupRunResult> {
    if (running) return running;
    running = run(readSlot)
      .then(async (result) => { await health.check(clock.now()); return result; })
      .finally(() => { running = undefined; });
    return running;
  }

  /** Waits until the next schedule slot on the hub clock, reads, and waits again. */
  function scheduleNextRead(): void {
    const every = settings.everyMinutes * MILLISECONDS_PER_MINUTE;
    const nextSlot = new Date(slotOf(clock.now(), settings).getTime() + every);
    const wait = Math.min(Math.max(nextSlot.getTime() - clock.now().getTime(), 0), every);
    timer = setTimeout(() => {
      runOnce(nextSlot).catch(() => undefined).finally(() => { if (timer) scheduleNextRead(); });
    }, wait);
    // The timer alone does not keep the process running: the server does.
    timer.unref();
  }

  return {
    runNow: () => runOnce(),
    start() {
      if (timer) return;
      runOnce().catch(() => undefined);
      scheduleNextRead();
    },
    stop() {
      if (timer) clearTimeout(timer);
      timer = undefined;
    },
    record: () => current,
    afterSuccessfulPickup(listener) { afterSuccess.push(listener); },
  };
}
