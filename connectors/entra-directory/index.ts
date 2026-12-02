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

export interface DirectoryConnector {
  listUsers: (context: RequestContext) => Promise<ConnectorResult<DirectoryUser[]>>;
  listGroups: (context: RequestContext) => Promise<ConnectorResult<DirectoryGroup[]>>;
  listGroupMembers: (groupObjectId: string, context: RequestContext) => Promise<ConnectorResult<DirectoryMember[]>>;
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
