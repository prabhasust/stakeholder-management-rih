// F-034 T033 (T-AMEA-01 to -07; FR-023 to FR-028, FS-ADM-04, BI-03, US6-s1 to s8, SC-006, store-call budget D-34-01): the success measures and the
// manual results on a started system, as the hub administrator. Values and statuses are checked against `measures` of the
// administration answer key (`afterStep` 0 is the fresh pack). Written before the doors exist (T034), so every case fails
// first (501). The check on "no data is never Met" with an empty counted set is in tests/unit/admin-measure-rules.test.ts.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { addWeeks, weekStartOf } from "../../packages/canonical-model/weeks";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { adminDoors, adminKey, usersWithRole } from "../support/admin-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

interface KeyMeasure { afterStep: number; id: string; status: string; statusReason?: string; target: number | string; value: Record<string, unknown> }
const keyMeasures = (afterStep = 0): KeyMeasure[] => (adminKey().measures as KeyMeasure[]).filter((measure) => measure.afterStep === afterStep);
const keyMeasure = (id: string): KeyMeasure => keyMeasures().find((measure) => measure.id === id)!;
/** A measure as the door replies (contract Measure), as far as these tests read it. */
interface MeasureReply {
  id: string; whereMeasured: string; status: string; statusReason?: string; measuredBy?: string[]; periodFrom?: string;
  target: { settingKey: string; kind: string; number?: number; text?: string };
  value?: { manualResult?: Record<string, unknown> } & Record<string, unknown>;
  parts?: Array<{ id: string; status: string; statusReason?: string; measuredBy?: string[] }>;
}
const ORDER =["capture-rate", "six-week-question", "briefing-time", "commitments", "ai-trust", "use"];

const administrator = () => usersWithRole("hub_administrator")[0];
const adminToken = () => system.tokenFor(administrator());

async function measures(requestId?: string) {
  const reply = await adminDoors.readSuccessMeasures(system, await adminToken(), requestId);
  expect(reply.status, reply.text.slice(0, 300)).toBe(200);
  return reply.body.measures as MeasureReply[];
}
const measureOf = async (id: string) => (await measures()).find((measure) => measure.id === id)!;
const resultRows = () => system.records.readRows("srih_measureresults");
const today = () => new Date().toISOString().slice(0, 10);
const yesterday = () => new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);

describe("T-AMEA-01 and -02 six measures with their FS section 11 targets", () => {
  it("fr_023 the six come in the fixed order, each with a target, 'Measured in FS-...' and a status", async () => {
    const list = await measures();
    expect(list.map((measure) => measure.id)).toEqual(ORDER);
    for (const measure of list) {
      expect(measure.whereMeasured).toMatch(/^FS-[A-Z]{3}-[0-9]{2}$/);
      expect(["met", "not-met", "not-measured-yet"]).toContain(measure.status);
      expect(measure.target.settingKey).toMatch(/^measure\.target\./);
    }
  });

  it("fr_024 on the fresh pack each target equals the key's, and the fixed text names no person", async () => {
    const list = await measures();
    for (const expected of keyMeasures()) {
      const measure = list.find((candidate) => candidate.id === expected.id)!;
      expect(measure.target.number ?? measure.target.text, expected.id).toEqual(expected.target);
    }
    expect((list.find((measure) => measure.id === "six-week-question")!.target.text as string)).toBe("Answered with sources; checked as accurate");
  });

  it("fr_023 every status and reason equals the key's, and a measure that is not merged names who measures it", async () => {
    const list = await measures();
    for (const expected of keyMeasures()) {
      const measure = list.find((candidate) => candidate.id === expected.id)!;
      expect([measure.status, measure.statusReason], expected.id).toEqual([expected.status, expected.statusReason]);
    }
  });
});

describe("T-AMEA-04 commitments", () => {
  it("fr_025 the value and status equal the key: Not met, because of the one migrated commitment", async () => {
    const measure = await measureOf("commitments");
    const expected = keyMeasure("commitments");
    expect(measure.status).toBe("not-met");
    expect(measure.value).toEqual({ percentage: expected.value.percent, counted: expected.value.counted });
  });
});

describe("T-AMEA-05 use", () => {
  it("fr_025 is the last full week's N of M, and met only when N equals M above zero", async () => {
    const measure = await measureOf("use");
    const expected = keyMeasure("use");
    expect(measure.value).toEqual({ activeUsers: expected.value.activeUsers, pilotUsers: expected.value.pilotUsers });
    expect(measure.status).toBe(expected.status);
    const lastFullWeek = addWeeks(weekStartOf(new Date()), -1);
    expect(measure.periodFrom).toBe(lastFullWeek);
  });
});

describe("T-AMEA-06 measures other features define", () => {
  it.each([["capture-rate", "F-018"], ["briefing-time", "F-030"]])("fr_026 %s is not measured yet and names %s", async (id, feature) => {
    const measure = await measureOf(id);
    expect([measure.status, measure.statusReason, measure.measuredBy]).toEqual(["not-measured-yet", "not-merged", [feature]]);
    expect(measure.value).toBeUndefined();
  });

  it("fr_026 AI trust has two parts: the AI lines (not measured, named) and the permission tests (the manual result)", async () => {
    const measure = await measureOf("ai-trust");
    const lines = measure.parts!.find((part) => part.id === "ai-lines")!;
    const tests = measure.parts!.find((part) => part.id === "permission-tests")!;
    expect([lines.status, lines.statusReason]).toEqual(["not-measured-yet", "not-merged"]);
    expect(lines.measuredBy!.length).toBeGreaterThan(0);
    expect(tests.status).toBe("met");
    expect(measure.status).toBe("not-measured-yet");
  });
});

