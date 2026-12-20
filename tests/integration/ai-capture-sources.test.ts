// F-020 T031 (TS T-SRC-01 integration part, T-RID-01 full; FR-007, FR-018, FS-AIG-03, NFR-AI-06, NFR-AVL-10): every shown value
// has a source, and one request identifier ties the whole request together.
//   T-SRC-01 the summary's `spans` lie inside the plain-text body; a span outside it is ignored; no value is shown without a
//            source (each shown value is a log row whose `sources` names the request and the original it came from)
//   T-RID-01 one `requestIdentifier` is in the BFF diagnostic, the connector diagnostic, the mock's field log, each row's
//            `sources.requestId` and the AI query entry
// The late-reply case (T-WAIT-02) is in ai-capture-late-reply.test.ts. Written before the view and the door (T036, T087).
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  aiUsers, captureFieldLog, itemOwnedBy, logRowsOf, openAndRequest, prepareAiCapture, queryEntriesOf, scriptReply, startAiCaptureSystem,
  START_LIMIT, valuesOf, valuesOfField,
} from "../helpers/ai-capture-door";
import { captureOutput } from "../helpers/assistant-ask";
import { callBackend } from "../helpers/record-doors";
import type { StartedSystem } from "../helpers/started-system";

let system: StartedSystem;
beforeAll(async () => { system = await startAiCaptureSystem(); }, START_LIMIT);
afterAll(async () => { await system?.stop(); }, 60_000);

const { U1 } = aiUsers();
const SHOWCASE = "CAP-C37";
beforeEach(async () => { await prepareAiCapture(system); }, 120_000);

type Span = { start: number; end: number };
interface Sources { requestId: string; source: string; spans: Span[] }

/** The length of the plain text of the original, as the hub itself gives it to the user (F-018's source door). */
async function bodyLengthOf(itemId: string): Promise<number> {
  const source = await callBackend(system, await system.tokenFor(U1), "GET", `/api/v1/capture/items/${itemId}/source`);
  expect(source.status, source.text).toBe(200);
  return String(source.body.bodyText).length;
}
const sourcesOf = (row: Record<string, unknown>): Sources => JSON.parse(String(row.srih_sources)) as Sources;

describe("T-SRC-01 FR-007, FS-AIG-03 the summary says which parts of the original it used", () => {
  it("fr_007 each span of the summary lies inside the plain-text body, in the reply and in the stored row", async () => {
    const itemId = itemOwnedBy(SHOWCASE, U1);
    const reply = await openAndRequest(system, U1, itemId);
    expect(reply.status, reply.text).toBe(200);
    const length = await bodyLengthOf(itemId);
    const [summary] = valuesOfField(reply, "summary");
    const spans = summary.value.spans as Span[];
    expect(spans.length, "the summary cites the original").toBeGreaterThan(0);
    for (const span of spans) expect([span.start >= 0, span.end > span.start, span.end <= length], JSON.stringify(span)).toEqual([true, true, true]);
    const [row] = logRowsOf(system, itemId).filter((candidate) => candidate.srih_field === "summary");
    expect(sourcesOf(row).spans).toEqual(spans);
  });

  it("fr_007 a span outside the body is ignored and the others are kept", async () => {
    const itemId = itemOwnedBy(SHOWCASE, U1);
    const length = await bodyLengthOf(itemId);
    scriptReply(system, SHOWCASE, (reply) => ({ ...reply, summary: { text: "A short summary.", spans: [{ start: 0, end: 10 }, { start: length + 5, end: length + 20 }] } }));
    const reply = await openAndRequest(system, U1, itemId);
    expect(reply.status, reply.text).toBe(200);
    const [summary] = valuesOfField(reply, "summary");
    expect(summary.value.spans).toEqual([{ start: 0, end: 10 }]);
  });

  it("fr_007 no value is shown without a source: each shown value is a stored row that names this request and the original", async () => {
    const itemId = itemOwnedBy(SHOWCASE, U1);
    const reply = await openAndRequest(system, U1, itemId);
    expect(reply.status, reply.text).toBe(200);
    const rows = logRowsOf(system, itemId);
    const shown = valuesOf(reply);
    expect(shown.length, "values were shown").toBeGreaterThan(0);
    expect(rows).toHaveLength(shown.length);
    for (const value of shown) {
      const row = rows.find((candidate) => candidate.srih_aisuggestionid === value.valueId);
      expect(row, `${value.field} ${value.valueId} is a stored row`).toBeDefined();
      expect(sourcesOf(row!), value.field).toMatchObject({ requestId: reply.body.requestId, source: "email" });
    }
  });
});

describe("T-RID-01 FR-018 one request identifier from the door to the log", () => {
  it("fr_018 the same identifier is in the BFF diagnostic, the connector diagnostic, the mock's field log, every row and the AI query entry", async () => {
    const itemId = itemOwnedBy(SHOWCASE, U1);
    const output = captureOutput();
    let reply;
    try {
      reply = await openAndRequest(system, U1, itemId);
    } finally {
      output.stop();
    }
    expect(reply.status, reply.text).toBe(200);
    const requestId = reply.body.requestId as string;
    expect(requestId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);

    const diagnostics = output.lines.join("").split("\n").filter((line) => line.includes(requestId)).map((line) => { try { return JSON.parse(line) as { source?: string }; } catch { return {}; } });
    expect(diagnostics.some((line) => line.source === "assistant-connector"), "the connector's diagnostic").toBe(true);
    expect(diagnostics.some((line) => line.source !== undefined && line.source !== "assistant-connector"), "the BFF's diagnostic").toBe(true);
    expect(captureFieldLog(system).map((entry) => entry.requestIdentifier), "the mock's field log").toEqual([requestId]);
    const rows = logRowsOf(system, itemId);
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) expect(sourcesOf(row).requestId).toBe(requestId);
    expect(queryEntriesOf(system, itemId).map((entry) => entry.srih_requestid), "the AI query entry").toEqual([requestId]);
  });
});
