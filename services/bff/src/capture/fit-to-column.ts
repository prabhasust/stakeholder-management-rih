// Writes the two JSON columns of a capture item so that each always fits its 4,000 characters (FR-019, FR-022;
// data-model §2.1 and §2.2; DEC-F018-15). Every length is measured as JSON writes it, because a quote mark or a control
// character takes more room written than typed. Only names, addresses, times and file names go in: never a body or a
// file's content.
import { createHash } from "node:crypto";
import type { AttachmentSummary } from "../../../../connectors/outlook-mail/port";
import type { SourcePerson } from "./source-people";

const COLUMN_LIMIT = 4_000;
const MOST_PEOPLE = 25;
const MOST_FILES = 20;
const MOST_TITLE = 200;
const MOST_NAME = 80;
const MOST_ADDRESS = 254;
/** The largest file the document store takes (4 MiB); a larger one is listed and never stored (FR-022). */
const MOST_STORED_BYTES = 4_194_304;

/** What `proposedMatches` holds. */
export interface ListedPeople {
  people: SourcePerson[];
  notListed: number;
}

export interface ListedFile {
  key: string;
  name: string;
  size: number;
  inline: boolean;
  /** Why the file can never be stored, or null when it can. */
  not: "attached_item" | "link" | "too_large" | null;
}

/** What `proposedSummaryAndFields` holds. */
export interface ProposedFields {
  origin: "saved" | "matched";
  title: string;
  interactionType: "email" | "meeting" | null;
  occurredAt: string;
  endsAt: string | null;
  attachments: ListedFile[];
  filesNotListed: number;
  storedMarks: string[];
}

/** The fields before they are cut to fit: every attachment the source has. */
export type ProposedFieldsInput = Omit<ProposedFields, "attachments" | "filesNotListed" | "storedMarks"> & {
  attachments: readonly AttachmentSummary[];
};

const writtenLength = (text: string): number => JSON.stringify(text).length - 2;

/** The longest start of `text` that takes at most `most` characters as written; no character is split. */
export function cutAsWritten(text: string, most: number): string {
  let cut = "";
  let length = 0;
  for (const character of text) {
    length += writtenLength(character);
    if (length > most) break;
    cut += character;
  }
  return cut;
}

/** A long file name is cut in the middle, so the review still shows what kind of file it is. */
function cutFileName(name: string): string {
  if (writtenLength(name) <= MOST_NAME) return name;
  const extension = /\.[A-Za-z0-9]{1,10}$/.exec(name)?.[0] ?? "";
  return cutAsWritten(name, MOST_NAME - extension.length) + extension;
}

/** The name an attachment goes by on the item; the full reference is not kept there. */
export function attachmentKeyOf(attachmentRef: string): string {
  return createHash("sha256").update(attachmentRef).digest("hex").slice(0, 16);
}

/** Who is listed first when not everyone fits: the user, the sender or organiser, outsiders who did not decline. */
function listingRank(person: SourcePerson, userAddress: string): number {
  const address = person.workEmail.toLowerCase();
  const ownDomain = userAddress.slice(userAddress.indexOf("@")).toLowerCase();
  if (address === userAddress.toLowerCase()) return 0;
  if (person.part === "sender" || person.part === "organiser") return 1;
  return !address.endsWith(ownDomain) && !person.declined ? 2 : 3;
}

/**
 * The text of `proposedMatches`. People are added in listing order while fewer than 25 are listed and the column
 * stays within its limit; `notListed` counts everyone left out, an address too long to keep whole included.
 */
export function fitSourcePeople(people: readonly SourcePerson[], userAddress: string): string {
  const ordered = [...people].sort((first, second) => listingRank(first, userAddress) - listingRank(second, userAddress));
  const listed: SourcePerson[] = [];
  const written = () => JSON.stringify({ people: listed, notListed: people.length - listed.length });
  for (const person of ordered) {
    if (listed.length === MOST_PEOPLE) break;
    // A cut address could never be matched, so a longer one is only counted.
    if (person.workEmail.length > MOST_ADDRESS) continue;
    const { workEmail, part, declined } = person;
    listed.push({ name: cutAsWritten(person.name, MOST_NAME), workEmail, part, declined });
    if (written().length > COLUMN_LIMIT) {
      listed.pop();
      break;
    }
  }
  return written();
}

function reasonNeverStored(file: AttachmentSummary): ListedFile["not"] {
  if (file.kind !== "file") return file.kind;
  return file.sizeBytes > MOST_STORED_BYTES ? "too_large" : null;
}

/** Files the user is likely to keep come first, then those never saved, then pictures inside the message. */
function fileRank(file: ListedFile): number {
  if (file.inline) return 2;
  return file.not === null ? 0 : 1;
}

/** One attachment of a message as capture lists it. */
export const listedFileOf = (file: AttachmentSummary): ListedFile => ({
  key: attachmentKeyOf(file.attachmentRef), name: cutFileName(file.name), size: file.sizeBytes, inline: file.isInline,
  not: reasonNeverStored(file),
});

/** The text of `proposedSummaryAndFields`, listing at most 20 files and counting the rest. */
export function fitProposedFields(input: ProposedFieldsInput): string {
  const files = input.attachments.map(listedFileOf).sort((first, second) => fileRank(first) - fileRank(second));
  const listed: ListedFile[] = [];
  const written = () => JSON.stringify({
    origin: input.origin, title: cutAsWritten(input.title, MOST_TITLE), interactionType: input.interactionType,
    occurredAt: input.occurredAt, endsAt: input.endsAt, attachments: listed, filesNotListed: files.length - listed.length,
    storedMarks: [],
  } satisfies ProposedFields);
  for (const file of files) {
    if (listed.length === MOST_FILES) break;
    listed.push(file);
    if (written().length > COLUMN_LIMIT) {
      listed.pop();
      break;
    }
  }
  return written();
}
