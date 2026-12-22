// T018 (T-AI-01 to T-AI-05, T-AI-07, T-FLT-01, caps of data-model section 7; FR-010, FR-012, FR-015, FR-037, NFR-AI-04, NFR-AI-06): the seven
// checks of a briefing AI line, run against planted assistant replies and planted source-check results, so every refusal is seen on its own.
// The started system is used in tests/integration/briefing-ai-lines.test.ts; this file proves each rule without any store.
import { describe, expect, it } from "vitest";
import type { BriefingLinesReply, BriefingLinesRequest } from "../../../connectors/assistant/port";
import type { NewAiSuggestionRow } from "../../../connectors/record-store/port";
import type { SourceCheckResult } from "../../../services/bff/src/assistant/source-check";
import type { AiOutcome } from "../../../services/bff/src/assistant/answer-view";
import { briefingRowOf, briefingRowIdOf, MOST_REFERENCE_CHARACTERS } from "../../../services/bff/src/briefings/ai-log-rows";
import { builtLineOf, candidatesOf, proposeAiLines, withAiLines, type AiLineDeps, type AiLineInput, type AskedAssistant } from "../../../services/bff/src/briefings/ai-lines";
import { SECTION_IDS } from "../../../services/bff/src/briefings/caps";
import type { BuiltLine, SectionLines, Source } from "../../../services/bff/src/briefings/pack-types";

const SUBJECT = "11111111-0000-4000-8000-000000000001";
const PACK = "22222222-0000-4000-8000-000000000002";
const id = (n: number): string => `33333333-0000-4000-8000-${String(n).padStart(12, "0")}`;
const source = (n: number, sensitivity = "general", table: Source["table"] = "interaction"): Source => ({ table, id: id(n), title: `Title ${n}`, sensitivity, scope: "network" });
const subjectSource: Source = { table: "person", id: SUBJECT, title: "Subject", sensitivity: "general", scope: "network" };
const lineOf = (sources: Source[], templateId = "INTERACTION"): BuiltLine => ({ templateId, text: "From records", sources });
const emptySections = (): SectionLines => Object.fromEntries(SECTION_IDS.map((section) => [section, [] as BuiltLine[]])) as SectionLines;
const sectionsWith = (...sources: Source[]): SectionLines => ({ ...emptySections(), "recent-interactions": sources.map((one) => lineOf([one])) });
const inputOf = (sections: SectionLines, over: Partial<AiLineInput> = {}): AiLineInput => ({
  packId: PACK, subject: { kind: "person", id: SUBJECT, source: subjectSource }, timeFrame: "last-6-months", roleIds: [], sections, ...over,
});
const cite = (...sources: Source[]) => sources.map((one) => ({ table: one.table, id: one.id }));
const summary = (text: string, ...sources: Source[]) => ({ lineType: "relationship-summary" as const, text, citations: cite(...sources) });
const insight = (text: string, ...sources: Source[]) => ({ lineType: "insight" as const, text, citations: cite(...sources) });
/** A planted line as the assistant could send it, including a citation of a table the hub does not hold: the pipeline must drop that one. */
interface PlantedLine { lineType: "relationship-summary" | "insight"; text: string; citations: Array<{ table: string; id: string }> }
const linesReply = (...lines: PlantedLine[]): AskedAssistant => ({ kind: "reply", reply: { kind: "lines", lines: lines as never, droppedActivityCount: 0, droppedPartCount: 0 } });

interface Entry { requestId: string; outcome: AiOutcome; sources: Array<{ id: string }> }

/** Deps with every connection planted. `checked` decides what the user's own source check says; by default every source passes. */
function plant(reply: AskedAssistant, options: { check?: (ids: string[]) => SourceCheckResult["kind"]; rowsWritten?: boolean; entryWritten?: boolean } = {}) {
  const requests: BriefingLinesRequest[] = [];
  const entries: Entry[] = [];
  const rows: NewAiSuggestionRow[][] = [];
  let next = 100;
  const deps: AiLineDeps = {
    user: "44444444-0000-4000-8000-000000000004", now: () => new Date("2026-12-01T00:00:00.000Z"), newId: () => id(next++),
    askAssistant: async (request) => { requests.push(request); return reply; },
    checkSources: async (citations) => {
      const ids = citations.map((citation) => (citation.kind === "record" ? citation.record.id : ""));
      const kind = options.check?.(ids) ?? "passed";
      if (kind !== "passed") return { kind };
      return {
        kind: "passed",
        sources: citations.map((citation) => {
          const record = citation.kind === "record" ? citation.record : { table: "", id: "" };
          return { shown: { kind: "record" as const, table: record.table, recordId: record.id, title: "t", link: "/" }, logged: { id: record.id, scope: "network", sensitivity: "general" as const } };
        }),
      };
    },
    writeEntry: async (entry) => { entries.push(entry); return options.entryWritten !== false; },
    writeRows: async (written) => { rows.push(written); return options.rowsWritten !== false; },
  };
  return { deps, requests, entries, rows };
}

