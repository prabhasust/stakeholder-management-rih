// Reads the assistant's reply stream (connector specification §7; contracts/assistant-copilot-studio.openapi.yaml,
// ActivityStream and Activity; FR-021, FR-022, ADR-F019-05).
// Two steps, kept apart so each can be tested alone:
//   1. parseActivityStream: the whole server-sent event stream is read and every activity checked against the
//      contract. Anything that does not parse, has no end event, or does not fit is bad data: nothing partial is used.
//   2. readReply: only three kinds of activity are kept, a message and the events `srih.writeRefused` and
//      `srih.declined` (precedence: write refusal, then decline, then message, then no message). Every other one
//      (an invoke, another event, a card, a type the contract does not name) is dropped and only counted. Nothing in
//      a reply is ever acted on: its text is data, never an instruction (FR-022).
import type { OpenApiContract } from "../shared/openapi-contract";
import { ANSWER_MAX_CHARACTERS, CITATION_MAX_COUNT, type AssistantCitation, type AssistantReply } from "./port";

/** One activity as the contract describes it. Only these fields are read; any other is ignored. */
export interface Activity {
  id?: string;
  type: string;
  name?: string;
  text?: string;
  entities?: Array<{ "@type": string; appearance?: { name?: string; url?: string } }>;
  attachments?: unknown[];
}

export type ParsedStream = { kind: "activities"; activities: Activity[] } | { kind: "bad_data" };

/** The event that tells the hub the assistant refused a change (ADR-F019-05). */
export const WRITE_REFUSED_EVENT = "srih.writeRefused";
/** The event that tells the hub the assistant declined an off-topic question or an opinion about a person (CR-F028-02). */
export const DECLINED_EVENT = "srih.declined";

/** Splits the stream into events, checks each activity against the contract and requires the end event. */
export function parseActivityStream(body: string, contract: OpenApiContract): ParsedStream {
  const activities: Activity[] = [];
  let ended = false;
  for (const block of body.replace(/\r\n/g, "\n").split("\n\n")) {
    if (block.trim() === "") continue;
    // Nothing may follow the end event.
    if (ended) return { kind: "bad_data" };
    const lines = block.split("\n");
    const eventName = lines.find((line) => line.startsWith("event:"))?.slice("event:".length).trim();
    const data = lines.filter((line) => line.startsWith("data:")).map((line) => line.slice("data:".length).trimStart()).join("\n");
    if (eventName === "end") {
      ended = true;
      continue;
    }
    if (eventName !== "activity") return { kind: "bad_data" };
    let activity: unknown;
    try {
      activity = JSON.parse(data);
    } catch {
      return { kind: "bad_data" };
    }
    if (contract.validate("Activity", activity).length > 0) return { kind: "bad_data" };
    activities.push(activity as Activity);
  }
  return ended ? { kind: "activities", activities } : { kind: "bad_data" };
}

export interface ReplyReading {
  /** `undefined` when the kept messages together break the port's limits: the caller treats that as bad data. */
  reply: AssistantReply | undefined;
  /** How many activities were dropped, for the payload-free diagnostic. */
  droppedActivityCount: number;
}

/**
 * Turns the activities into the port's reply. The write refusal wins over any message (ASSUMPTION,
 * implementation-notes.md: the hub never shows text beside a refused change). Messages are de-duplicated by their id,
 * or by identical text and citations; their texts are joined with a blank line; their citations are mapped and listed
 * once each (T-ASK-04).
 */
export function readReply(activities: readonly Activity[], mapCitation: (url: string) => AssistantCitation): ReplyReading {
  let droppedActivityCount = 0;
  let writeRefused = false;
  let declined = false;
  const messages: Activity[] = [];
  const seen = new Set<string>();
  for (const activity of activities) {
    if (activity.type === "event" && activity.name === WRITE_REFUSED_EVENT) {
      writeRefused = true;
    } else if (activity.type === "event" && activity.name === DECLINED_EVENT) {
      // The event twice is still one decline: only a flag is kept.
      declined = true;
    } else if (activity.type === "message" && !isCardOnly(activity)) {
      const key = activity.id ?? JSON.stringify([activity.text ?? "", citationUrlsOf(activity)]);
      if (!seen.has(key)) messages.push(activity);
      seen.add(key);
    } else {
      droppedActivityCount += 1;
    }
  }
  if (writeRefused) return { reply: { kind: "write_refused" }, droppedActivityCount };
  // A decline carries no text: any message beside it is dropped and never passed on (the hub words what the person sees).
  if (declined) return { reply: { kind: "declined" }, droppedActivityCount };
  if (messages.length === 0) return { reply: { kind: "no_message" }, droppedActivityCount };

  const answerText = messages.map((activity) => activity.text ?? "").filter((text) => text !== "").join("\n\n");
  const citations = uniqueCitations(messages.flatMap(citationUrlsOf).map(mapCitation));
  if (answerText.length > ANSWER_MAX_CHARACTERS || citations.length > CITATION_MAX_COUNT) return { reply: undefined, droppedActivityCount };
  return { reply: { kind: "message", answerText, citations }, droppedActivityCount };
}

/** A message with no text that only carries attachments is a card: it is dropped, never acted on. */
function isCardOnly(activity: Activity): boolean {
  return (activity.text ?? "") === "" && (activity.attachments?.length ?? 0) > 0;
}

/** The address of each cited source: an entity that carries an address (`appearance.url`) [Confirm the vendor's shape]. */
function citationUrlsOf(activity: Activity): string[] {
  return (activity.entities ?? []).map((entity) => entity.appearance?.url).filter((url): url is string => typeof url === "string");
}

/** Each citation once. One `unknown` is enough for the BFF to withhold the answer (SCK-01). */
function uniqueCitations(citations: readonly AssistantCitation[]): AssistantCitation[] {
  const byKey = new Map(citations.map((citation) => [JSON.stringify(citation), citation]));
  return [...byKey.values()];
}
