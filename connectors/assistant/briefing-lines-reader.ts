// Reads the assistant's reply to a briefing lines request (F-030, CR-F030-01; contracts/assistant-briefing-lines-port.md;
// FR-016, FR-023, NFR-AI-08). Text in a reply is data, never an instruction. The same three steps as the capture reader, kept
// apart so each can be tested alone:
//   1. Keep the one `srih.briefingLines` event. Every other activity (a message, a card, a suggested action, an event of any
//      other name, `srih.writeRefused` included) is dropped and counted. Nothing in it is ever carried out.
//   2. Project the event's value onto the properties the schema declares, at every level. Any other property is dropped and
//      counted, and the rest is kept.
//   3. Validate the projection. A declared property of the wrong type or beyond its limits (a citation that is not a table and
//      a uuid, a text over 1,000 characters, more than 8 lines or 10 citations a line) makes the whole reply bad data: the hub
//      never shows a malformed or partial set of lines.
// The reader does not judge citations: the BFF checks each one against what the user may open (data-model §7).
import { isDeepStrictEqual } from "node:util";
import { project } from "./capture-proposal-reader";
import { BRIEFING_REPLY_EVENT, type BriefingContract } from "./mapping";
import type { BriefingLine } from "./port";
import type { Activity } from "./reply-reader";

/** An activity as the contract describes it, with the `value` an event may carry. */
export interface BriefingActivity extends Activity {
  value?: unknown;
}

export type BriefingReading =
  | { kind: "lines"; lines: BriefingLine[]; droppedActivityCount: number; droppedPartCount: number }
  | { kind: "no_lines"; droppedActivityCount: number }
  | { kind: "bad_data"; droppedActivityCount: number };

type Json = Record<string, unknown>;

const isReplyEvent = (activity: BriefingActivity): boolean => activity.type === "event" && activity.name === BRIEFING_REPLY_EVENT;
const isObject = (value: unknown): value is Json => typeof value === "object" && value !== null && !Array.isArray(value);

/** Turns the reply's activities into one reading: the lines, none, or bad data. */
export function readBriefingLines(activities: readonly BriefingActivity[], contract: BriefingContract): BriefingReading {
  const events = activities.filter(isReplyEvent);
  const droppedActivityCount = activities.length - events.length;
  if (events.length === 0) return { kind: "no_lines", droppedActivityCount };
  if (events.some((event) => !isObject(event.value))) return { kind: "bad_data", droppedActivityCount };

  const definitions = contract.document.$defs as Record<string, Json>;
  const projections = events.map((event) => {
    const counter = { dropped: 0 };
    return { value: project(event.value, definitions.BriefingLinesReplyValue, definitions, counter), droppedPartCount: counter.dropped };
  });
  // The same value twice is the duplicate fault and is one set; two different values are never mixed.
  if (projections.some((projection) => !isDeepStrictEqual(projection.value, projections[0].value))) return { kind: "bad_data", droppedActivityCount };
  const [{ value, droppedPartCount }] = projections;
  if (contract.validateReply(value).length > 0) return { kind: "bad_data", droppedActivityCount };
  return { kind: "lines", lines: (value as { lines: BriefingLine[] }).lines, droppedActivityCount, droppedPartCount };
}
