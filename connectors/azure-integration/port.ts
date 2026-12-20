// The messaging port of CON-22 (F-040 FR-001; S/contracts/messaging-port.md). This is what hub code calls:
// vendor names and shapes never cross it (CF-02). It is made only by createMessagingConnector (index.ts).
import type { ConnectorResult } from "../shared/result";
import type { SharedErrorCategory } from "../shared/types";

export const EVENT_KINDS = [
  "commitment_due_soon", "commitment_overdue", "position_submitted_for_approval",
  "position_approved", "position_returned", "risk_escalated",
] as const;
export type EventKind = (typeof EVENT_KINDS)[number];

export const MESSAGE_SCOPES = ["network", "retail-facing", "hub-wide", "network-and-retail-facing"] as const;
export const MESSAGE_SENSITIVITIES = ["general", "sensitive", "restricted"] as const;

/** The hub message: identifiers and codes only, never a title, text, name or opinion (FR-008). */
export interface HubEventMessage {
  messageId: string;
  eventKind: EventKind;
  recordId: string;
  eventTime: string;
  scope: (typeof MESSAGE_SCOPES)[number];
  sensitivity: (typeof MESSAGE_SENSITIVITIES)[number];
}

export type ReceiveSource = "queue" | "subscription";
export type HeldAsideReason = "malformed" | "too_many_deliveries";
export type Settlement = "done" | "give_back";

export interface ReceivedMessage { message: HubEventMessage; source: ReceiveSource; sequenceNumber: number; lockToken: string; lockedUntil: string; deliveryCount: number }
export interface CopyInHand { messageId: string; sequenceNumber: number }
export interface DuplicateReport { messageId: string; sequenceNumber: number; removed: boolean }
/** `heldAside: false` means the message was not moved; it was given back. */
export interface MalformedReport { messageId: string; source: ReceiveSource; sequenceNumber: number; heldAside: boolean }
export interface Interruption { category: SharedErrorCategory; reason?: string }
export interface ReceiveOutcome { messages: ReceivedMessage[]; duplicates: DuplicateReport[]; malformed: MalformedReport[]; invalidReplies: number; interruptedBy?: Interruption }
export interface HeldAsideItem { messageId: string; reason: HeldAsideReason; heldFrom: "queue" | "subscription" | "held_aside_queue" }
export interface HeldAsideListing { items: HeldAsideItem[]; truncated: boolean; unlisted: number; interruptedBy?: Interruption }
export interface WorkflowAccepted { runReference: string; duplicate: boolean }
export interface PublishAccepted { messageId: string; outcome: "published" }

export type MessagingResult<T> = ConnectorResult<T> & { requestId: string };

export interface PublishInput { message: HubEventMessage; requestId?: string }
export interface ReceiveInput { from: ReceiveSource; maxMessages?: number; alreadyReceived?: string[]; inHand?: CopyInHand[]; requestId?: string }
export interface SettleInput { source: ReceiveSource; messageId: string; sequenceNumber: number; lockToken: string; lockedUntil: string; settlement: Settlement; requestId?: string }
export interface ListHeldAsideInput { maxItems?: number; requestId?: string }
export interface StartWorkflowInput { workflowName: string; message: HubEventMessage; requestId?: string }

export const MESSAGING_OPERATIONS = [
  "publishToQueue", "publishToTopic", "receive", "settle", "listHeldAside", "startWorkflow", "health", "capabilities",
] as const;

export interface MessagingPort {
  publishToQueue(input: PublishInput): Promise<MessagingResult<PublishAccepted>>;
  publishToTopic(input: PublishInput): Promise<MessagingResult<PublishAccepted>>;
  receive(input: ReceiveInput): Promise<MessagingResult<ReceiveOutcome>>;
  settle(input: SettleInput): Promise<MessagingResult<{ messageId: string; settlement: Settlement }>>;
  listHeldAside(input?: ListHeldAsideInput): Promise<MessagingResult<HeldAsideListing>>;
  startWorkflow(input: StartWorkflowInput): Promise<MessagingResult<WorkflowAccepted>>;
  health(input?: { requestId?: string }): Promise<MessagingResult<{ reachable: boolean; mode: "simulated" | "sandbox" }>>;
  capabilities(): Promise<MessagingResult<string[]>>;
}

/** One line per operation, with no body value, token, lock token or message identifier (data-model §10). */
export interface ConnectorDiagnostic {
  target: "SYS-020";
  operation: string;
  /** "success" or the error category. */
  outcome: string;
  reason?: string;
  durationMilliseconds: number;
  retryCount: number;
  requestId: string;
  counts?: Record<string, number>;
  omittedFieldNames: string[];
}
