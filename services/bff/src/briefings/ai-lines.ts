// F-030 (FR-010, FR-012, FR-015, FR-023, FR-037, NFR-AI-04, NFR-AI-06; data-model sections 7, 8, 10 and 11; DEC-F030-03 option A): the AI lines of a
// briefing pack. Two things decide whether they are asked for: the AI switch and the briefing field mode (F-019), read as the signed-in user on
// every request, and the person's create right. Then ONE call is made to CON-11 with record ids only, chosen from what the user may open and from
// what passes the N1 rule. Every line that comes back is kept only if the seven checks of data-model section 7 all hold, in that order. The work
// is done against `AiLineDeps`, so a test can plant any reply and any check result.
import type { AssistantCitation, BriefingLinesReply, BriefingLinesRequest } from "../../../../connectors/assistant/port";
import type { NewAiSuggestionRow } from "../../../../connectors/record-store/port";
import { isNoMoreRestricted } from "../../../../packages/access-model";
import { readAiFieldMode } from "../assistant/ai-controls-routes";
import { readAiSwitch } from "../assistant/ai-switch";
import type { LoggedSource } from "../assistant/ai-query-entry";
import type { AiOutcome, Level } from "../assistant/answer-view";
import type { SourceCheckResult } from "../assistant/source-check";
import { createHash } from "node:crypto";
import { briefingRowOf, MOST_REFERENCE_CHARACTERS, referencesText } from "./ai-log-rows";
import type { PackNotice } from "./briefing-messages";
import type { BriefingDoorCall, BriefingDoorServices } from "./briefing-doors";
import { CAPS, SECTION_IDS, type SectionId } from "./caps";
import type { BuiltLine, SectionLines, Source, SourceTable } from "./pack-types";
import { digestOf } from "./seal";

/** What the two settings say: AI lines are `on` (switch on and mode suggest), `off`, or the settings `unreadable` (the door then answers 503). */
export type AiSetting = "on" | "off" | "unreadable";

/** The switch `ai.enabled` and the mode of `briefing-pack.body`, read as the user. Either one off makes AI off; a failed read is `unreadable`. */
export async function readAiSetting(services: BriefingDoorServices, call: BriefingDoorCall): Promise<AiSetting> {
  const token = services.access.storeTokenFor(call.claims);
  if (token === undefined) return "unreadable";
  const store = services.access.gateway.forUser({ reference: call.claims.oid, token }, call.requestId);
  const [aiSwitch, mode] = [await readAiSwitch(store), await readAiFieldMode(store, "briefing-pack", "body")];
  if (aiSwitch.kind === "unavailable" || mode === "unavailable") return "unreadable";
  return aiSwitch.enabled && mode === "suggest" ? "on" : "off";
}

/**
 * The notice that says why a pack has no AI lines, or none. The role comes first: a person who is never offered AI lines is told so whatever
 * the switch says; then the switch or mode being off. When AI is on the notices come from the call itself (`AiLineResult.notices`).
 */
export function aiNoticesOf(mayCreate: boolean, setting: "on" | "off"): PackNotice[] {
  if (!mayCreate) return ["ai-not-for-role"];
  return setting === "off" ? ["ai-switched-off"] : [];
}

// ---------------------------------------------------------------------------------------------
// The call and its seven checks

/** The tables whose records may be offered to the assistant as sources (data-model section 3, "Which ids are candidates"). */
const CANDIDATE_TABLES: readonly SourceTable[] = ["interaction", "commitment", "risk", "issue", "position-version"];
/** The order candidates are taken in when more than 400 are eligible: the sections of data-model section 3, the same records giving the same list. */
const CANDIDATE_SECTIONS: readonly SectionId[] = ["recent-interactions", "open-commitments", "risks", "current-issues", "approved-positions"];
/** Where an AI line sits, and how many a section holds (data-model sections 3 and 7: AI insights are at most 5). */
const SECTION_OF_TYPE = { "relationship-summary": "relationship-history", insight: "points-to-note" } as const satisfies Record<string, SectionId>;
const MOST_IN_SECTION = { "relationship-history": CAPS.sectionLines["relationship-history"], "points-to-note": 5 } as const;
const MOST_LINE_CHARACTERS = 1000;
const HAS_CONTROL_CHARACTER = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;

