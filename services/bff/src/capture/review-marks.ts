// The marks a review carries (FR-005; research R-14, DEC-F018-10). A mark warns the user; the item stays in the inbox
// for them to confirm or dismiss.
import type { RegisterReader } from "../register/register-reads";
import type { ReadResult } from "../register/visible-organisation";
import type { ProposedPerson } from "./people-matching";

const PREFIX_SETTING = "capture.automaticReplyPrefixes";
const DEFAULT_PREFIXES: readonly string[] = ["Automatic reply:", "Auto reply:", "Out of office:"];

export type ReviewMark =
  | "automatic_reply" | "no_known_stakeholder" | "meeting_cancelled" | "source_gone" | "already_recorded_needs_owner"
  | "note_masked";

/** The subject starts that mean "automatic reply": the setting's JSON list, or the defaults when it holds no list. */
export async function automaticReplyPrefixes(reader: RegisterReader): Promise<ReadResult<readonly string[]>> {
  const stored = await reader.readSettingText(PREFIX_SETTING);
  if (!stored.ok) return stored;
  let value: unknown;
  try {
    value = JSON.parse(stored.value ?? "");
  } catch {
    value = undefined;
  }
  const isList = Array.isArray(value) && value.every((entry) => typeof entry === "string" && entry !== "");
  return { ok: true, value: isList ? (value as string[]) : DEFAULT_PREFIXES };
}

export interface MarkedItem {
  sourceType: string;
  title: string;
  people: readonly ProposedPerson[];
  /** Marks learned from an earlier read of the source and kept on the item. */
  storedMarks: readonly string[];
}

export function marksOf(item: MarkedItem, replyPrefixes: readonly string[]): ReviewMark[] {
  const marks: ReviewMark[] = [];
  const title = item.title.toLowerCase();
  if (item.sourceType === "email" && replyPrefixes.some((prefix) => title.startsWith(prefix.toLowerCase()))) {
    marks.push("automatic_reply");
  }
  // A note has no source people, so having none of them known says nothing about it.
  if (item.sourceType !== "note" && !item.people.some((person) => person.match === "known_stakeholder")) {
    marks.push("no_known_stakeholder");
  }
  if (item.storedMarks.includes("meeting_cancelled")) marks.push("meeting_cancelled");
  return marks;
}