const meetingId = (eventId: string) => `00000000-0000-4000-8000-${eventId.length.toString().padStart(12, "0")}`;
const run = (planted: ReturnType<typeof plant>, input: AiLineInput) => proposeAiLines(planted.deps, input, meetingId);

describe("T-AI-01 an AI line is a draft with at least one citation", () => {
  it("keeps a line whose every source passes, as a draft in its own section, and logs one row that holds references and no words", async () => {
    const [a, b] = [source(1), source(2)];
    const planted = plant(linesReply(summary("Two contacts are on record.", a, b)));
    const result = await run(planted, inputOf(sectionsWith(a, b)));
    expect(result.kind).toBe("done");
    if (result.kind !== "done") return;
    expect(result.lines).toHaveLength(1);
    expect(result.lines[0]).toMatchObject({ section: "relationship-history", type: "relationship-summary", text: "Two contacts are on record." });
    expect(result.lines[0].sources.map((one) => one.id)).toEqual([a.id, b.id]);
    expect(result.notices).toEqual([]);
    // One proposal row: the subject as target, the briefing field, no value, no action, references only.
    expect(planted.rows).toHaveLength(1);
    expect(planted.rows[0]).toHaveLength(1);
    const row = planted.rows[0][0];
    expect(row).toMatchObject({ targetRecord: `person:${SUBJECT}`, field: "briefing-pack.body", suggestedValue: "", sources: `interaction:${a.id};interaction:${b.id}` });
    expect("action" in row).toBe(false);
    expect(JSON.stringify(row)).not.toContain("Two contacts");
  });

  it("an insight goes to points to note, last, after at most 19 lines from records", () => {
    const records = Array.from({ length: 24 }, (_, n) => lineOf([source(n + 1)], `P${n}`));
    const ai = builtLineOf({ lineId: "ab".repeat(8), text: "Note.", type: "insight", sources: [source(99)] }, "ai-draft");
    const merged = withAiLines({ ...emptySections(), "points-to-note": records }, [ai]);
    expect(merged["points-to-note"]).toHaveLength(20);
    expect(merged["points-to-note"].at(-1)).toBe(ai);
  });

  it("a relationship summary replaces the history lines from records; with none, the records lines stay (FR-037)", () => {
    const fromRecords = [lineOf([source(1)], "HISTORY-FIRST")];
    const ai = builtLineOf({ lineId: "cd".repeat(8), text: "Summary.", type: "relationship-summary", sources: [source(1)] }, "ai-draft");
    expect(withAiLines({ ...emptySections(), "relationship-history": fromRecords }, [ai])["relationship-history"]).toEqual([ai]);
    expect(withAiLines({ ...emptySections(), "relationship-history": fromRecords }, [])["relationship-history"]).toEqual(fromRecords);
  });
});

describe("T-AI-02 a source the user may not open drops the whole line, with the denied entry that raises the alert", () => {
  it("one allowed and one hidden record: no line, an entry `denied`, no row", async () => {
    const [allowed, hidden] = [source(1), source(2)];
    const planted = plant(linesReply(summary("Mixed.", allowed, hidden)), { check: (ids) => (ids.includes(hidden.id) ? "denied" : "passed") });
    const result = await run(planted, inputOf(sectionsWith(allowed, hidden)));
    expect(result).toMatchObject({ kind: "done", lines: [] });
    expect(planted.entries.map((entry) => entry.outcome)).toEqual(["denied", "proposed"]);
    expect(planted.rows).toEqual([]);
  });
});

describe("T-AI-03 a document, a non-hub source or a non-candidate id is withheld as unapproved, with no alert", () => {
  it.each([
    ["a record that was never offered", { table: "interaction", id: id(900) }],
    ["a document", { table: "document", id: id(901) }],
    ["a web page standing in for a record", { table: "https://example.invalid/page", id: "x" }],
  ])("%s", async (_name, citation) => {
    const known = source(1);
    const planted = plant(linesReply({ lineType: "insight", text: "Unapproved.", citations: [{ table: known.table, id: known.id }, citation] }));
    const result = await run(planted, inputOf(sectionsWith(known)));
    expect(result).toMatchObject({ kind: "done", lines: [] });
    const dropped = planted.entries.find((entry) => entry.outcome === "withheld_unapproved_source");
    expect(dropped).toBeDefined();
    // Only an id the hub itself offered is ever logged: the cited stranger is in no entry.
    expect(JSON.stringify(planted.entries)).not.toContain(citation.id);
    expect(planted.entries.some((entry) => entry.outcome === "denied")).toBe(false);
    expect(planted.rows).toEqual([]);
  });

  it("a source the user's own check finds unapproved (a draft, an archived record) is dropped the same way", async () => {
    const one = source(1);
    const planted = plant(linesReply(summary("Draft.", one)), { check: () => "unapproved" });
    expect(await run(planted, inputOf(sectionsWith(one)))).toMatchObject({ lines: [] });
    expect(planted.entries.map((entry) => entry.outcome)).toEqual(["withheld_unapproved_source", "proposed"]);
  });
});