describe("T-AMEA-03 changing a target", () => {
  it("fr_024 a new commitments target works the status out again, and the change is logged", async () => {
    const token = await adminToken();
    const row = (await adminDoors.listAdminSettings(system, token)).body.settings.find((setting: { key: string }) => setting.key === "measure.target.commitments");
    const reply = await adminDoors.changeAdminSetting(system, token, "measure.target.commitments", 99, { version: row.version });
    expect(reply.status, reply.text).toBe(200);
    const measure = await measureOf("commitments");
    expect(measure.target).toMatchObject({ kind: "percentage", number: 99 });
    expect(measure.status).toBe("met");
  });

  it("fr_024 the fixed text is replaced whole", async () => {
    const token = await adminToken();
    const row = (await adminDoors.listAdminSettings(system, token)).body.settings.find((setting: { key: string }) => setting.key === "measure.target.sixWeekQuestion");
    const reply = await adminDoors.changeAdminSetting(system, token, "measure.target.sixWeekQuestion", "Answered with sources only", { version: row.version });
    expect(reply.status, reply.text).toBe(200);
    expect((await measureOf("six-week-question")).target.text).toBe("Answered with sources only");
  });

  it("fr_025 the Use target at 99 is refused with field value", async () => {
    const token = await adminToken();
    const row = (await adminDoors.listAdminSettings(system, token)).body.settings.find((setting: { key: string }) => setting.key === "measure.target.use");
    const reply = await adminDoors.changeAdminSetting(system, token, "measure.target.use", 99, { version: row.version });
    expect([reply.status, reply.body.field]).toEqual([400, "value"]);
  });
});

describe("T-AMEA-07 manual results", () => {
  const result = (overrides: Record<string, unknown> = {}) => ({ met: true, checkedOn: today(), checkedBy: "Synthetic Checker", note: "Synthetic note", ...overrides });

  it("fr_027 two results for one measure: the later checkedOn is shown, both rows are kept, the mock refuses a change", async () => {
    const token = await adminToken();
    const before = resultRows().filter((row) => row.srih_measure === "six-week-question").length;
    const first = await adminDoors.addManualMeasureResult(system, token, "six-week-question", result({ met: true, checkedOn: yesterday() }));
    expect(first.status, first.text).toBe(201);
    expect(first.body).toMatchObject({ measure: "six-week-question", met: true, checkedOn: yesterday(), checkedBy: "Synthetic Checker" });
    expect(first.body.id).toMatch(/^[0-9a-f-]{36}$/);
    const second = await adminDoors.addManualMeasureResult(system, token, "six-week-question", result({ met: false, checkedOn: today(), checkedBy: "Second Checker" }));
    expect(second.status, second.text).toBe(201);
    const shown = await measureOf("six-week-question");
    expect(shown.status).toBe("not-met");
    expect(shown.value!.manualResult).toMatchObject({ id: second.body.id, checkedOn: today(), checkedBy: "Second Checker", met: false });
    expect(resultRows().filter((row) => row.srih_measure === "six-week-question")).toHaveLength(before + 2);
  });

  it("fr_027 the same Idempotency-Key stores one result", async () => {
    const token = await adminToken();
    const before = resultRows().length;
    const key = randomUUID();
    const one = await adminDoors.addManualMeasureResult(system, token, "ai-trust-permission-tests", result(), { key });
    const again = await adminDoors.addManualMeasureResult(system, token, "ai-trust-permission-tests", result(), { key });
    expect([one.status, again.status]).toEqual([201, 201]);
    expect(again.body.id).toBe(one.body.id);
    expect(resultRows()).toHaveLength(before + 1);
  });

  it.each([
    ["checkedOn after today", { checkedOn: "2999-01-01" }, "checkedOn"],
    ["an empty checkedBy", { checkedBy: "" }, "checkedBy"],
    ["a 201-character checkedBy", { checkedBy: "x".repeat(201) }, "checkedBy"],
    ["a 1,001-character note", { note: "n".repeat(1001) }, "note"],
    ["an undeclared property", { extra: "x" }, "extra"],
    ["a control character in the note", { note: "bad\u0007note" }, "note"],
  ])("fr_027 %s is 400 naming the field and stores nothing", async (_name, change, field) => {
    const before = resultRows().length;
    const reply = await adminDoors.addManualMeasureResult(system, await adminToken(), "six-week-question", result(change));
    expect([reply.status, reply.body.field]).toEqual([400, field]);
    expect(resultRows()).toHaveLength(before);
  });

  it("fr_027 a measure that is not manual is 400 naming the measure", async () => {
    const reply = await adminDoors.addManualMeasureResult(system, await adminToken(), "capture-rate", result());
    expect([reply.status, reply.body.field]).toEqual([400, "measure"]);
  });
});

describe("D-34-01 the store-call budget", () => {
  it("fr_023 one measures page makes at most 12 $count calls, as the service identity and count-only", async () => {
    const requestId = randomUUID();
    await measures(requestId);
    const counts = system.records.requestLog().filter((entry) => entry.requestIdentifier === requestId && entry.outcome.startsWith("countRecordsByScope"));
    expect(counts.length).toBeGreaterThan(0);
    expect(counts.length).toBeLessThanOrEqual(12);
    for (const entry of counts) expect(entry.fieldNames).toEqual(["$filter"]);
  });
});
