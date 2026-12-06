// CON-01, the Entra directory connector: the port (FR-006, FR-014, FR-018).
// It reads users, groups and the members of a group, read-only, as the service (no user is present: the directory is
// read on a schedule, F-009). The backend never calls it on a user's request. Specification:
// specs/004-sign-in-with-entra/connector-specification-con-01.md
import type { ConnectorDiagnostic, RequestContext } from "../shared/request-context";
import type { ConnectorResult } from "../shared/result";
import type { ConnectorIdentity } from "../shared/types";

/** A directory user in the canonical form (data-model.md "DirectoryUser"). */
export interface DirectoryUser {
  objectId: string;
  displayName: string;
  givenName: string | null;
  surname: string | null;
  userPrincipalName: string;
  mail: string | null;
  jobTitle: string | null;
  accountEnabled: boolean;
}

export interface DirectoryGroup {
  objectId: string;
  displayName: string;
}

/** A user who is a direct member of a group. */
export interface DirectoryMember {
  objectId: string;
  displayName: string;
}

/** A member's account state for the F-009 pick-up: the id and whether the account is enabled. No name, no address. */
export interface DirectoryMemberAccount {
  objectId: string;
  accountEnabled: boolean;
}

/**
 * F-014 CR-F014-02: a user's work phone (the first of Graph's `businessPhones`) and unit (Graph's `department`), for
 * the internal-people sync (FR-023). Each is null when the directory holds none.
 */
export interface WorkContact {
  workPhone: string | null;
  unit: string | null;
}

/** F-014: what a read asks for beyond its usual fields. Only `workContact` exists; leaving it out reads as before. */
export interface DirectoryReadOptions {
  workContact: true;
}

export type DirectoryUserWithWorkContact = DirectoryUser & WorkContact;
export type DirectoryUserAccountWithWorkContact = DirectoryMemberAccount & WorkContact;

export interface DirectoryConnector {
  /** `GET /users` with the eight user fields; with `{ workContact: true }`, also `businessPhones` and `department`. */
  listUsers: {
    (context: RequestContext): Promise<ConnectorResult<DirectoryUser[]>>;
    (context: RequestContext, read: DirectoryReadOptions): Promise<ConnectorResult<DirectoryUserWithWorkContact[]>>;
  };
  listGroups: (context: RequestContext) => Promise<ConnectorResult<DirectoryGroup[]>>;
  listGroupMembers: (groupObjectId: string, context: RequestContext) => Promise<ConnectorResult<DirectoryMember[]>>;
  /**
   * F-009: `GET /groups/{id}/members?$select=id,accountEnabled`, every page. All or nothing: a failure returns no
   * partial list. A group in `refusedGroupIds` (the support group) is refused as `forbidden` and nothing is sent.
   */
  listGroupMemberAccounts: (groupObjectId: string, context: RequestContext) => Promise<ConnectorResult<DirectoryMemberAccount[]>>;
  /**
   * F-009: `GET /users/{id}?$select=id,accountEnabled`, for a user who left every pick-up group, so a disabled leaver
   * is kept and refused 401 rather than 403 (data-model §1). An unknown user is `not_found`.
   * F-014: with `{ workContact: true }`, `$select=id,accountEnabled,businessPhones,department` and the work contact too.
   */
  getUserAccount: {
    (userObjectId: string, context: RequestContext): Promise<ConnectorResult<DirectoryMemberAccount>>;
    (userObjectId: string, context: RequestContext, read: DirectoryReadOptions): Promise<ConnectorResult<DirectoryUserAccountWithWorkContact>>;
  };
}

/** What each listing reports about itself: no payload, never a credential (FR-011, NFR-SEC-A06). */
export interface DirectoryDiagnostic extends ConnectorDiagnostic {
  identity: ConnectorIdentity;
  /** Members that were not users (a group, a service principal), skipped. */
  skippedMemberCount: number;
  /** Items seen twice in one listing; one was kept. */
  duplicateCount: number;
  pageCount: number;
}
