// Reads the assistant's reply to a capture proposal request (F-020; contracts/assistant-capture-proposal-port.md; FR-026,
// FR-029, NFR-AI-08). Text in a reply is data, never an instruction. Three steps, kept apart so each can be tested alone:
//   1. Keep the one `srih.captureProposal` event. Every other activity (a message, a card, a suggested action, an event of
//      any other name, `srih.writeRefused` included) is dropped and counted. Nothing in it is ever carried out.
//   2. Project the event's value onto the properties the schema declares, at every level. Any other property (an action, a
//      write or tool request, a link, an instruction, an extra field) is dropped and counted, and the rest is kept.
//   3. Validate the projection. A declared property of the wrong type or beyond its limits makes the whole reply bad data:
//      the hub never shows a malformed or partial proposal.
import { isDeepStrictEqual } from "node:util";
import { CAPTURE_PROPOSAL_EVENT, type CaptureContract } from "./mapping";
import type { CaptureProposalValue } from "./port";
import type { Activity } from "./reply-reader";

/** An activity as the contract describes it, with the `value` an event may carry. */
export interface CaptureActivity extends Activity {
  value?: unknown;
}

export type CaptureReading =
  | { kind: "proposal"; value: CaptureProposalValue; droppedActivityCount: number; droppedPartCount: number }
  | { kind: "no_proposal"; droppedActivityCount: number }
  | { kind: "bad_data"; droppedActivityCount: number };

type Json = Record<string, unknown>;

const isProposalEvent = (activity: CaptureActivity): boolean => activity.type === "event" && activity.name === CAPTURE_PROPOSAL_EVENT;
const isObject = (value: unknown): value is Json => typeof value === "object" && value !== null && !Array.isArray(value);

/** Turns the reply's activities into one reading: a proposal, none, or bad data. */
export function readCaptureProposal(activities: readonly CaptureActivity[], contract: CaptureContract): CaptureReading {
  const events = activities.filter(isProposalEvent);
  const droppedActivityCount = activities.length - events.length;
  if (events.length === 0) return { kind: "no_proposal", droppedActivityCount };
  if (events.some((event) => !isObject(event.value))) return { kind: "bad_data", droppedActivityCount };

  const projections = events.map((event) => projectReplyValue(event.value as Json, contract));
  // The same value twice is the duplicate fault and is one proposal; two different values are never mixed (FR-026).
  if (projections.some((projection) => !isDeepStrictEqual(projection.value, projections[0].value))) return { kind: "bad_data", droppedActivityCount };
  const [{ value, droppedPartCount }] = projections;
  if (contract.validateReply(value).length > 0) return { kind: "bad_data", droppedActivityCount };
  return { kind: "proposal", value: value as CaptureProposalValue, droppedActivityCount, droppedPartCount };
}

function projectReplyValue(value: Json, contract: CaptureContract): { value: unknown; droppedPartCount: number } {
  const definitions = contract.document.$defs as Record<string, Json>;
  const counter = { dropped: 0 };
  const projected = project(value, definitions.CaptureProposalReplyValue, definitions, counter);
  return { value: projected, droppedPartCount: counter.dropped };
}

/** Follows a `$ref` to a definition of the schema file; any other schema is returned as it is. */
function resolved(schema: Json, definitions: Record<string, Json>): Json {
  return typeof schema.$ref === "string" ? { ...definitions[schema.$ref.replace("#/$defs/", "")], ...schema } : schema;
}

/**
 * Keeps, at every level, only the properties the schema declares. A property the schema does not declare is dropped
 * with everything inside it and counted once. A value of the wrong shape is left as it is: step 3 refuses it.
 */
export function project(value: unknown, schema: Json, definitions: Record<string, Json>, counter: { dropped: number }): unknown {
  const node = resolved(schema, definitions);
  if (isObject(node.properties) && isObject(value)) {
    const declared = node.properties as Record<string, Json>;
    const kept: Json = {};
    for (const [name, inner] of Object.entries(value)) {
      if (declared[name] === undefined) counter.dropped += 1;
      else kept[name] = project(inner, declared[name], definitions, counter);
    }
    return kept;
  }
  if (isObject(node.items) && Array.isArray(value)) return value.map((item) => project(item, node.items as Json, definitions, counter));
  return value;
}
