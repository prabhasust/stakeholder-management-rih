// F-025 T031 (TS-06; FR-008, SC-006): a read that returns opinion fields writes exactly one F-006 access-log entry, with the
// field names and the count the table in `services/bff/src/relationships/opinion-read-log.ts` gives, and no value. A read of
// ASM-RESTRICTED names the record. A non-holder's request writes no entry. With the log unwritable the door answers 503
// `log_unavailable` and returns no assessment content.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ASSESSMENT_OPINION_FIELDS, PLACING_FIELDS, STATUS_ONLY_FIELDS } from "../../services/bff/src/relationships/opinion-read-log";
import { callBackend } from "../helpers/record-doors";
import type { StartedSystem } from "../helpers/started-system";
import { entriesOf, expectedOf, getAs, holders, nonHolders, stakeholderOf, startRelationshipSystem } from "../support/relationship-key";

let system: StartedSystem;
beforeAll(async () => { system = await startRelationshipSystem(); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

type LogRow = Record<string, unknown>;

/** The access-log rows one request wrote, and its reply. */
async function loggedBy(userId: string, path: string): Promise<{ reply: Awaited<ReturnType<typeof getAs>>; rows: LogRow[] }> {
  const before = system.records.accessLogRows().length;
  const reply = await getAs(system, userId, path);
  return { reply, rows: system.records.accessLogRows().slice(before) as LogRow[] };
}

const namesOf = (row: LogRow): string[] => String(row.srih_fieldnames ?? "").split(",").filter((name) => name !== "");
const holder = () => holders()[0];
const asLoggedFor = (rows: LogRow[], names: readonly string[], count: number, label: string) => {
  expect(rows, label).toHaveLength(1);
  expect(namesOf(rows[0]).sort(), label).toEqual([...names].sort());
  expect(Number(rows[0].srih_recordcount), label).toBe(count);
  expect(rows[0].srih_receipt, label).toBe("field");
};

describe("TS-06 one access-log entry per opinion read (FR-008)", () => {
  it("fr_008 getStakeholderAssessments logs the eight opinion fields, count = assessments returned", async () => {
    const entry = entriesOf("ASM-COOLING").find((candidate) => expectedOf(candidate).assessmentAccess && expectedOf(candidate).historyIds.length > 0)!;
    const { kind, id } = stakeholderOf("ASM-COOLING");
    const { reply, rows } = await loggedBy(entry.seededUser, `/${kind}/${id}/assessments`);
    expect(reply.status).toBe(200);
    asLoggedFor(rows, ASSESSMENT_OPINION_FIELDS, reply.body.history.length, "assessments page");
  });

  it("fr_008 listPriority and getPriorityMap log the placing fields, count = rows listed and stakeholders placed", async () => {
    const list = await loggedBy(holder(), "/priority?pageSize=25");
    expect(list.reply.status).toBe(200);
    asLoggedFor(list.rows, PLACING_FIELDS, list.reply.body.rows.length, "priority list");
    const map = await loggedBy(holder(), "/priority/map");
    asLoggedFor(map.rows, PLACING_FIELDS, map.reply.body.total, "priority map");
  });

  it("fr_008 getHeatMap and listHeatMapCell log status only, count = people counted in the cells returned", async () => {
    const heat = await loggedBy(holder(), "/heat-map");
    const cells = heat.reply.body.rows.flatMap((row: { organisation: { id: string }; cells: Array<{ column: string; count: number }> }) =>
      row.cells.map((cell) => ({ organisation: row.organisation.id, ...cell })));
    const counted = cells.filter((cell: { column: string }) => cell.column !== "not-assessed").reduce((sum: number, cell: { count: number }) => sum + cell.count, 0);
    asLoggedFor(heat.rows, STATUS_ONLY_FIELDS, counted, "heat map");
    const cell = cells.find((candidate: { column: string; count: number }) => candidate.column !== "not-assessed" && candidate.count > 0)!;
    const listed = await loggedBy(holder(), `/heat-map/cell?organisation=${cell.organisation}&column=${cell.column}&pageSize=5`);
    expect(listed.reply.status).toBe(200);
    asLoggedFor(listed.rows, STATUS_ONLY_FIELDS, listed.reply.body.total, "heat cell");
  });

  it("fr_008 listNeedsAttention logs status only, count = items with a status reason; none when there is none", async () => {
    const found = await loggedBy(holder(), "/needs-attention?pageSize=100");
    const withStatus = found.reply.body.items.filter((item: { reasons: Array<{ kind: string }> }) => item.reasons.some((reason) => reason.kind === "status")).length;
    expect(withStatus).toBeGreaterThan(0);
    asLoggedFor(found.rows, STATUS_ONLY_FIELDS, withStatus, "needs attention");
  });

  it("fr_008 the stakeholder list logs status only, count = cards showing a status", async () => {
    const before = system.records.accessLogRows().length;
    const reply = await callBackend(system, await system.tokenFor(holder()), "GET", "/api/v1/register/stakeholders?pageSize=50");
    const rows = system.records.accessLogRows().slice(before) as LogRow[];
    expect(reply.status).toBe(200);
    const showing = reply.body.cards.filter((card: { relationshipStatus: unknown }) => card.relationshipStatus !== null).length;
    expect(showing).toBeGreaterThan(0);
    asLoggedFor(rows, STATUS_ONLY_FIELDS, showing, "stakeholder list");
  });

  it("fr_008 a read of ASM-RESTRICTED logs the record", async () => {
    const { kind, id } = stakeholderOf("ASM-RESTRICTED");
    const entry = entriesOf("ASM-RESTRICTED").find((candidate) => expectedOf(candidate).assessmentAccess && expectedOf(candidate).historyIds.length > 0)!;
    const { reply, rows } = await loggedBy(entry.seededUser, `/${kind}/${id}/assessments`);
    expect(reply.status).toBe(200);
    expect(rows).toHaveLength(1);
    expect(String(rows[0].srih_recordids)).toContain(id);
  });

  it("fr_008 an entry holds no assessment value or comment", async () => {
    const values = system.records.readRows("srih_assessments").map((row) => String(row.srih_comment ?? "")).filter((text) => text.length > 8);
    const text = JSON.stringify(system.records.accessLogRows());
    for (const value of values) expect(text).not.toContain(value);
  });

  it("fr_008 a non-holder's request writes no entry on any relationship door", async () => {
    const user = nonHolders()[0];
    for (const path of ["/priority", "/priority/map", "/heat-map", "/needs-attention"]) {
      const { rows } = await loggedBy(user, path);
      expect(rows.filter((row) => row.srih_receipt === "field"), path).toEqual([]);
    }
  });

  it("fr_008 with the log unwritable the door is 503 log_unavailable and returns no assessment content", async () => {
    const { kind, id } = stakeholderOf("ASM-COOLING");
    const entry = entriesOf("ASM-COOLING").find((candidate) => expectedOf(candidate).assessmentAccess && expectedOf(candidate).historyIds.length > 0)!;
    system.records.setAccessLogWritable(false);
    try {
      for (const [user, path] of [[entry.seededUser, `/${kind}/${id}/assessments`], [holder(), "/priority"], [holder(), "/priority/map"], [holder(), "/heat-map"]]) {
        const reply = await getAs(system, user, path);
        expect([reply.status, reply.body.type], path).toEqual([503, "urn:srih:problem:log_unavailable"]);
        expect(reply.text, path).not.toContain("assessmentAccess");
      }
    } finally {
      system.records.setAccessLogWritable(true);
    }
  }, 60_000);
});