describe("T-AI-04 a line with no citation is never shown, and the text rules hold", () => {
  it("no citation, text too long, an empty text and a control character are each dropped", async () => {
    const one = source(1);
    const planted = plant(linesReply(
      { lineType: "insight", text: "No source.", citations: [] },
      summary("x".repeat(1001), one),
      summary("", one),
      summary("Bell\u0007here.", one),
      summary("Fine.", one),
    ));
    const result = await run(planted, inputOf(sectionsWith(one)));
    expect(result.kind === "done" && result.lines.map((line) => line.text)).toEqual(["Fine."]);
  });

  it("a line may cite at most 10 records", async () => {
    const many = Array.from({ length: 11 }, (_, n) => source(n + 1));
    const planted = plant(linesReply(summary("Too many.", ...many)));
    expect(await run(planted, inputOf(sectionsWith(...many)))).toMatchObject({ lines: [] });
  });
});

describe("T-AI-05 the N1 rule: no entry of any kind holds an id more restricted than the subject", () => {
  it("a candidate more restricted than the subject is never offered, and a line that cites it is dropped with the notice and no entry", async () => {
    const [open, restricted] = [source(1), source(2, "sensitive")];
    const planted = plant(linesReply(summary("Cites a sensitive one.", open, restricted), summary("Clean.", open)));
    const result = await run(planted, inputOf(sectionsWith(open, restricted)));
    // The request offered only the record that passes N1.
    expect(planted.requests[0].candidateSources).toEqual([{ table: "interaction", id: open.id }]);
    expect(result.kind === "done" && result.lines.map((line) => line.text)).toEqual(["Clean."]);
    expect(result.kind === "done" && result.notices).toEqual(["ai-lines-left-out"]);
    expect(JSON.stringify(planted.entries)).not.toContain(restricted.id);
    expect(JSON.stringify(planted.rows)).not.toContain(restricted.id);
  });

  it("when every candidate fails N1 nothing is sent to the assistant at all", async () => {
    const planted = plant(linesReply(summary("Never asked.", source(1))));
    expect(await run(planted, inputOf(sectionsWith(source(1, "sensitive"))))).toEqual({ kind: "done", lines: [], notices: [] });
    expect(planted.requests).toEqual([]);
    expect(planted.entries).toEqual([]);
  });

  it("a source the check itself finds more restricted than the target is dropped before any entry", async () => {
    const one = source(1);
    const planted = plant(linesReply(summary("Mismatch.", one)));
    const deps = { ...planted.deps, checkSources: async (): Promise<SourceCheckResult> => ({
      kind: "passed", sources: [{ shown: { kind: "record", table: "interaction", recordId: one.id, title: "t", link: "/" }, logged: { id: one.id, scope: "network", sensitivity: "restricted" } }],
    }) };
    const result = await proposeAiLines(deps, inputOf(sectionsWith(one)), meetingId);
    expect(result).toMatchObject({ lines: [], notices: ["ai-lines-left-out"] });
    expect(planted.entries.map((entry) => entry.outcome)).toEqual(["proposed"]);
  });
});

describe("the request holds ids only (NFR-AI-04, FR-015)", () => {
  it("names the subject, frame, roles and candidate ids, and no title or wording", async () => {
    const one = source(1);
    const planted = plant(linesReply(summary("Ok.", one)));
    await run(planted, inputOf(sectionsWith(one), { roleIds: [id(7)] }));
    const request = planted.requests[0];
    expect(Object.keys(request).sort()).toEqual(["candidateSources", "requestIdentifier", "roleIds", "subjectId", "subjectKind", "timeFrame"]);
    expect(JSON.stringify(request)).not.toContain("Title 1");
  });

  it("a meeting is asked once, with a made-up subject id and its invitees", async () => {
    const one = source(1);
    const planted = plant(linesReply(summary("Ok.", one)));
    await run(planted, inputOf(sectionsWith(one), { subject: { kind: "meeting", id: "AAMkAD-event-reference", source: subjectSource }, inviteeIds: [SUBJECT] }));
    expect(planted.requests).toHaveLength(1);
    expect(planted.requests[0]).toMatchObject({ subjectKind: "meeting", subjectId: meetingId("AAMkAD-event-reference"), inviteeIds: [SUBJECT] });
    expect(JSON.stringify(planted.requests[0])).not.toContain("AAMkAD");
  });

  it("at most 400 candidates are offered, the same records in the same order each time", () => {
    const many = Array.from({ length: 450 }, (_, n) => source(n + 1));
    const first = candidatesOf(sectionsWith(...many), subjectSource).candidates;
    expect(first).toHaveLength(400);
    expect(candidatesOf(sectionsWith(...many), subjectSource).candidates.map((one) => one.id)).toEqual(first.map((one) => one.id));
  });
});

