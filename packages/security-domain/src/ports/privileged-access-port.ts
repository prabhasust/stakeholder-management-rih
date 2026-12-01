// CON-14 (connector-specifications.md): the hub never approves or denies; it creates, reads, lists and ends.

export type ToolRequestState = "awaiting_approval" | "approved" | "denied" | "lapsed" | "ended";
export type RemovalOutcome = "not_due" | "done" | "failed";

export interface ToolRequest {
  id: string;
  user: string;
  role: string;
  minutes: number;
  submittedAt: string;
  state: ToolRequestState;
  approverId?: string;
  approverGroups?: string[];
  /** The tool's own clock. Evidence only; the hub's clock decides (D-CLK). */
  decidedAt?: string;
  removal: RemovalOutcome;
}

/** An approval the tool refused. `refusal` is the tool's code; the hub passes it on as `refusal=` (FR-003). */
export interface ApprovalAttempt {
  attemptId: string;
  requestId: string;
  approverId: string;
  at: string;
  accepted: boolean;
  refusal?: string;
}

/** One page of a list. `cursor` is the tool's opaque string; the hub stores it only after every page is handled. */
export interface ToolPage<Item> {
  items: Item[];
  cursor: string;
  nextPageToken?: string;
}

export interface NewToolRequest {
  user: string;
  role: string;
  reason: string;
  minutes: number;
}

export interface PrivilegedAccessPort {
  /** `idempotencyKey` is the hub `requestId`. */
  createRequest(request: NewToolRequest, idempotencyKey: string): Promise<{ toolRequestId: string }>;
  readRequest(toolRequestId: string): Promise<ToolRequest>;
  listChangedAfter(cursor: string | undefined, pageToken?: string): Promise<ToolPage<ToolRequest>>;
  endElevation(toolRequestId: string): Promise<void>;
  /** Proposed (P-16): the attempts the tool refused. */
  listRefusedApprovalAttempts(cursor: string | undefined, pageToken?: string): Promise<ToolPage<ApprovalAttempt>>;
}
