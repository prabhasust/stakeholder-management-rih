// F-034 usage marks (FR-021, FR-022, CR-09, CR-10, D-09, D-10, ADR-F034-04; data-model section 5.2): the two week-level marks that
// the usage report counts, and the one place that writes them.
//   held-business-role  written for every enabled holder of a business role at each directory pick-up (D-09) and before `opened`
//   opened              written when a business-role holder opens the hub (`GET /api/me`, D-10), only after the first mark is there
// Rules kept here:
// - The marks are created by the backend service identity and never changed or deleted. A mark already there is success (the
//   connector counts the store's 412 as success), so a repeat from a restarted backend adds and changes nothing.
// - A user is marked at most once a week in this process: the in-memory sets below are the one cache, cleared when the week
//   changes. The store write is the record; the sets only save calls (D-34-02).
// - A failure never reaches the caller. It is told by one diagnostic line, `weekly_activity_unwritten`, with the failure category
//   and no user id and no message from the store (NFR-PRV-02, L-34-01).
import type { UsageMark } from "../../../../connectors/record-store/port";
import type { ConnectorResult } from "../../../../connectors/shared/result";
import { weekStartOf } from "../../../../packages/canonical-model/weeks";
import type { HubRoleId } from "../../../../packages/navigation-catalogue";
import { rolesHeldBy } from "../auth/hub-roles";
import type { HubGroupRolesEntry } from "../config/environment-profile";

/** The roles a pilot user holds (F-006 `role-identifiers.json`). The hub administrator and the other support roles are not pilot users. */
export const BUSINESS_ROLES: readonly HubRoleId[] = ["engager", "relationship_owner", "se_lead", "approver", "data_steward", "executive"];

export const holdsBusinessRole = (roles: readonly HubRoleId[]): boolean => roles.some((role) => BUSINESS_ROLES.includes(role));

/**
 * The three facts the marker needs about one account the last directory pick-up saw. Privacy threat P-01: only the decision and
 * the start reach the membership record, so the start hands over these fields and this file never sees the record itself.
 */
export interface PickedUpAccount {
  directoryObjectId: string;
  accountEnabled: boolean;
  groupIds: Iterable<string>;
}

/** The directory object ids of the enabled accounts whose hub groups give a business role. A leaver (disabled) is never one. */
export function businessRoleHoldersOf(accounts: Iterable<PickedUpAccount>, hubGroupRoles: readonly HubGroupRolesEntry[]): string[] {
  const holders: string[] = [];
  for (const account of accounts) {
    if (!account.accountEnabled) continue;
    if (holdsBusinessRole(rolesHeldBy([...account.groupIds], hubGroupRoles))) holders.push(account.directoryObjectId);
  }
  return holders;
}

export interface UsageMarkerDeps {
  /** The create-only write of one mark, as the service identity. */
  mark(mark: UsageMark): Promise<ConnectorResult<{ id: string }>>;
  now(): Date;
  /** Where the one `weekly_activity_unwritten` line goes. */
  writeDiagnosticLine(line: string): void;
}

export interface UsageMarker {
  /** D-10: marks `held-business-role`, then `opened` only if that worked. Never throws; at most once a week per user in this process. */
  markOpened(userId: string): Promise<void>;
  /** D-09: marks `held-business-role` for each user. One failure does not stop the others. Never throws. */
  markHolders(userIds: readonly string[]): Promise<void>;
}

export function createUsageMarker(deps: UsageMarkerDeps): UsageMarker {
  // The cache of this process: which users have which mark for `cachedWeek`. Cleared when the week changes.
  let cachedWeek = "";
  const heldDone = new Set<string>();
  const openedDone = new Set<string>();
  const inFlight = new Set<string>();

  function weekNow(): string {
    const week = weekStartOf(deps.now());
    if (week !== cachedWeek) {
      cachedWeek = week;
      heldDone.clear();
      openedDone.clear();
    }
    return week;
  }

  /** One create. True when the mark is there afterwards; a failure writes one line with the category and nothing else. */
  async function write(week: string, user: string, kind: UsageMark["mark"]): Promise<boolean> {
    let category = "unavailable";
    try {
      const result = await deps.mark({ weekStart: week, user, mark: kind });
      if (result.status === "success") return true;
      category = result.error.category;
    } catch {
      // A store call that throws is a failure like any other; its message is not kept, as it could name the user.
    }
    try {
      deps.writeDiagnosticLine(JSON.stringify({ event: "weekly_activity_unwritten", mark: kind, category }));
    } catch { /* a diagnostic that cannot be written changes nothing */ }
    return false;
  }

  return {
    async markOpened(userId) {
      const week = weekNow();
      if (openedDone.has(userId) || inFlight.has(userId)) return;
      inFlight.add(userId);
      try {
        if (!heldDone.has(userId)) {
          if (!(await write(week, userId, "held-business-role"))) return;
          if (week === cachedWeek) heldDone.add(userId);
        }
        // `opened` only after the same user's `held-business-role` of this week is there, so N can never exceed M.
        if (!(await write(week, userId, "opened"))) return;
        if (week === cachedWeek) openedDone.add(userId);
      } finally {
        inFlight.delete(userId);
      }
    },

    async markHolders(userIds) {
      const week = weekNow();
      for (const userId of userIds) {
        if (heldDone.has(userId)) continue;
        if (await write(week, userId, "held-business-role") && week === cachedWeek) heldDone.add(userId);
      }
    },
  };
}