export type AskedAssistant =
  | { kind: "reply"; reply: BriefingLinesReply }
  | { kind: "failed"; outcome: "ai_unavailable" | "throttled" | "timeout" | "bad_data" };

/** What the work needs from outside: the assistant, the user's own source check, the logs and the clock. */
export interface AiLineDeps {
  /** The signed-in user's directory id. */
  user: string;
  now: () => Date;
  newId: () => string;
  askAssistant: (request: BriefingLinesRequest) => Promise<AskedAssistant>;
  /** F-019's source check, run as the user. */
  checkSources: (citations: AssistantCitation[]) => Promise<SourceCheckResult>;
  /** One AI query entry (access log and event). False means it could not be written. */
  writeEntry: (entry: { requestId: string; outcome: AiOutcome; sources: LoggedSource[] }) => Promise<boolean>;
  /** The AI Suggestion log rows, all or none, by the log writer. False means they were not written. */
  writeRows: (rows: NewAiSuggestionRow[]) => Promise<boolean>;
}

export interface AiLineInput {
  packId: string;
  subject: { kind: "person" | "organisation" | "issue" | "meeting"; id: string; source: Source };
  inviteeIds?: string[];
  timeFrame: string;
  roleIds: string[];
  /** The sections as the builders made them, already cut to the caps: the candidates are taken from what the pack would show. */
  sections: SectionLines;
}

/** An AI line that passed every check, ready to go into the pack. `lineId` is made once and kept through edit and confirm. */
export interface AiLine { lineId: string; section: SectionId; text: string; type: "relationship-summary" | "insight"; sources: Source[] }

export type AiLineResult =
  | { kind: "log_failed" }
  | { kind: "done"; lines: AiLine[]; notices: PackNotice[] };

const keyOf = (table: string, id: string): string => `${table}:${id.toLowerCase()}`;

/** The first 16 hex characters of SHA-256 over `section | AI | sorted source ids | first 8 of the text digest`: stable for the line's life. */
export function aiLineIdOf(section: SectionId, sourceIds: readonly string[], text: string): string {
  return createHash("sha256").update(`${section}|AI|${[...sourceIds].sort().join(",")}|${digestOf(text).slice(0, 8)}`).digest("hex").slice(0, 16);
}

/** The eligible records in the fixed cut order, each once, and the same set with the N1 rule applied. */
export function candidatesOf(sections: SectionLines, target: Source): { candidates: Source[]; failingN1: Set<string> } {
  const seen = new Map<string, Source>();
  for (const id of [...CANDIDATE_SECTIONS, ...SECTION_IDS]) {
    for (const line of sections[id]) {
      for (const source of line.sources) if (CANDIDATE_TABLES.includes(source.table) && !seen.has(keyOf(source.table, source.id))) seen.set(keyOf(source.table, source.id), source);
    }
  }
  const eligible = [...seen.values()];
  const passes = (source: Source): boolean => isNoMoreRestricted({ scope: source.scope, sensitivity: source.sensitivity }, { scope: target.scope, sensitivity: target.sensitivity });
  return { candidates: eligible.filter(passes).slice(0, CAPS.read.candidateSources), failingN1: new Set(eligible.filter((source) => !passes(source)).map((source) => keyOf(source.table, source.id))) };
}

/** The meeting subject id the assistant is given: a uuid made from the event id, so no calendar id leaves the hub (data-model section 10). */
export type MeetingSubjectId = (eventId: string) => string;

const asCitation = (table: string, id: string): AssistantCitation => ({ kind: "record", record: { table, id } });
/** What an entry names of a source: its id, scope and level. A source with no known level is logged as the most restricted (fail closed). */
const levelOf = (source: Source): LoggedSource => ({ id: source.id, scope: source.scope ?? "hub-wide", sensitivity: (source.sensitivity ?? "restricted") as Level });

