// F-016 T029 (FR-023, FR-024; ADR-F016-06, DEC-F016-09, DEC-F016-10): "View source" and the check made when a source is
// chosen. The email or document is read as the signed-in user, through the gateway, and only its header is kept in the
// answer: no body, no attachment, no file content, and nothing is stored or cached (D12).
//
//   email           CON-02 `readSavedMessage` from the user's own mailbox.
//   calendar event  not read at all until the product owner approves CR-F016-06 (DEC-F016-09): the answer is fixed.
//   document        CON-05 `readDocumentDetails`; the gateway has already checked the folder against the user's access.
//                   Its link is the hub's document page (F-024 CR-F024-06), not the SharePoint address.
//
// The mail connector answers `not_found` both for "no such message" and for "not in your mailbox", so a user who is not
// the interaction's owner is always told "not yours", whether or not the message exists (DEC-F016-10: it must not be
// possible to find out that someone else's mail exists). Only the owner is told "gone", for mail and for documents.
import type { VerifiedClaims } from "../auth/token-verifier";
import type { SharedErrorCategory } from "../../../../connectors/shared/types";
import { documentPageAddressOf } from "../documents/document-address";
import type { SourceGateways } from "./source-gateways";
import { parseSourceReference, type ParsedSource, type SourceType } from "./source-reference";

/** The answer for every calendar-event source until DEC-F016-09 is approved. The one constant T007 tests. */
export const CALENDAR_EVENT_OUTCOME = "source_unavailable" as const;

export type SourceOutcome = "opened" | "source_not_yours" | "source_gone" | "source_unavailable" | "no_source";

/** The contract's SourceView. Header fields only. */
export interface SourceView {
  outcome: SourceOutcome;
  sourceType?: SourceType;
  title?: string;
  date?: string;
  fromName?: string;
  documentType?: string;
  openUrl?: string | null;
  ownerName?: string;
}

const MOST_OPEN_URL = 2000;
const MOST_TITLE = 255;
const MOST_NAME = 200;
const MOST_DOCUMENT_TYPE = 100;

/** The source system's own link, only when it is an https address (G3 item 2); anything else is not passed on. */
export function openUrlOf(candidate: unknown): string | null {
  if (typeof candidate !== "string" || candidate.length > MOST_OPEN_URL || !candidate.startsWith("https://")) return null;
  try {
    return new URL(candidate).protocol === "https:" ? candidate : null;
  } catch {
    return null;
  }
}

/** The instant as a date-time, or undefined when the source gave none we can read. */
const dateTimeOf = (value: unknown): string | undefined => {
  const parsed = typeof value === "string" ? Date.parse(value) : Number.NaN;
  return Number.isNaN(parsed) ? undefined : new Date(parsed).toISOString();
};

/** What a connector's failure means for the person: the item is not theirs to open, or it cannot be read just now. */
const isRefusalOfItem = (category: SharedErrorCategory): boolean => category === "not_found" || category === "forbidden";

/** The interaction's source as it was saved, and who the interaction belongs to. */
export interface SourceOfInteraction {
  sourceType: string | null;
  sourceLink: string | null;
  /** Whether the signed-in user is the interaction's owner. */
  userIsOwner: boolean;
  /** The owner's name, asked for only when the answer needs it. */
  ownerName(): Promise<string>;
}

type Read = { kind: "opened"; view: SourceView } | { kind: "refused" } | { kind: "unavailable" };

async function readEmail(gateways: SourceGateways, claims: VerifiedClaims, requestId: string, id: string): Promise<Read> {
  const read = await gateways.mailFor(claims, requestId).readSavedMessage(id);
  if (read.status === "failure") return isRefusalOfItem(read.error.category) ? { kind: "refused" } : { kind: "unavailable" };
  // Only the header leaves this function. The body and the attachments are never copied.
  const { subject, sentAt, sender } = read.value;
  return {
    kind: "opened",
    view: {
      outcome: "opened", sourceType: "email", title: subject.slice(0, MOST_TITLE), date: dateTimeOf(sentAt),
      fromName: sender.name.slice(0, MOST_NAME), openUrl: null,
    },
  };
}

async function readDocument(gateways: SourceGateways, claims: VerifiedClaims, requestId: string, source: Extract<ParsedSource, { sourceType: "document" }>): Promise<Read> {
  const documents = gateways.documentsFor(claims, requestId);
  if (documents === undefined) return { kind: "unavailable" };
  const read = await documents.readDocumentDetails({ driveId: source.driveId, itemId: source.itemId });
  if (read.status === "failure") return isRefusalOfItem(read.error.category) ? { kind: "refused" } : { kind: "unavailable" };
  const { title, documentDate, documentType } = read.value;
  return {
    kind: "opened",
    view: {
      outcome: "opened", sourceType: "document", title: title.slice(0, MOST_TITLE), date: dateTimeOf(documentDate),
      ...(documentType === null ? {} : { documentType: documentType.slice(0, MOST_DOCUMENT_TYPE) }),
      openUrl: documentPageAddressOf(source),
    },
  };
}

/** Reads one parsed source as the user. A calendar event is never read (DEC-F016-09). */
async function readSource(gateways: SourceGateways, claims: VerifiedClaims, requestId: string, source: ParsedSource): Promise<Read> {
  if (source.sourceType === "document") return readDocument(gateways, claims, requestId, source);
  if (source.sourceType === "calendar-event") return { kind: "unavailable" };
  return readEmail(gateways, claims, requestId, source.id);
}

/** The answer of "View source" for one interaction. A `note` has no original to open, so it answers `no_source`. */
export async function viewSource(gateways: SourceGateways, claims: VerifiedClaims, requestId: string, saved: SourceOfInteraction): Promise<SourceView> {
  const sourceType = (["email", "calendar-event", "document"] as const).find((type) => type === saved.sourceType);
  if (sourceType === undefined || saved.sourceLink === null) return { outcome: "no_source" };
  if (sourceType === "calendar-event") return { outcome: CALENDAR_EVENT_OUTCOME, sourceType };
  const parsed = parseSourceReference(sourceType, saved.sourceLink);
  if (parsed === undefined) return { outcome: "source_unavailable", sourceType };

  const read = await readSource(gateways, claims, requestId, parsed);
  if (read.kind === "opened") return read.view;
  if (read.kind === "unavailable") return { outcome: "source_unavailable", sourceType };
  // The item was refused. The owner could open it when they chose it, so to them it is gone. Anyone else gets "not
  // yours": for mail so that nothing tells whether it exists (DEC-F016-10), and for a document because the store does
  // not say whether it was removed or hidden (R-12; the screen says it may be either).
  if (saved.userIsOwner) return { outcome: "source_gone", sourceType };
  return { outcome: "source_not_yours", sourceType, ownerName: (await saved.ownerName()).slice(0, MOST_NAME) };
}

/** The result of the check made when a source is chosen on the form. */
export type SourceCheck = "ok" | "not_openable" | "unavailable";

/** Whether the user can open this source now (FR-024). A calendar event cannot until DEC-F016-09 is approved. */
export async function checkSource(gateways: SourceGateways, claims: VerifiedClaims, requestId: string, source: ParsedSource): Promise<SourceCheck> {
  if (source.sourceType === "calendar-event") return "not_openable";
  const read = await readSource(gateways, claims, requestId, source);
  return read.kind === "opened" ? "ok" : read.kind === "refused" ? "not_openable" : "unavailable";
}
