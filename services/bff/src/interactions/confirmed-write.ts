// How a new interaction is written: the row, a link for each person and role, and the topics, for one change set.
// Shared by F-016's create door, which saves a draft, and by capture's confirm (F-018 CR-F018-04 part B), which saves a
// confirmed interaction. Who may write it, and whether the people and topics are good, are checked by the caller.
import type { ChangeSetWrite, RecordFields } from "../../../../connectors/record-store/port";
import type { UserAccess } from "../../../../packages/access-model";
import { hiddenFieldsOf } from "../access/record-facts";
import type { InteractionInput, PersonOnInteraction } from "./interaction-write-input";
import { storedLinkOf, type ParsedSource } from "./source-reference";

/** The stored source type of an interaction that has no source (the pack writes the same value). */
const NO_SOURCE_TYPE = "synthetic";

/** The id of each new row, made from a name for it, so a repeated send makes the same ids. */
export type IdOf = (part: string) => string;

/** Where a link's role came from: `user` unless the user accepted an AI suggested role unchanged (F-005 `srih_link` role source). */
export type RoleSource = "user" | "ai-confirmed";
export type RoleSourceOf = (link: PersonOnInteraction) => RoleSource;

/** How the source of a confirmed interaction was accepted. F-016's own doors only ever take the first and the last. */
export type SourceAcceptance =
  /** An email or document that was read as the user. */
  | { kind: "checked-by-f016"; source: ParsedSource }
  /** The reference of the confirming user's own capture item (a meeting, kept without reading the calendar; or a OneNote page, F-033). */
  | { kind: "own-capture-item"; sourceType: "calendar-event" | "onenote-page"; reference: string }
  | { kind: "note" }
  | { kind: "none" };

/** Whether the body names a text field hidden from the user, with a value or with `null` (F-006 FR-003). */
export function writesHiddenText(user: UserAccess, texts: InteractionInput["texts"]): boolean {
  const hidden = hiddenFieldsOf(user, "interaction");
  return Object.keys(texts).some((field) => hidden.includes(field));
}

/**
 * The two stored fields of a source: both set for a source, none when it was not sent. The store's source type is a
 * required choice, so "no source" is its own value, `synthetic`, the one every row made without a source holds; the page
 * and the timeline show no source for any value that is not one of the three kinds.
 * ASSUMPTION (T029): clearing a source writes `synthetic` and an empty link, because the store's contract refuses a null
 * for either field (both are strings there).
 */
export function sourceFieldsOf(source: InteractionInput["source"]): RecordFields {
  if (source === undefined) return {};
  return source === null ? { sourceType: NO_SOURCE_TYPE, sourceLink: "" } : { sourceType: source.sourceType, sourceLink: storedLinkOf(source) };
}

function acceptedSourceFields(source: SourceAcceptance): RecordFields {
  if (source.kind === "checked-by-f016") return sourceFieldsOf(source.source);
  if (source.kind === "own-capture-item") return { sourceType: source.sourceType, sourceLink: source.reference };
  // "View source" shows nothing for `note`: it is not one of the kinds that can be opened (source-view.ts).
  if (source.kind === "note") return { sourceType: "note", sourceLink: "" };
  return {};
}

/** The text fields a create keeps: a text that was sent as null is simply not written. */
const textsToKeep = (texts: Record<string, string | null>): RecordFields =>
  Object.fromEntries(Object.entries(texts).filter(([, value]) => value !== null));

/**
 * The writes of a new interaction, the interaction first.
 * @param input a body that passed `interactionCreateOf`, so the type, date, subject, scope and level are there
 * @param rowFields what the caller decides itself: the status, the source and anything else kept on the row
 */
export function newInteractionWrites(
  input: InteractionInput, owner: string, rowFields: RecordFields, idOf: IdOf, roleSourceOf: RoleSourceOf = () => "user",
): ChangeSetWrite[] {
  const { interactionType, occurredAt, subject, texts, people = [], topics = [], scope, sensitivity } = input;
  const id = idOf("interaction");
  return [
    {
      action: "create", table: "interaction", id,
      fields: { subject, interactionType, occurredAt, responsiblePerson: owner, scope, sensitivity, ...rowFields, ...textsToKeep(texts) },
    },
    // Each link takes the interaction's date. Its scope and level are not sent: the store sets them from the person and
    // the interaction (RS-03), so a link is never seen by someone the interaction is hidden from.
    ...people.map((entry): ChangeSetWrite => ({
      action: "create", table: "link", id: idOf(`link ${entry.person} ${entry.role}`),
      fields: { person: entry.person, artefact: `interaction:${id}`, linkType: "attendee", role: entry.role, roleSource: roleSourceOf(entry), linkDate: occurredAt!.slice(0, 10) },
    })),
    ...topics.map((topic): ChangeSetWrite => ({ action: "associate", table: "interaction", id, relationship: "topics", targetId: topic })),
  ];
}

/**
 * What capture's confirm decided from the AI suggestions the user accepted (CR-F020-04). F-016's own door never passes it, so
 * every link it writes is `user`.
 */
export interface AiDecisions {
  /** `ai-confirmed` only for a link whose person and role the user accepted unchanged. */
  roleSourceOf: RoleSourceOf;
  /** Written to the interaction only when the caller already knows the user holds the column profile. */
  sentiment?: "positive" | "neutral" | "negative";
}

/** The writes of an interaction that is confirmed as it is made. */
export function confirmedInteractionWrites(
  input: InteractionInput, owner: string, source: SourceAcceptance, sharedIdentity: string | null, idOf: IdOf, now: Date, fromAi?: AiDecisions,
): ChangeSetWrite[] {
  // `confirmedOn` goes in the same write as the status: the store accepts it only then, and never lets it change (RS-46, CR-F031-06).
  const rowFields: RecordFields = {
    status: "confirmed", confirmedOn: now.toISOString(),...acceptedSourceFields(source), ...(sharedIdentity && { sharedIdentity }), ...(fromAi?.sentiment && { sentiment: fromAi.sentiment }),
  };
  return newInteractionWrites(input, owner, rowFields, idOf, fromAi?.roleSourceOf);
}
