// AST-14 of the assistant mock (F-030, CR-F030-01; specs/030-one-click-briefing-pack/contracts/assistant-briefing-lines-port.md,
// "What the mock does"): the answer to a briefing lines request. The mock holds scripted lines for each (subject, user, time
// frame, set of roles) in its seed (`briefingLines` of sys-009, written by the generator from the answer key) and finds them
// by what it receives. It calls no model and no outside address (AST-08); everything it sends was scripted in advance.
//   AST-14a the entry: subjectId, time frame, roles as a set, and the token's user     AST-14b no entry: no event at all
//   AST-14c only citations among the request's candidates, and no line left without one
import { readFileSync } from "node:fs";
import { BRIEFING_REPLY_EVENT } from "../../connectors/assistant/mapping";
import type { Activity } from "./answers";

/**
 * One entry of the assistant seed's `briefingLines` (the F-019 assistant seed schema, `$defs/briefingEntry`). It is written here, not
 * imported from the generator, so no mock names the answer key (SYN-KEY-04); the seed file is what the two share.
 */
export interface BriefingSeedEntry {
  subjectKey: string;
  subjectKind: string;
  subjectId: string;
  userAlias: string;
  timeFrame: string;
  roleIds: string[];
  lines: Array<{ lineType: string; text: string; citations: string[] }>;
}

/** The parts of a request value the matcher and the candidate filter read. */
export interface BriefingRequestIdentity {
  subjectId: string;
  timeFrame: string;
  roleIds: readonly string[];
  candidateSources: ReadonlyArray<{ table: string; id: string }>;
}

/** One line of a reply value, as the contract writes it. */
export interface BriefingReplyLine {
  lineType: string;
  text: string;
  citations: Array<{ table: string; id: string }>;
}

let aliasesByUserId: ReadonlyMap<string, string> | undefined;

/**
 * The persona key the seed uses for a hub user (`fiona-network-engager`), from the pack's static briefing plan, which holds
 * the five test users' ids. A caller who is none of them has no alias, so no entry is found for them (fail closed).
 */
export function briefingAliasOf(userId: string): string | undefined {
  if (!aliasesByUserId) {
    const plan = JSON.parse(readFileSync("data/synthetic/config/briefing-plan.json", "utf8")) as { users: Record<string, string>; calendarUsers: Record<string, { userKey: string; hubUserId: string }> };
    // The five test users, and the two calendar owners, whom a meeting's entries name.
    const owners = Object.values(plan.calendarUsers).map((owner): [string, string] => [owner.hubUserId, owner.userKey]);
    aliasesByUserId = new Map([...Object.entries(plan.users).map(([alias, id]): [string, string] => [id, alias]), ...owners]);
  }
  return aliasesByUserId.get(userId);
}

const sortedText = (values: readonly string[]): string => [...values].sort().join(",");

/** AST-14a: the entry whose subject, time frame, roles (as a set) and user equal the request's; undefined when none does. */
export function findBriefingEntry(entries: readonly BriefingSeedEntry[], request: BriefingRequestIdentity, userAlias: string | undefined): BriefingSeedEntry | undefined {
  if (userAlias === undefined) return undefined;
  return entries.find((entry) => entry.subjectId === request.subjectId && entry.timeFrame === request.timeFrame
    && entry.userAlias === userAlias && sortedText(entry.roleIds) === sortedText(request.roleIds));
}

/** The seed's `table:id` text as the contract's `{table, id}`. */
function citationOf(text: string): { table: string; id: string } {
  const colon = text.indexOf(":");
  return { table: text.slice(0, colon), id: text.slice(colon + 1) };
}

/** AST-14c: the lines with every citation that was not offered removed, and every line left with none removed. */
export function linesAmongCandidates(entry: BriefingSeedEntry, request: BriefingRequestIdentity): BriefingReplyLine[] {
  const offered = new Set(request.candidateSources.map((source) => `${source.table}:${source.id}`));
  return entry.lines
    .map((line) => ({ lineType: line.lineType, text: line.text, citations: line.citations.filter((text) => offered.has(text)).map(citationOf) }))
    .filter((line) => line.citations.length > 0);
}

/** The reply stream's one activity: the `srih.briefingLines` event holding the value. */
export function briefingActivity(conversationId: string, value: unknown): Activity {
  return { id: `${conversationId}-briefing-lines`, type: "event", name: BRIEFING_REPLY_EVENT, value };
}
