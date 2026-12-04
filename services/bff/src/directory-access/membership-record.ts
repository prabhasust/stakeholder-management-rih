// The membership record (data-model §1, ADR-001, ADR-002): what the last successful directory pick-up read.
// Each backend process holds one in memory, replaces it whole on every successful read and never writes it anywhere.
// It holds directory object ids, group ids, account state and times only: no name, no address (data class
// `general-personal`, privacy threat P-03).

/** The hub's clock. Every rule asks it for the time, so tests and the scenario engine can move it. */
export interface HubClock {
  now(): Date;
}

/** One user the last read saw in at least one pick-up group, or a disabled leaver kept with no group (§1). */
export interface MembershipEntry {
  /** The user's Entra ID object identifier (the token's `oid`). */
  directoryObjectId: string;
  accountEnabled: boolean;
  /** Pick-up groups the user is a direct member of. Never the support group (Q7). Empty for a kept disabled account. */
  groupIds: ReadonlySet<string>;
  /** For each group, the finish time of the run that first saw the membership. The gain rule compares it with `iat`. */
  groupSeenAt: ReadonlyMap<string, Date>;
}

export interface MembershipRecord {
  /** The START of the last successful run, taken before its first group request. Undefined until the first success. */
  readAt: Date | undefined;
  entries: ReadonlyMap<string, MembershipEntry>;
}

/** The record a backend holds before its first successful read: it confirms nobody (rule 1). */
export const NO_MEMBERSHIP_READ: MembershipRecord = { readAt: undefined, entries: new Map() };

export type AccessChangeKind = "group_added" | "group_removed" | "account_enabled" | "account_disabled";

/** One difference between two consecutive successful reads (data-model §5). */
export interface AccessChange {
  directoryObjectId: string;
  kind: AccessChangeKind;
  /** Present for a group change; absent for an account change. */
  groupId?: string;
  observedAt: Date;
}
