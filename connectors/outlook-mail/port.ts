// MailPort 1.0.0: what the hub may ask the Outlook mail connector, CON-02 (FR-002, FR-003, FR-004, FR-011;
// contracts/outlook-ports.md; data-model §1 and §2).
// The port reads one message the signed-in user chose to save, from their own mailbox, and the content of a file
// attached to it. There is deliberately no list, search, send, change or delete, and no parameter names a mailbox.
import type { ConnectorResult } from "../shared/result";
import type { RequestContext } from "../shared/request-context";
import type { ConnectorIdentity } from "../shared/types";

/**
 * Who is calling and with which token. The same shape as CON-03's CallContext; it is declared again here because one
 * connector may not import another (`connectors-are-independent`). tests/unit/outlook-ports.test.ts keeps them equal.
 */
export interface CallContext {
  /** Must be `signed-in`; a service identity is refused before any request (Q2). */
  identity: ConnectorIdentity;
  /** The signed-in user's own delegated token, 1 to 8,192 characters. Never logged or kept. */
  userToken: string;
  /** The request identifier, sent to Outlook as `client-request-id` (FR-019). */
  requestContext: RequestContext;
}

/** A person on a message: name and work email only (BRU-13). */
export interface MailPerson {
  name: string;
  workEmail: string;
}

export interface MailRecipient extends MailPerson {
  kind: "to" | "cc";
}

/** `file` is read; an attached message (`attached_item`) and a `link` are listed but never read (FR-004, Q6). */
export type AttachmentKind = "file" | "attached_item" | "link";

export interface AttachmentSummary {
  attachmentRef: string;
  name: string;
  kind: AttachmentKind;
  mediaType: string | null;
  sizeBytes: number;
  isInline: boolean;
  /** `not_read` for `attached_item` and `link`. */
  contentStatus: "available" | "not_read";
}

/** A file attachment with its content; returned only for `kind: file` within the attachment ceiling. */
export interface AttachmentContent extends AttachmentSummary {
  content: Buffer;
}

export interface SavedMessage {
  messageRef: string;
  /** Graph `internetMessageId`: the same for every copy of one message (DEC-F017-07). */
  stableIdentity: string;
  conversationRef: string;
  subject: string;
  sentAt: string;
  receivedAt: string;
  sender: MailPerson;
  recipients: MailRecipient[];
  body: { format: "text" | "html"; content: string };
  attachments: AttachmentSummary[];
}

/** What `health()` reports: from a TLS connect only, never a mailbox read. */
export interface HealthReport {
  state: "available" | "unavailable";
  breaker: "closed" | "open";
}

/** The operation names a caller may use, in the order of the port contract. */
export const MAIL_PORT_CAPABILITIES = ["readSavedMessage", "readAttachment", "health", "capabilities"] as const;
export type MailCapability = (typeof MAIL_PORT_CAPABILITIES)[number];

export interface MailPort {
  /** Reads one message by reference, with its attachment list. Another user's message is `not_found`, as a missing one is. */
  readSavedMessage(context: CallContext, messageRef: string): Promise<ConnectorResult<SavedMessage>>;
  /**
   * Reads one file attachment's content. An attached message or a link is refused `forbidden` (`not_read`); content
   * above the attachment ceiling is refused `bad_data` (`attachment_too_large`), with nothing returned.
   */
  readAttachment(context: CallContext, messageRef: string, attachmentRef: string): Promise<ConnectorResult<AttachmentContent>>;
  health(): Promise<HealthReport>;
  capabilities(): readonly MailCapability[];
}
