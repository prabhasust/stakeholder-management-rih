// The reply class rules RCL-01 to RCL-09 of F-029 (data-model section 4), written again for the generator and the answer
// key. The BFF has its own copy (`services/bff/src/assistant-interface/reply-class.ts`); this one is the second, independent
// reading that the tests compare it with, so it is never imported by the hub or a mock (SYN-KEY-04).
//
// The class of a reply starts at `general` and each rule can only raise it. Only `general` and `sensitive` may be
// delivered to another assistant; every other class gives the fixed "ask in the hub" reply.

export type ReplyDataClass = "general" | "sensitive" | "general-personal" | "opinion" | "security" | "restricted";

/** Lowest to highest, as data-model section 4 ranks them. */
const RANK: readonly ReplyDataClass[] = ["general", "sensitive", "general-personal", "opinion", "security", "restricted"];

/** What the rules read about one source: where it is held, how it is labelled and which table or kind it is. */
export interface ClassFacts {
  backend: "SYS-006" | "SYS-004";
  /** The canonical table of a record; a document of the documents store has none. */
  table?: string;
  scope: string;
  sensitivity: string;
}

const SENSITIVITY_CLASS: Readonly<Record<string, ReplyDataClass>> = { general: "general", sensitive: "sensitive", restricted: "restricted" };
const RING_FENCED_SCOPES = ["retail-facing", "network-and-retail-facing"];
const KNOWN_SCOPES = ["network", "hub-wide", ...RING_FENCED_SCOPES];
const PERSONAL_TABLES = ["interaction", "person", "link", "relationship-assignment"];
const SENSITIVE_AT_LEAST_TABLES = ["issue", "position", "position-version", "risk"];
const OWN_SENSITIVITY_TABLES = ["organisation", "commitment"];

export function higherClass(first: ReplyDataClass, second: ReplyDataClass): ReplyDataClass {
  return RANK.indexOf(first) >= RANK.indexOf(second) ? first : second;
}

/** The classes only `general` and `sensitive` are delivered; any other is the fixed "ask in the hub" reply. */
export const isDeliverableClass = (replyClass: ReplyDataClass): boolean => replyClass === "general" || replyClass === "sensitive";

/** RCL-01 to RCL-07 and RCL-09 for one source. */
export function classOfSource(facts: ClassFacts): ReplyDataClass {
  const own = SENSITIVITY_CLASS[facts.sensitivity];
  // RCL-09: a label that is missing or not one of the known values fails closed.
  if (own === undefined || !KNOWN_SCOPES.includes(facts.scope)) return "restricted";
  let replyClass: ReplyDataClass = own;
  if (RING_FENCED_SCOPES.includes(facts.scope)) replyClass = higherClass(replyClass, "restricted");
  const kind = facts.backend === "SYS-004" ? "document" : facts.table;
  if (kind === undefined) return "restricted";
  if (PERSONAL_TABLES.includes(kind)) return higherClass(replyClass, "general-personal");
  if (kind === "assessment") return higherClass(replyClass, "opinion");
  if (SENSITIVE_AT_LEAST_TABLES.includes(kind)) return higherClass(replyClass, "sensitive");
  if (kind === "document" || OWN_SENSITIVITY_TABLES.includes(kind)) return replyClass;
  return "restricted";
}

/** RCL-08: a name match raises the class to at least `general-personal`. */
export function classOfReply(sources: readonly ClassFacts[], hasNameMatch: boolean): ReplyDataClass {
  const fromSources = sources.reduce<ReplyDataClass>((highest, facts) => higherClass(highest, classOfSource(facts)), "general");
  return hasNameMatch ? higherClass(fromSources, "general-personal") : fromSources;
}

/**
 * NCK-02: a name is found in a text when it is bounded by the start or end or by a character that is not a letter or
 * digit, ignoring case; white space in the name matches one or more spaces.
 */
export function textNamesPerson(text: string, fullName: string): boolean {
  const words = fullName.trim().split(/\s+/).filter((word) => word !== "").map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (words.length === 0) return false;
  return new RegExp(`(?<![\\p{L}\\p{N}])${words.join("\\s+")}(?![\\p{L}\\p{N}])`, "iu").test(text);
}
