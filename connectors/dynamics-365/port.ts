// CON-19's port (contracts/connector-ports.md, `DynamicsPort` 1.0.0). It reads accounts and contacts as the signed-in
// user and does nothing else: the port has no record-type parameter and no write method, so any other request cannot
// be expressed (FR-001).
import type { ConnectorResult } from "../shared/result";
import type { RequestContext } from "../shared/request-context";
import type { ConnectorIdentity } from "../shared/types";

export const DYNAMICS_OPERATIONS = ["listAccounts", "readAccount", "listContacts", "readContact"] as const;

/** What stops working when Dynamics 365 is not known to be available. */
export const AFFECTED_FUNCTIONS = ["read Dynamics 365 accounts", "read Dynamics 365 contacts"] as const;

export interface DynamicsCallContext {
  /** Must be `signed-in`: a service identity is refused `unauthorised` before any request. */
  identity: ConnectorIdentity;
  /** The user's own delegated token, 1 to 8,192 characters. Never logged and never kept. */
  userToken: string;
  /** The request identifier is sent as `x-ms-client-request-id` (FR-014). */
  requestContext: RequestContext;
}

export interface DynamicsAccount {
  accountId?: string;
  organisationName?: string | null;
  website?: string | null;
  city?: string | null;
}

export interface DynamicsContact {
  contactId?: string;
  fullName?: string | null;
  positionTitle?: string | null;
  workEmail?: string | null;
  workPhone?: string | null;
  accountId?: string | null;
}

export interface DynamicsPage<T> {
  /** At most 50. An empty page is a success, never `not_found`. */
  items: T[];
  /** Opaque and signed; it never carries an address (R-06). Null on the last page. */
  nextPageToken: string | null;
  /** The columns and fields left out of this page, by name. */
  omittedFieldNames: string[];
}

export interface DynamicsPageRequest {
  pageSize?: number;
  pageToken?: string;
}

export interface DynamicsHealth {
  state: "available" | "unavailable" | "unknown";
  mode: "simulated" | "sandbox" | "live" | "disabled";
}

export interface DynamicsPort {
  listAccounts(ctx: DynamicsCallContext, page: DynamicsPageRequest): Promise<ConnectorResult<DynamicsPage<DynamicsAccount>>>;
  readAccount(ctx: DynamicsCallContext, accountId: string): Promise<ConnectorResult<DynamicsAccount>>;
  listContacts(ctx: DynamicsCallContext, page: DynamicsPageRequest): Promise<ConnectorResult<DynamicsPage<DynamicsContact>>>;
  readContact(ctx: DynamicsCallContext, contactId: string): Promise<ConnectorResult<DynamicsContact>>;
  /** One small read as the user when a user context is given, otherwise `unknown`. A disabled connector makes no call. */
  health(ctx?: DynamicsCallContext): Promise<DynamicsHealth>;
  capabilities(): { operations: string[]; actsAs: "signed-in user" };
}

export type DynamicsConnector = DynamicsPort & {
  /** `open` while Dynamics 365 is being left alone. */
  circuitState(): "open" | "closed";
};
