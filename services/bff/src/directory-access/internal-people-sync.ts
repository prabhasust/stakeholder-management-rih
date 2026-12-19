// The internal-people sync (F-014 FR-023, FR-029, DEC-F014-15; contracts/internal-people-sync.md IPS-01 to IPS-04).
// No user calls it: it runs in the backend with no user present, after each successful directory pick-up and on demand
// through the `internal-people-sync` job trigger. A run, in order:
//   1 takes the hub users from F-009's membership record (the accounts in at least one hub group);
//   2 reads the directory's users through CON-01 as the service (names, title, mail, work phone, unit);
//   3 writes each hub user's internal person through CON-08's `writeInternalPerson`, one upsert keyed on `hubUser`,
//     under the directory sync's own call context. The store sets the fixed fields and changes the directory fields only;
//   4 answers counts: how many were written and how many failed.
// F-031 (CR-F031-04 part A): when the run is given the pick-up's run, a leaver's internal person is written with `personStatus` left and a
// rejoiner's (or a joiner's) with `active`: the status is the one column added, and only on an event. A mover is never marked (no scope mapping).
// CON-01 failing ends the run `failed` with nothing written. One account failing to write is counted and the rest go on;
// the next run writes it again (an upsert is safe to run twice). A log line holds counts and categories only, never a
// person's id or name (F-009 privacy threat P-01).
// The backend never imports the connectors (F-004 rule): the start hands in the directory read and the store write.
import {
  createDirectorySyncCallContext, type DirectorySyncCallContext, type InternalPersonFields,
} from "../../../../connectors/record-store/port";
import { createRequestContext, type RequestContext } from "../../../../connectors/shared/request-context";
import type { ConnectorResult } from "../../../../connectors/shared/result";
import type { SharedErrorCategory } from "../../../../connectors/shared/types";
import type { PickupRun } from "./directory-pickup";
import type { HubClock, MembershipEntry, MembershipRecord } from "./membership-record";

/** One directory user as CON-01 returns it for this sync (data-model §2): `workPhone` is the first business phone, `unit` the department. */
export interface SyncDirectoryUser {
  objectId: string;
  givenName: string | null;
  surname: string | null;
  mail: string | null;
  jobTitle: string | null;
  workPhone: string | null;
  unit: string | null;
}

/** The one CON-01 read the sync uses. */
export interface SyncDirectory {
  listUsers(context: RequestContext): Promise<ConnectorResult<SyncDirectoryUser[]>>;
}

/** The one CON-08 write the sync uses. */
export interface InternalPersonStore {
  writeInternalPerson(context: DirectorySyncCallContext, person: InternalPersonFields): Promise<ConnectorResult<{ id: string; version: string }>>;
}

/** Counts only: no id or name of a person. */
export type SyncRunResult =
  | { kind: "succeeded"; startedAt: Date; finishedAt: Date; written: number; failed: number }
  | { kind: "failed"; startedAt: Date; finishedAt: Date; category: SharedErrorCategory; written: 0; failed: 0 };

export type SyncLogLine =
  | { event: "internal_people_sync.succeeded"; written: number; failed: number }
  | { event: "internal_people_sync.failed"; category: SharedErrorCategory };

export interface InternalPeopleSyncDeps {
  directory: SyncDirectory;
  /** The pick-up's current membership record (F-009). */
  membership: () => MembershipRecord;
  /** Undefined when the register store is not built (not simulated): the run fails closed, `unavailable`. */
  store: () => InternalPersonStore | undefined;
  /** The directory sync identity's own token, made at start. Never logged. */
  directorySyncToken: () => string | undefined;
  clock: HubClock;
  log: (line: SyncLogLine) => void;
}

export interface InternalPeopleSync {
  /**
   * One run now. A call while a run is in progress waits for that run and returns its result (IPS-01).
   * F-031 (CR-F031-04 part A, IPST-01): given the pick-up's run, the sync also sets the person's status for a leaver or a rejoiner.
   * Without it (the job trigger, a test) no status is set.
   */
  runNow(pickupRun?: PickupRun): Promise<SyncRunResult>;
}

/** The directory fields of one hub user (data-model §2). A missing family name cannot be written: the person has none. */
function personOf(user: SyncDirectoryUser): InternalPersonFields | undefined {
  if (user.surname === null || user.surname === "") return undefined;
  return {
    hubUser: user.objectId,
    familyName: user.surname,
    ...(user.givenName === null ? {} : { givenName: user.givenName }),
    ...(user.jobTitle === null ? {} : { positionTitle: user.jobTitle }),
    ...(user.mail === null ? {} : { workEmail: user.mail }),
    ...(user.workPhone === null ? {} : { workPhone: user.workPhone }),
    ...(user.unit === null ? {} : { branch: user.unit }),
  };
}