describe("the caps of data-model section 7 (check 6)", () => {
  it("no more than 6 summaries and 5 insights are kept, and the rest are left out with the notice", async () => {
    const one = source(1);
    const planted = plant(linesReply(
      ...Array.from({ length: 7 }, (_, n) => summary(`Summary ${n}.`, one)),
    ));
    const result = await run(planted, inputOf(sectionsWith(one)));
    expect(result.kind === "done" && result.lines).toHaveLength(6);
    expect(result.kind === "done" && result.notices).toEqual(["ai-lines-left-out"]);
    const insights = plant(linesReply(...Array.from({ length: 6 }, (_, n) => insight(`Insight ${n}.`, one))));
    const second = await run(insights, inputOf(sectionsWith(one)));
    expect(second.kind === "done" && second.lines).toHaveLength(5);
  });
});

describe("T-FLT-01 every assistant fault gives the pack from records, one entry and the notice, never part of an AI line", () => {
  it.each(["ai_unavailable", "throttled", "timeout", "bad_data"] as const)("%s", async (outcome) => {
    const one = source(1);
    const planted = plant({ kind: "failed", outcome });
    const result = await run(planted, inputOf(sectionsWith(one)));
    expect(result).toEqual({ kind: "done", lines: [], notices: ["ai-unavailable"] });
    expect(planted.entries).toEqual([{ requestId: expect.any(String), outcome, sources: [] }]);
    expect(planted.rows).toEqual([]);
  });

  it("an empty reply (no_lines) is the pack from records with no notice", async () => {
    const reply: BriefingLinesReply = { kind: "no_lines", droppedActivityCount: 0 };
    const planted = plant({ kind: "reply", reply });
    expect(await run(planted, inputOf(sectionsWith(source(1))))).toEqual({ kind: "done", lines: [], notices: [] });
  });
});

describe("T-AI-07 the log rows are written or no AI line is shown", () => {
  it("a row that cannot be written leaves no AI line and says AI is unavailable", async () => {
    const one = source(1);
    const planted = plant(linesReply(summary("Ok.", one)), { rowsWritten: false });
    expect(await run(planted, inputOf(sectionsWith(one)))).toEqual({ kind: "done", lines: [], notices: ["ai-unavailable"] });
  });

  it("an AI query entry that cannot be written stops the request", async () => {
    const one = source(1);
    expect(await run(plant(linesReply(summary("Ok.", one)), { entryWritten: false }), inputOf(sectionsWith(one)))).toEqual({ kind: "log_failed" });
  });
});

describe("the log row (data-model section 8)", () => {
  const base = { packId: PACK, lineId: "ef".repeat(8), target: { table: "person" as const, id: SUBJECT }, references: ["interaction:a"], user: "u", time: "2026-12-01T00:00:00.000Z", sequence: "0" };

  it("a proposal has no action; each action sets one at create; the id is the same for the same pack, line, action and sequence", () => {
    expect("action" in briefingRowOf({ ...base, action: "proposed" })).toBe(false);
    expect(briefingRowOf({ ...base, action: "accepted" }).action).toBe("accepted");
    expect(briefingRowOf({ ...base, action: "edited" }).action).toBe("edited");
    expect(briefingRowOf({ ...base, action: "rejected" }).action).toBe("rejected");
    expect(briefingRowIdOf({ ...base, action: "accepted" })).toBe(briefingRowIdOf({ ...base, action: "accepted" }));
    expect(briefingRowIdOf({ ...base, action: "accepted" })).not.toBe(briefingRowIdOf({ ...base, action: "rejected" }));
    expect(briefingRowIdOf({ ...base, action: "accepted" })).not.toBe(briefingRowIdOf({ ...base, action: "accepted", sequence: "other-key" }));
  });

  it("the references limit is the row's own 4,000 characters", () => {
    expect(MOST_REFERENCE_CHARACTERS).toBe(4000);
  });
});
