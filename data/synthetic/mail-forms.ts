// F-017 (CR-F017-01, ADR-F017-04): the mail half of the Outlook seed derivation. It holds what a mail item adds to its
// pack form (`outlook`), and turns a routed mail item into one SYS-002 seed record per owner, in Graph v1.0 message form
// (FR-031, FR-032). The calendar half is calendar-forms.ts; what both share is outlook-seed-common.ts.
import {
  addressOf, commonRecordFields, domainOf, GRAPH_ID_PREFIX, instantOf, ownersOf, personIdsOf, plantOf, recipient, recordIdOf,
  stableNumber, type OutlookSeedContext, type OutlookSeedRecord,
} from "./outlook-seed-common";
import type { PackItem } from "./types";

export const MAIL_FOOTER = "SIMULATED DATA – NOT A REAL COMMUNICATION";

export type MailContentType = 1 | 2 | 22 | 23;
export type AttachmentKind = "file" | "attached_item" | "link";

/** One attachment as the pack holds it. A file carries its text; an attached item or a link carries none (Q6). */
export interface OutlookAttachmentDetail {
  name: string;
  kind: AttachmentKind;
  mediaType: string | null;
  isInline: boolean;
  /** The pack document whose content a file carries (a type-7 letter), or null. */
  contentItemId: string | null;
  /** The text of a file attachment; absent for an attached item or a link. */
  content?: string;
  /** F-018: the listed size of a file too large to be read. The seed then holds no bytes for it. */
  declaredSizeBytes?: number;
}

/** What a mail item adds to its pack form under `outlook`. An item without it gets the defaults of `mailDetailOf`. */
export interface MailDetail {
  contentType: MailContentType;
  cc: string[];
  conversationKey: string;
  receivedOffsetMinutes: number;
  attachments: OutlookAttachmentDetail[];
  /** F-018: the address of a person, where it is not the plain cast address. */
  addresses?: Record<string, string>;
  /** F-018: the Internet message id, where two seeded messages are the same message. */
  internetMessageId?: string;
}

/** The pack form of an added mail item. */
export function mailForm(subject: string, from: string, to: string[], body: string, detail: MailDetail): Record<string, unknown> {
  return { subject, from, to, body, outlook: detail };
}

export function mailDetail(contentType: MailContentType, conversationKey: string, receivedOffsetMinutes: number, cc: string[] = [], attachments: OutlookAttachmentDetail[] = []): MailDetail {
  return { contentType, cc, conversationKey, receivedOffsetMinutes, attachments };
}

/** The item's `outlook` detail, or the defaults for an SRC item or a plant: an ordinary type-1 message. */
export function mailDetailOf(item: PackItem): MailDetail {
  const given = item.mockSeedForm.outlook as MailDetail | undefined;
  if (given) return given;
  return mailDetail(1, item.itemId, -60 * (1 + (stableNumber(item.itemId) % 12)));
}

/** The sender and recipients of a mail item. An access plant has none in its pack form: a government person writes to EVO-001. */
function mailPeopleOf(item: PackItem): { from: string; to: string[] } {
  const form = item.mockSeedForm;
  if (typeof form.from === "string") return { from: form.from, to: personIdsOf(form.to) };
  return { from: "GOV-001", to: ["EVO-001"] };
}

const GRAPH_ATTACHMENT_TYPE: Record<AttachmentKind, string> = {
  file: "#microsoft.graph.fileAttachment",
  attached_item: "#microsoft.graph.itemAttachment",
  link: "#microsoft.graph.referenceAttachment",
};

/** An attached item or a link has no content the connector reads; its listed size is a fixed, plausible value. */
function sizeOf(attachment: OutlookAttachmentDetail): number {
  if (attachment.declaredSizeBytes !== undefined) return attachment.declaredSizeBytes;
  if (attachment.content !== undefined) return Buffer.byteLength(attachment.content, "utf8");
  return attachment.kind === "attached_item" ? 2048 : 0;
}

/** The SYS-002 seed records of one mail item: one copy per Evoenergy person on it who has a seeded hub user. */
export function mailSeedRecords(item: PackItem, context: OutlookSeedContext): OutlookSeedRecord[] {
  const detail = mailDetailOf(item);
  const { from, to } = mailPeopleOf(item);
  const subject = String(item.mockSeedForm.subject ?? item.mockSeedForm.title ?? "");
  const body = String(item.mockSeedForm.body ?? "");
  const stableIdentity = detail.internetMessageId ?? `<${item.itemId}@${domainOf(from)}>`;
  const addressFor = (personId: string) => detail.addresses?.[personId] ?? addressOf(personId);
  const person = (personId: string) => ({ personId, address: addressFor(personId) });
  const graphRecipient = (personId: string) => recipient(context, personId, addressFor(personId));
  const received = instantOf(context, item.dateOffsetDays, detail.receivedOffsetMinutes);
  const sent = new Date(received.getTime() - 60_000);
  const plant = plantOf(item, context);
  return ownersOf([from, ...to, ...detail.cc], context).map((owner) => {
    const recordId = recordIdOf(item.itemId, owner.personId);
    const messageId = `${GRAPH_ID_PREFIX}${recordId}`;
    const attachments = detail.attachments.map((attachment, index) => ({
      "@odata.type": GRAPH_ATTACHMENT_TYPE[attachment.kind],
      id: `${messageId}-ATT-${index + 1}`,
      name: attachment.name,
      contentType: attachment.mediaType,
      size: sizeOf(attachment),
      isInline: attachment.isInline,
      ...(attachment.kind === "file" && attachment.declaredSizeBytes === undefined
        ? { contentBytes: Buffer.from(attachment.content ?? "", "utf8").toString("base64") } : {}),
    }));
    return {
      ...commonRecordFields(item, recordId, owner.userId),
      ...(plant ? { plant } : {}),
      mockSeedForm: {
        contentType: detail.contentType,
        subject,
        from: person(from),
        to: to.map(person),
        cc: detail.cc.map(person),
        body,
        simulatedFooter: MAIL_FOOTER,
        receivedOffsetMinutes: detail.receivedOffsetMinutes,
        conversationKey: detail.conversationKey,
        stableIdentity,
        attachments: detail.attachments.map((attachment) => ({
          name: attachment.name, kind: attachment.kind, mediaType: attachment.mediaType, sizeBytes: sizeOf(attachment),
          isInline: attachment.isInline, contentItemId: attachment.contentItemId,
        })),
      },
      realInterfaceForm: {
        id: messageId,
        internetMessageId: stableIdentity,
        conversationId: `${GRAPH_ID_PREFIX}CONV-${detail.conversationKey}`,
        subject,
        sentDateTime: sent.toISOString(),
        receivedDateTime: received.toISOString(),
        from: graphRecipient(from),
        toRecipients: to.map(graphRecipient),
        ccRecipients: detail.cc.map(graphRecipient),
        body: { contentType: "text", content: `${body}\n\n${MAIL_FOOTER}` },
        attachments,
      },
    };
  });
}