/**
 * The hub users: enabled accounts the last pick-up saw in at least one hub group. A leaver gets no internal person from
 * this feature (data-model §2; F-031 handles leaving), so a disabled account is left out, in a group or kept without one.
 */
function hubUsersOf(record: MembershipRecord): string[] {
  return [...record.entries.values()]
    .filter((entry) => entry.accountEnabled && entry.groupIds.size > 0)
    .map((entry) => entry.directoryObjectId);
}

/** What the directory showed about one account in a run: it left (no longer a hub user) or is a hub user again (or for the first time). */
export type StatusEvent = "left" | "active";

const isHubUserEntry = (entry: MembershipEntry | undefined): boolean => entry !== undefined && entry.accountEnabled && entry.groupIds.size > 0;

/**
 * The status events of one pick-up run (IPST-02), at most one per account. `left`: a hub user before and not now (disabled, in no hub
 * group, or gone). `active`: not a hub user before and one now. No event for an account whose state did not change. There is no `moved`
 * event: the sync has no scope mapping (DEC-F031-01 option A, OI-F031-DEC01), so a mover is never marked Moved.
 * The first read of all has no earlier record to compare with, so it gives no event.
 */
export function statusEventsOf(run: PickupRun): Map<string, StatusEvent> {
  const events = new Map<string, StatusEvent>();
  if (run.previous.readAt === undefined) return events;
  for (const id of new Set([...run.previous.entries.keys(), ...run.next.entries.keys()])) {
    const wasHubUser = isHubUserEntry(run.previous.entries.get(id));
    const isHubUser = isHubUserEntry(run.next.entries.get(id));
    if (wasHubUser && !isHubUser) events.set(id, "left");
    if (!wasHubUser && isHubUser) events.set(id, "active");
  }
  return events;
}

export function createInternalPeopleSync(deps: InternalPeopleSyncDeps): InternalPeopleSync {
  const { directory, clock, log } = deps;
  let running: Promise<SyncRunResult> | undefined;

  function failed(startedAt: Date, category: SharedErrorCategory): SyncRunResult {
    log({ event: "internal_people_sync.failed", category });
    return { kind: "failed", startedAt, finishedAt: clock.now(), category, written: 0, failed: 0 };
  }

  async function run(events: ReadonlyMap<string, StatusEvent>): Promise<SyncRunResult> {
    const startedAt = clock.now();
    const store = deps.store();
    const token = deps.directorySyncToken();
    if (store === undefined || token === undefined || token === "") return failed(startedAt, "unavailable");

    const hubUsers = hubUsersOf(deps.membership());
    const users = await directory.listUsers(createRequestContext());
    if (users.status === "failure") return failed(startedAt, users.error.category);
    const profiles = new Map(users.value.map((user) => [user.objectId, user] as const));

    // Every hub user is written as before; the status is added only where the run showed an event. A leaver is no longer a hub user,
    // so they are written in their own right: their internal person shows Left (links, history and records are not touched).
    const leavers = [...events].filter(([, event]) => event === "left").map(([account]) => account);
    let written = 0;
    let notWritten = 0;
    for (const account of [...hubUsers, ...leavers]) {
      const profile = profiles.get(account);
      const person = profile === undefined ? undefined : personOf(profile);
      if (person === undefined) { notWritten += 1; continue; }
      const status = events.get(account);
      const context = createDirectorySyncCallContext("records-directory-sync", token, createRequestContext());
      const result = await store.writeInternalPerson(context, status === undefined ? person : { ...person, personStatus: status });
      if (result.status === "success") written += 1;
      else notWritten += 1;
    }
    log({ event: "internal_people_sync.succeeded", written, failed: notWritten });
    return { kind: "succeeded", startedAt, finishedAt: clock.now(), written, failed: notWritten };
  }

  /** Starts a run and keeps it as the one in progress until it ends. */
  function start(events: ReadonlyMap<string, StatusEvent>): Promise<SyncRunResult> {
    const started = run(events).finally(() => { if (running === started) running = undefined; });
    running = started;
    return started;
  }

  return {
    runNow(pickupRun) {
      const events = pickupRun === undefined ? new Map<string, StatusEvent>() : statusEventsOf(pickupRun);
      if (running === undefined) return start(events);
      // A call with nothing new to write waits for the run in progress (IPS-01). One that carries a status event must still make its
      // write, so it follows that run: the event is in no other record and would be lost.
      if (events.size === 0) return running;
      return running.then(() => start(events), () => start(events));
    },
  };
}
