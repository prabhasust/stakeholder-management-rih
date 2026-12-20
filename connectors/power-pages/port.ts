// CON-21's port (contracts/connector-ports.md, `PortalSubmissionsPort` 1.0.0). It reads submissions from an existing
// Power Pages site as the service and does nothing else: there is no write, reply or message to a submitter (FR-007, FR-009).
import type { RequestContext } from "../shared/request-context";
import type { ConnectorResult } from "../shared/result";
import type { SharedErrorCategory } from "../shared/types";

export const PORTAL_OPERATIONS = ["readNewSubmissions", "readSubmission"] as const;

/** What stops working when the site is not known to be available. */
export const AFFECTED_FUNCTIONS = ["read consultation submissions"] as const;

/** No user: CON-21's own service token is taken inside the connector, never from the caller. */
export interface PortalCallContext {
  requestContext: RequestContext;
}

export interface PortalSubmission {
  submissionId?: string;
  consultationReference?: string;
  submitterName?: string | null;
  text?: string;
  submittedAt?: string;
}

export interface SubmissionReadResult {
  /** Each submission once, never one already handed on. */
  handedOn: PortalSubmission[];
  /** Items that failed the contract: named, not recorded, and the read went on. */
  rejected: Array<{ submissionId: string; category: "bad_data" }>;
  duplicatesSkipped: number;
  /** Why the read stopped early, when it did; what was read before it is in `handedOn`. */
  interruptedBy: SharedErrorCategory | null;
}

/** The identifiers already handed on (data-model §6). Identifiers only: no text, name or time. */
export interface HandedOnSubmissions {
  has(submissionId: string): boolean;
  addAll(submissionIds: string[]): void;
  count(): number;
}

export interface PortalHealth {
  state: "available" | "unavailable" | "unknown";
  mode: "simulated" | "sandbox" | "live" | "disabled";
}

export interface PortalSubmissionsPort {
  readNewSubmissions(ctx: PortalCallContext, handedOn: HandedOnSubmissions): Promise<ConnectorResult<SubmissionReadResult>>;
  /** Reads one submission for a test or a support check. It does not add to `handedOn`. */
  readSubmission(ctx: PortalCallContext, submissionId: string): Promise<ConnectorResult<PortalSubmission>>;
  health(ctx?: PortalCallContext): Promise<PortalHealth>;
  capabilities(): { operations: string[]; actsAs: "service" };
}

export type PortalConnector = PortalSubmissionsPort & {
  /** `open` while the site is being left alone. */
  circuitState(): "open" | "closed";
};