/** The assistant's request: ids only, in the shape of CON-11 (data-model section 10). */
export function briefingRequestOf(input: AiLineInput, requestIdentifier: string, candidates: readonly Source[], meetingSubjectId: MeetingSubjectId): BriefingLinesRequest {
  const { subject } = input;
  return {
    requestIdentifier,
    subjectKind: subject.kind,
    subjectId: subject.kind === "meeting" ? meetingSubjectId(subject.id) : subject.id,
    ...(subject.kind === "meeting" ? { inviteeIds: input.inviteeIds ?? [] } : {}),
    timeFrame: input.timeFrame as BriefingLinesRequest["timeFrame"],
    roleIds: input.roleIds,
    candidateSources: candidates.map((source) => ({ table: source.table, id: source.id })),
  };
}

/** The pack's target for the log: the person, organisation or issue; for a meeting, its first matched invitee (an ASSUMPTION; see implementation-notes). */
export function logTargetOf(input: Pick<AiLineInput, "subject">): { table: "person" | "organisation" | "issue"; id: string } {
  const { source } = input.subject;
  return { table: source.table === "organisation" || source.table === "issue" ? source.table : "person", id: source.id };
}

/**
 * One call to CON-11 for the pack, then the seven checks for each line. A refusal of a line never hides the others. The call's own entry is
 * written after the lines are judged (it names the sources of the lines kept); a line dropped for `denied` or as unapproved has its own entry.
 * `log_failed` means an entry or the rows could not be written: the caller answers 503 with nothing shown.
 */
