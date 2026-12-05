// The one mapping between Graph mail names and hub names, CON-02 (FR-003, FR-015; data-model §7).
// Every function builds a new hub value from the fields the table lists, so any other Graph field is dropped here
// and no Outlook data type leaves the connector (CF-03, T-MAP-01).
import type { AttachmentContent, AttachmentKind, AttachmentSummary, MailPerson, MailRecipient, SavedMessage } from "./port";

/** A Graph `emailAddress` holder: `from`, and each entry of `toRecipients` and `ccRecipients`. */
interface GraphRecipient {
  emailAddress: { name?: string; address: string };
}

export interface GraphAttachmentSummary {
  "@odata.type": string;
  id: string;
  name: string;
  contentType?: string | null;
  size: number;
  isInline: boolean;
}

export interface GraphAttachment extends GraphAttachmentSummary {
  contentBytes?: string;
}

export interface GraphMessage {
  id: string;
  internetMessageId: string;
  conversationId: string;
  subject: string;
  sentDateTime: string;
  receivedDateTime: string;
  from: GraphRecipient;
  toRecipients: GraphRecipient[];
  ccRecipients: GraphRecipient[];
  body: { contentType: string; content: string };
  attachments: GraphAttachmentSummary[];
}

/** The Graph attachment types and the hub kind each maps to (Q6). */
const KIND_OF_GRAPH_TYPE: Record<string, AttachmentKind> = {
  "#microsoft.graph.fileAttachment": "file",
  "#microsoft.graph.itemAttachment": "attached_item",
  "#microsoft.graph.referenceAttachment": "link",
};

/** The hub kind of a Graph attachment. A type the table does not know is treated as a link: listed, never read. */
export function attachmentKindOf(graphType: string): AttachmentKind {
  return KIND_OF_GRAPH_TYPE[graphType] ?? "link";
}

function toPerson(recipient: GraphRecipient): MailPerson {
  return { name: recipient.emailAddress.name ?? "", workEmail: recipient.emailAddress.address };
}

function toRecipient(recipient: GraphRecipient, kind: MailRecipient["kind"]): MailRecipient {
  return { ...toPerson(recipient), kind };
}

export function toAttachmentSummary(attachment: GraphAttachmentSummary): AttachmentSummary {
  const kind = attachmentKindOf(attachment["@odata.type"]);
  return {
    attachmentRef: attachment.id,
    name: attachment.name,
    kind,
    mediaType: attachment.contentType ?? null,
    sizeBytes: attachment.size,
    isInline: attachment.isInline,
    // Only a file's content is ever read (FR-004).
    contentStatus: kind === "file" ? "available" : "not_read",
  };
}

/** A file attachment with its content decoded from base64. The caller checks the kind and the ceiling first. */
export function toAttachmentContent(attachment: GraphAttachment): AttachmentContent {
  return { ...toAttachmentSummary(attachment), content: Buffer.from(attachment.contentBytes ?? "", "base64") };
}

export function toSavedMessage(message: GraphMessage): SavedMessage {
  return {
    messageRef: message.id,
    stableIdentity: message.internetMessageId,
    conversationRef: message.conversationId,
    subject: message.subject,
    sentAt: message.sentDateTime,
    receivedAt: message.receivedDateTime,
    sender: toPerson(message.from),
    recipients: [
      ...message.toRecipients.map((recipient) => toRecipient(recipient, "to")),
      ...message.ccRecipients.map((recipient) => toRecipient(recipient, "cc")),
    ],
    body: { format: message.body.contentType === "html" ? "html" : "text", content: message.body.content },
    attachments: message.attachments.map(toAttachmentSummary),
  };
}
