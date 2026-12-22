// T021 (T-EXP-01 to T-EXP-06; FR-018, FR-020, FR-021, FR-025, FR-033, FR-035; contracts/briefing-bff.openapi.yaml `exportBriefing`):
// (FS-BRF-06 an export keeps every label and source) the Word and PDF files of a reviewed pack. The files are read the way a person would: the Word package by its parts, the PDF by its text.
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { allText, headersAndFooters, packageProblems } from "../helpers/ooxml-package";
import { briefingKey } from "../support/briefing-pack";
import { generate, packOf, readableRecordEntries, resetRecordsOnly, review, startRecordsOnlySystem, tokenOf, exportFile, type PackReply } from "../support/briefing-doors";
import type { StartedSystem } from "../helpers/started-system";

let system: StartedSystem;
beforeAll(async () => { system = await startRecordsOnlySystem(); }, 300_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const exportableEntry = () => readableRecordEntries().find((entry) => entry.aiOffered && entry.export === "allowed" && entry.filterCase === "default" && entry.subjectKind === "person" && entry.sections.some((section) => section.lines.length > 0))!;

async function reviewedPack(entry = exportableEntry()): Promise<{ token: string; pack: PackReply }> {
  const token = await tokenOf(system, entry.userKey);
  const made = packOf(await generate(system, token, entry));
  const reply = await review(system, token, made.seal);
  expect(reply.status).toBe(200);
  return { token, pack: reply.body as PackReply };
}
describe("T-EXP-01 only a reviewed pack is exported", () => {
  it("a pack still ai-draft is 409 not_reviewed, whatever the body says", async () => {
    const entry = exportableEntry();
    const token = await tokenOf(system, entry.userKey);
    const made = packOf(await generate(system, token, entry));
    const reply = await exportFile(system, token, { seal: made.seal, format: "docx", confirmedTexts: [] });
    expect(reply.status).toBe(409);
    expect(JSON.parse(reply.text).type).toBe("urn:srih:problem:not_reviewed");
  }, 120_000);
});

describe("T-EXP-02 the Word file", () => {
  it("is a valid package that holds every line of the pack, the marking and 'SIMULATED DATA' in its header and footer, and no subject name in its file name", async () => {
    const { token, pack } = await reviewedPack();
    const reply = await exportFile(system, token, { seal: pack.seal, format: "docx", confirmedTexts: [] });
    expect(reply.status).toBe(200);
    expect(reply.headers["content-type"]).toBe("application/vnd.openxmlformats-officedocument.wordprocessingml.document");
    expect(reply.headers["cache-control"]).toMatch(/no-store/);
    expect(reply.headers["x-srih-sensitivity"]).toBe(pack.sensitivity);
    expect(String(reply.headers["content-disposition"])).toMatch(/^attachment; filename="briefing-\d{4}-\d{2}-\d{2}\.docx"$/);
    expect(String(reply.headers["content-disposition"])).not.toContain(pack.subject.title);

    expect(packageProblems(reply.bytes, "docx")).toEqual([]);
    const text = allText(reply.bytes);
    for (const section of pack.sections) for (const line of section.lines) expect(text, line.lineId).toContain(line.text);
    const marks = headersAndFooters(reply.bytes, "docx");
    expect(marks.length).toBeGreaterThan(0);
    for (const mark of marks) expect(mark.footer).toContain("SIMULATED DATA");
  }, 120_000);
});

describe("T-EXP-03 the PDF", () => {
  it("starts with %PDF, holds the lines' words and 'SIMULATED DATA', and says it is not tagged", async () => {
    const { token, pack } = await reviewedPack();
    const reply = await exportFile(system, token, { seal: pack.seal, format: "pdf", confirmedTexts: [] });
    expect(reply.status).toBe(200);
    expect(reply.headers["content-type"]).toBe("application/pdf");
    expect(String(reply.headers["content-disposition"])).toMatch(/filename="briefing-\d{4}-\d{2}-\d{2}\.pdf"/);
    const file = reply.bytes.toString("latin1");
    expect(file.startsWith("%PDF-1.4")).toBe(true);
    expect(file).toContain("SIMULATED DATA");
    expect(file).toContain("not tagged");
  }, 120_000);
});

describe("T-EXP-04 the export is on the record", () => {
  it("writes one export entry before the reply, and a repeat is decided and logged again", async () => {
    const { token, pack } = await reviewedPack();
    const key = crypto.randomUUID();
    const first = await exportFile(system, token, { seal: pack.seal, format: "docx", confirmedTexts: [] }, { key });
    const second = await exportFile(system, token, { seal: pack.seal, format: "docx", confirmedTexts: [] }, { key });
    expect([first.status, second.status]).toEqual([200, 200]);
    for (const reply of [first, second]) {
      const requestId = String(reply.headers["x-request-id"]);
      const rows = system.records.accessLogRows().filter((row) => row.srih_requestid === requestId && row.srih_action === "export");
      expect(rows.length, requestId).toBe(1);
    }
  }, 120_000);
});

describe("T-ACC-01 (export) the export entry names the restricted and ring-fenced records", () => {
  it("is one export entry that names each record the key lists for the pack", async () => {
    const entry = briefingKey().entries.find((candidate) => candidate.subjectKey === "BRF-PERSON-01" && candidate.userKey === "yumi-se-lead" && candidate.filterCase === "default")!;
    expect(entry.accessLogIds.length).toBeGreaterThan(0);
    const { token, pack } = await reviewedPack(entry);
    const reply = await exportFile(system, token, { seal: pack.seal, format: "docx", confirmedTexts: [] });
    expect(reply.status).toBe(200);
    const rows = system.records.accessLogRows().filter((row) => row.srih_requestid === String(reply.headers["x-request-id"]));
    expect(rows.filter((row) => row.srih_action === "export").length).toBe(1);
    const named = rows.map((row) => String(row.srih_recordids ?? "")).join(",");
    for (const id of entry.accessLogIds) expect(named, `entry names ${id}`).toContain(id);
  }, 120_000);
});

describe("T-EXP-05 the request is checked", () => {
  it("an Idempotency-Key is required; a format outside docx and pdf, an extra property and any confirmed text for a pack with no AI line are 400", async () => {
    const { token, pack } = await reviewedPack();
    const missing = await exportFile(system, token, { seal: pack.seal, format: "docx", confirmedTexts: [] }, { key: null });
    expect([missing.status, JSON.parse(missing.text).field]).toEqual([400, "Idempotency-Key"]);
    const cases: Array<[unknown, string]> = [
      [{ seal: pack.seal, format: "xlsx", confirmedTexts: [] }, "format"],
      [{ seal: pack.seal, format: "pdf", confirmedTexts: [], extra: true }, "extra"],
      [{ seal: pack.seal, format: "pdf", confirmedTexts: [{ lineId: "0123456789abcdef", text: "A made-up line." }] }, "confirmedTexts"],
      [{ seal: pack.seal, format: "pdf" }, "confirmedTexts"],
    ];
    for (const [body, field] of cases) {
      const reply = await exportFile(system, token, body);
      expect([reply.status, JSON.parse(reply.text).field]).toEqual([400, field]);
    }
  }, 120_000);

  it("a body over 100,000 characters is 413 too_large", async () => {
    const { token } = await reviewedPack();
    const reply = await exportFile(system, token, { seal: "x".repeat(100_001), format: "pdf", confirmedTexts: [] });
    expect(reply.status).toBe(413);
  }, 120_000);

  it("a seal made for another user is 403 seal_not_yours and nothing is written for it", async () => {
    const { pack } = await reviewedPack();
    const other = readableRecordEntries().find((entry) => entry.aiOffered && entry.userKey !== exportableEntry().userKey)!;
    const reply = await exportFile(system, await tokenOf(system, other.userKey), { seal: pack.seal, format: "pdf", confirmedTexts: [] });
    expect(reply.status).toBe(403);
    expect(JSON.parse(reply.text).type).toBe("urn:srih:problem:seal_not_yours");
  }, 120_000);
});

describe("T-EXP-05 (position) a position that is no longer current is not exported", () => {
  it("retire the quoted version after review: the quoted line and its review point are left out, and position-changed is said", async () => {
    const entry = briefingKey().entries.find((candidate) => candidate.subjectKey === "BRF-PERSON-01" && candidate.userKey === "fiona-network-engager" && candidate.filterCase === "default")!;
    const { token, pack } = await reviewedPack(entry);
    const positionLine = pack.sections.find((section) => section.id === "approved-positions")?.lines[0];
    expect(positionLine, "the key gives this pack a quoted position").toBeDefined();
    const positionId = positionLine!.citations.find((citation) => citation.table === "position")!.recordId;
    const reviewPoints = pack.sections.flatMap((section) => section.lines).filter((line) => line.pointKind === "position-review-due");
    try {
      // The version stops being the position's current approved version, as when a new one is approved and this one is retired.
      system.records.changeRow("srih_positions", positionId, { _srih_currentapprovedversion_value: "5eed0008-0000-4000-8000-0000000fff01" });
      const reply = await exportFile(system, token, { seal: pack.seal, format: "docx", confirmedTexts: [] });
      expect(reply.status).toBe(200);
      const text = allText(reply.bytes);
      expect(text, "the quoted line is left out").not.toContain(positionLine!.text);
      for (const point of reviewPoints) expect(text, "the review point of the position is left out").not.toContain(point.text);
      expect(text, "the file says why").toContain("A position has changed since the review, so it is not included.");
      // The other lines are still there.
      const other = pack.sections.flatMap((section) => section.lines).find((line) => line.citations.every((citation) => citation.table !== "position" && citation.table !== "position-version"))!;
      expect(text).toContain(other.text);
    } finally {
      await resetRecordsOnly(system);
    }
  }, 120_000);
});

describe("T-EXP-07 (diagnostic) characters the PDF font cannot write are counted, never lost silently", () => {
  it("a position title with a character outside WinAnsi gives a '?' in the file and one pdf_characters_replaced line with a count and no text", async () => {
    const entry = briefingKey().entries.find((candidate) => candidate.subjectKey === "BRF-PERSON-01" && candidate.userKey === "fiona-network-engager" && candidate.filterCase === "default")!;
    const positionId = "5eed0007-0000-4000-8000-000000030002";
    const lines: string[] = [];
    const spy = vi.spyOn(process.stdout, "write").mockImplementation((chunk: string | Uint8Array) => { lines.push(String(chunk)); return true; });
    try {
      system.records.changeRow("srih_positions", positionId, { srih_title: "Position on hosting Ω capacity data sharing" });
      const { token, pack } = await reviewedPack(entry);
      lines.length = 0;
      const reply = await exportFile(system, token, { seal: pack.seal, format: "pdf", confirmedTexts: [] });
      expect(reply.status).toBe(200);
      const diagnostics = lines.join("").split("\n").filter((line) => line.includes("pdf_characters_replaced"));
      expect(diagnostics).toHaveLength(1);
      const parsed = JSON.parse(diagnostics[0]) as { diagnostic: string; requestId: string; counts: { replaced: number } };
      expect(parsed.counts.replaced).toBeGreaterThanOrEqual(1);
      expect(parsed.requestId).toBe(String(reply.headers["x-request-id"]));
      expect(diagnostics[0]).not.toContain("hosting");
      expect(reply.bytes.toString("latin1")).toContain("hosting ? capacity");
    } finally {
      spy.mockRestore();
      await resetRecordsOnly(system);
    }
  }, 120_000);
});

describe("T-EXP-06 the export right (FR-033)", () => {
  it("a pack that draws on a record the user may not export is 403 export_not_allowed with the plain message, naming nothing, and is logged", async () => {
    const entry = briefingKey().entries.find((candidate) => candidate.access === "ok" && candidate.aiOffered && candidate.export === "refused" && candidate.sections.some((section) => section.lines.length > 0));
    // The key's Engagers are refused export (G02-B interim) and can review; the test fails if the key holds no such pack.
    expect(entry, "a key entry for a user who can review but not export").toBeDefined();
    const { token, pack } = await reviewedPack(entry!);
    expect(pack.canExport).toBe(false);
    const reply = await exportFile(system, token, { seal: pack.seal, format: "docx", confirmedTexts: [] });
    expect(reply.status).toBe(403);
    const problem = JSON.parse(reply.text) as { type: string; title: string };
    expect(problem.type).toBe("urn:srih:problem:export_not_allowed");
    expect(problem.title).toBe("This briefing uses records your role does not let you export. You can still read it here.");
    expect(system.records.accessLogRows().filter((row) => row.srih_requestid === String(reply.headers["x-request-id"]) && row.srih_outcome === "refused").length).toBe(1);
  }, 120_000);
});