export async function proposeAiLines(deps: AiLineDeps, input: AiLineInput, meetingSubjectId: MeetingSubjectId): Promise<AiLineResult> {
  const target = input.subject.source;
  const { candidates, failingN1 } = candidatesOf(input.sections, target);
  // No candidate means nothing to summarise, and an empty list never goes to the assistant (CON-11).
  if (candidates.length === 0) return { kind: "done", lines: [], notices: [] };
  const byKey = new Map(candidates.map((source) => [keyOf(source.table, source.id), source]));

  const requestId = deps.newId();
  const asked = await deps.askAssistant(briefingRequestOf(input, requestId, candidates, meetingSubjectId));
  if (asked.kind === "failed") {
    // Every assistant fault gives the pack from records and the notice, with no partial AI line (T-FLT-01).
    return (await deps.writeEntry({ requestId, outcome: asked.outcome, sources: [] })) ? { kind: "done", lines: [], notices: ["ai-unavailable"] } : { kind: "log_failed" };
  }

  const kept: AiLine[] = [];
  const notices = new Set<PackNotice>();
  const drawn = new Set<string>([input.subject.source.id]);
  const keptInSection: Record<string, number> = {};
  const lines = asked.reply.kind === "lines" ? asked.reply.lines.slice(0, CAPS.aiLines) : [];

  for (const line of lines) {
    // Check 1: plain text of 1 to 1,000 characters.
    if (line.text.length < 1 || line.text.length > MOST_LINE_CHARACTERS || HAS_CONTROL_CHARACTER.test(line.text)) continue;
    const cited = line.citations;
    if (cited.length < 1 || cited.length > CAPS.citationsPerLine) continue;
    const keys = cited.map((citation) => keyOf(citation.table, citation.id));
    // Check 4 for a cited record that was filtered out for being more restricted: the line goes before any entry, so no log holds that id.
    if (keys.some((key) => failingN1.has(key))) { notices.add("ai-lines-left-out"); continue; }
    // Check 2: every citation is a candidate (so a hub record, never a document or a web page). Only candidate ids are logged.
    const asCandidates = keys.filter((key) => byKey.has(key));
    if (asCandidates.length !== keys.length) {
      const sources = [...new Set(asCandidates)].map((key) => levelOf(byKey.get(key)!));
      if (!(await deps.writeEntry({ requestId: deps.newId(), outcome: "withheld_unapproved_source", sources }))) return { kind: "log_failed" };
      continue;
    }
    const sources = [...new Map(keys.map((key) => [key, byKey.get(key)!])).values()];
    // Check 3: F-019's source check as the user. `denied` drops the whole line, writes the denied entry and so raises the alert.
    const checked = await deps.checkSources(sources.map((source) => asCitation(source.table, source.id)));
    if (checked.kind !== "passed") {
      const outcome: AiOutcome = checked.kind === "denied" ? "denied" : "withheld_unapproved_source";
      if (!(await deps.writeEntry({ requestId: deps.newId(), outcome, sources: sources.map(levelOf) }))) return { kind: "log_failed" };
      continue;
    }
    // Check 4: every source is no more restricted than the target (R-07); read from what the check itself found.
    if (!checked.sources.every((source) => isNoMoreRestricted(source.logged, target))) { notices.add("ai-lines-left-out"); continue; }
    // Check 5: the references fit the log row.
    if (referencesText(sources.map((source) => `${source.table}:${source.id}`)).length > MOST_REFERENCE_CHARACTERS) { notices.add("ai-lines-left-out"); continue; }
    // Check 6: the pack caps still allow the line.
    const section = SECTION_OF_TYPE[line.lineType];
    const added = sources.filter((source) => !drawn.has(source.id)).length;
    if ((keptInSection[section] ?? 0) >= MOST_IN_SECTION[section] || drawn.size + added > CAPS.drawnOn) { notices.add("ai-lines-left-out"); continue; }
    for (const source of sources) drawn.add(source.id);
    keptInSection[section] = (keptInSection[section] ?? 0) + 1;
    kept.push({ lineId: aiLineIdOf(section, sources.map((source) => source.id), line.text), section, text: line.text, type: line.lineType, sources });
  }

  // The call's own entry: lines received and kept, naming the sources of the lines kept (ids only).
  const entrySources = [...new Map(kept.flatMap((line) => line.sources).map((source) => [source.id, levelOf(source)])).values()];
  if (!(await deps.writeEntry({ requestId, outcome: "proposed", sources: entrySources }))) return { kind: "log_failed" };

  // Check 7: the log row of each line. A line whose row cannot be written is not shown, and nothing is (all or none).
  const rows = kept.map((line) => briefingRowOf({
    packId: input.packId, lineId: line.lineId, action: "proposed", sequence: "0", target: logTargetOf(input),
    references: line.sources.map((source) => `${source.table}:${source.id}`), user: deps.user, time: deps.now().toISOString(),
  }));
  if (rows.length > 0 && !(await deps.writeRows(rows))) return { kind: "done", lines: [], notices: ["ai-unavailable"] };
  return { kind: "done", lines: kept, notices: [...notices] };
}

// ---------------------------------------------------------------------------------------------
// Putting AI lines into the sections

/** An AI line as a builder's line: it cites its sources like any line, and it carries its place in the confirm steps. */
export function builtLineOf(line: Pick<AiLine, "lineId" | "text" | "type" | "sources">, state: "ai-draft" | "ai-edited" | "ai-confirmed", digest?: string): BuiltLine {
  return { templateId: "AI", lineId: line.lineId, text: line.text, sources: line.sources, ai: { type: line.type, state, ...(digest === undefined ? {} : { digest }) } };
}

/**
 * The sections with the AI lines in them. A relationship summary replaces the lines made from records in relationship history (FR-037 keeps
 * them only when no summary survives); an insight comes last in points to note, after at most 19 lines from records.
 */
export function withAiLines(sections: SectionLines, lines: readonly BuiltLine[], heldSummary: boolean = lines.some((line) => line.ai?.type === "relationship-summary")): SectionLines {
  const summaries = lines.filter((line) => line.ai?.type === "relationship-summary");
  const insights = lines.filter((line) => line.ai?.type === "insight");
  return {
    ...sections,
    "relationship-history": heldSummary ? summaries : sections["relationship-history"],
    "points-to-note": [...sections["points-to-note"].slice(0, CAPS.sectionLines["points-to-note"] - (insights.length > 0 ? MOST_IN_SECTION["points-to-note"] : 0)), ...insights],
  };
}
