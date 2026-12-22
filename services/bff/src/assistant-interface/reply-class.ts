// The reply class of the assistant interface (data-model section 4, RCL-01 to RCL-09; FR-007).
// A pure function: it reads facts the hub has just read as the asking user, and gives the class of the whole reply. Only the
// classes `general` and `sensitive` are sent to the other assistant; every other class gives the fixed "ask in the hub" reply.
// The class starts at `general` and each rule can only raise it, never lower it. Anything missing or not recognised gives
// `restricted` (RCL-09), so a gap in what was read can never let a reply through.
import { textNamesAny, type NameList } from "./name-check";

export type { NameList } from "./name-check";

/** Lowest to highest (data-model section 4). `security` is ranked for completeness; no rule here gives it. */
export type ReplyClass = "general" | "sensitive" | "general-personal" | "opinion" | "security" | "restricted";
const RANK: readonly ReplyClass[] = ["general", "sensitive", "general-personal", "opinion", "security", "restricted"];

/** What the source check read about one source as the user. Any field can be missing; a missing one is `restricted`. */
export interface SourceFacts {
  kind?: string;
  table?: string;
  scope?: string;
  sensitivity?: string;
  title?: string;
}

export interface ReplyFacts {
  answerText: string;
  sources: readonly SourceFacts[];
  /** The names of the people the user may open (name-check.ts), or that they could not be read. */
  names: NameList;
}

const SENSITIVITY_CLASS: Readonly<Record<string, ReplyClass>> = { general: "general", sensitive: "sensitive", restricted: "restricted" };
// RCL-02: the ring-fenced scope, and a record that spans it.
const RING_FENCED_SCOPES: readonly string[] = ["retail-facing", "network-and-retail-facing"];
const KNOWN_SCOPES: readonly string[] = ["network", "hub-wide", ...RING_FENCED_SCOPES];
// RCL-03 to RCL-06, by canonical table.
const PERSONAL_TABLES: readonly string[] = ["interaction", "person", "link", "relationship-assignment"];
const OPINION_TABLES: readonly string[] = ["assessment"];
const AT_LEAST_SENSITIVE_TABLES: readonly string[] = ["issue", "position", "position-version", "risk"];
// A record of the `document` table (the hub's own document record) is judged by its own labels too: it is RCL-06's "document".
const OWN_SENSITIVITY_TABLES: readonly string[] = ["organisation", "commitment", "document"];

const higher = (first: ReplyClass, second: ReplyClass): ReplyClass => (RANK.indexOf(first) >= RANK.indexOf(second) ? first : second);

/** RCL-01 to RCL-07 and RCL-09 for one source. */
function classOfSource(source: SourceFacts): ReplyClass {
  // RCL-09: a sensitivity or scope that is missing, or not one of the known values, fails closed.
  const own = source.sensitivity === undefined ? undefined : SENSITIVITY_CLASS[source.sensitivity];
  if (own === undefined || source.scope === undefined || !KNOWN_SCOPES.includes(source.scope)) return "restricted";
  // RCL-01, RCL-02
  const fromLabels = RING_FENCED_SCOPES.includes(source.scope) ? higher(own, "restricted") : own;
  // RCL-06: a document is judged by its own sensitivity alone. It has a kind and no table.
  if (source.kind === "document") return fromLabels;
  // RCL-07: a kind other than record or document, or a record with no known table.
  if (source.kind !== "record" || source.table === undefined) return "restricted";
  if (PERSONAL_TABLES.includes(source.table)) return higher(fromLabels, "general-personal"); // RCL-03
  if (OPINION_TABLES.includes(source.table)) return higher(fromLabels, "opinion"); // RCL-04
  if (AT_LEAST_SENSITIVE_TABLES.includes(source.table)) return higher(fromLabels, "sensitive"); // RCL-05
  if (OWN_SENSITIVITY_TABLES.includes(source.table)) return fromLabels; // RCL-06
  return "restricted"; // RCL-07
}

/** The class of a whole reply. */
export function classOfReply(facts: ReplyFacts): ReplyClass {
  // RCL-09: no facts, or a name list that could not be read, means the reply cannot be judged, so it is not sent.
  if (facts.sources.length === 0 || facts.names.kind === "unavailable") return "restricted";
  const fromSources = facts.sources.reduce<ReplyClass>((highest, source) => higher(highest, classOfSource(source)), "general");
  // RCL-08: a name of a person the user may open, in the answer text or in any source title.
  const { names } = facts.names;
  const texts = [facts.answerText, ...facts.sources.map((source) => source.title ?? "")];
  const namesAPerson = texts.some((text) => textNamesAny(text, names));
  return namesAPerson ? higher(fromSources, "general-personal") : fromSources;
}

/** Only these two classes are sent to the other assistant (FR-007). */
export const isDeliverableClass = (replyClass: ReplyClass): boolean => replyClass === "general" || replyClass === "sensitive";
