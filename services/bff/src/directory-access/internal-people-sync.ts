// The internal-people sync (F-014 FR-023, FR-029, DEC-F014-15; contracts/internal-people-sync.md IPS-01 to IPS-04).
// No user calls it: it runs in the backend with no user present, after each successful directory pick-up and on demand
// through the `internal-people-sync` job trigger. A run, in order:
//   1 takes the hub users from F-009's membership record (the accounts in at least one hub group);
//   2 reads the directory's users through CON-01 as the service (names, title, mail, work phone, unit);
//   3 writes each hub user's internal person through CON-08's `writeInternalPerson`, one upsert keyed on `hubUser`,
//     under the directory sync's own call context. The store sets the fixed fields and changes the directory fields only;
//   4 answers counts: how many were written and how many failed.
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
import type { HubClock, MembershipRecord } from "./membership-record";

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
  /** One run now. A call while a run is in progress waits for that run and returns its result (IPS-01). */
  runNow(): Promise<SyncRunResult>;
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

export function createInternalPeopleSync(deps: InternalPeopleSyncDeps): InternalPeopleSync {
  const { directory, clock, log } = deps;
  let running: Promise<SyncRunResult> | undefined;

  function failed(startedAt: Date, category: SharedErrorCategory): SyncRunResult {
    log({ event: "internal_people_sync.failed", category });
    return { kind: "failed", startedAt, finishedAt: clock.now(), category, written: 0, failed: 0 };
  }

  async function run(): Promise<SyncRunResult> {
    const startedAt = clock.now();
    const store = deps.store();
    const token = deps.directorySyncToken();
    if (store === undefined || token === undefined || token === "") return failed(startedAt, "unavailable");

    const hubUsers = hubUsersOf(deps.membership());
    const users = await directory.listUsers(createRequestContext());
    if (users.status === "failure") return failed(startedAt, users.error.category);
    const profiles = new Map(users.value.map((user) => [user.objectId, user] as const));

    let written = 0;
    let notWritten = 0;
    for (const hubUser of hubUsers) {
      const person = profiles.has(hubUser) ? personOf(profiles.get(hubUser)!) : undefined;
      if (person === undefined) { notWritten += 1; continue; }
      const context = createDirectorySyncCallContext("records-directory-sync", token, createRequestContext());
      const result = await store.writeInternalPerson(context, person);
      if (result.status === "success") written += 1;
      else notWritten += 1;
    }
    log({ event: "internal_people_sync.succeeded", written, failed: notWritten });
    return { kind: "succeeded", startedAt, finishedAt: clock.now(), written, failed: notWritten };
  }

  return {
    runNow() {
      if (running) return running;
      running = run().finally(() => { running = undefined; });
      return running;
    },
  };
}
