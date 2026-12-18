// F-016 T029 (FR-023, FR-024; G3 item 1): what a person may give as the source of an interaction, and nothing else.
// A reference names one item and nothing around it: never a mailbox, a path or another host. Three forms are accepted
// (contracts/interaction-bff.openapi.yaml SourceInput.reference):
//   1 a message or event id: letters, digits, `_`, `=` and `-`;
//   2 an Outlook web link on outlook.office.com or outlook.office365.com under /mail or /calendar, from which the id is
//     taken, so the link itself is never sent anywhere;
//   3 for a document, the `driveId/itemId` that listSourceDocuments gave.
// Whatever else is given is refused here, before any connector is asked (the Graph request log then shows no call).
// F-018 (CR-F018-04 part A): a stored interaction may also have the source type `note`, with an empty link. It is not
// in the list below, so nobody can send it: only capture's confirm writes it (confirmed-write.ts).
export const SOURCE_TYPES = ["email", "calendar-event", "document"] as const;
export type SourceType = typeof SOURCE_TYPES[number];

export type ParsedSource =
  | { sourceType: "email" | "calendar-event"; id: string }
  | { sourceType: "document"; driveId: string; itemId: string };

/** The longest reference the contract takes. */
const MOST_CHARACTERS = 2000;
const ITEM_ID = /^[A-Za-z0-9_=-]{1,1000}$/;
const DOCUMENT_REFERENCE = /^([A-Za-z0-9!_=-]{1,200})\/([A-Za-z0-9!_=-]{1,200})$/;
const OUTLOOK_LINK = /^https:\/\/outlook\.(?:office|office365)\.com\/(mail|calendar)\/([A-Za-z0-9/_=%-]{1,1500})$/;
/** In an Outlook link the item's id comes straight after one of these path words. */
const ID_MARKERS = ["id", "item"];

/** The id in an Outlook web link of the right kind, or undefined when the link is not one we take. */
function idInOutlookLink(reference: string, area: "mail" | "calendar"): string | undefined {
  const matched = OUTLOOK_LINK.exec(reference);
  if (matched === null || matched[1] !== area) return undefined;
  const segments = matched[2].split("/");
  if (segments.some((segment) => segment === "") || segments.length < 2) return undefined;
  if (!ID_MARKERS.includes(segments[segments.length - 2])) return undefined;
  try {
    // A link writes an id's `=` as %3D; the id itself must then be plain.
    const id = decodeURIComponent(segments[segments.length - 1]);
    return ITEM_ID.test(id) ? id : undefined;
  } catch {
    return undefined;
  }
}

/** The one item a reference names, or undefined when it is not one of the three forms for this kind of source. */
export function parseSourceReference(sourceType: SourceType, reference: string): ParsedSource | undefined {
  if (reference.length < 1 || reference.length > MOST_CHARACTERS) return undefined;
  if (sourceType === "document") {
    const matched = DOCUMENT_REFERENCE.exec(reference);
    return matched === null ? undefined : { sourceType, driveId: matched[1], itemId: matched[2] };
  }
  if (ITEM_ID.test(reference)) return { sourceType, id: reference };
  const id = idInOutlookLink(reference, sourceType === "email" ? "mail" : "calendar");
  return id === undefined ? undefined : { sourceType, id };
}

/** What the interaction keeps as its source link: the id, or `driveId/itemId`. Never the pasted link. */
export const storedLinkOf = (source: ParsedSource): string =>
  source.sourceType === "document" ? `${source.driveId}/${source.itemId}` : source.id;
