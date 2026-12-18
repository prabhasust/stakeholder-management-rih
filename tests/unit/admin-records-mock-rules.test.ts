// T009 (FR-006, FR-022, FR-027, FR-034, BRU-09; CR-03, CR-04, CR-06): the records mock's rules for F-034's four new
// tables, its count-only read with filters, and the larger change set. The plan named the rules RS-20 to RS-23; those
// ids were already in use, so F-034 uses the next free ones (implementation-notes.md, "Deviations found at build time"):
//   RS-32 no delete on a reference table, for any caller
//   RS-33 a code must name an active row of its reference table (written, switched on by T015)
//   RS-34 a measure result is never changed or deleted
//   RS-35 weekly activity: no user token; the service identity creates only
// The mock is called directly, never through CON-08, so a connector bug cannot hide a mock bug. Synthetic data only.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { listSeededUsers } from "../../mocks/shared/persona";
import { API, startRecordsMock, type RunningRecordsMock } from "../support/records-mock-client";
import { LEAD, seedRowsOf } from "../support/register-store-harness";

let running: RunningRecordsMock;
beforeAll(async () => { running = await startRecordsMock(); });
afterAll(async () => { await running.close(); });
beforeEach(() => { running.mock.resetRun(running.run.runId); });

const CREATE = { "If-None-Match": "*" };
const newId = (): string => randomUUID();
const runId = (): string => running.run.runId;
const asService = { credential: "" };
beforeAll(() => { asService.credential = running.run.serviceToken; });

const interactionTypeFields = (code: string, overrides = {}) => ({ srih_code: code, srih_name: `Type ${code}`, srih_internalonly: false, srih_active: true, ...overrides });
// A new interaction needs a scope and a level (RS-01); both come from a seeded interaction, never typed here.
const seededAccess = (): object => {
  const seeded = seedRowsOf("srih_interactions")[0].mockSeedForm;
  return { srih_scope: seeded.srih_scope, srih_sensitivity: seeded.srih_sensitivity };
};
const markFields = (mark: string, weekStart = "2026-11-30", user = newId()) => ({ srih_weekstart: weekStart, srih_user: user, srih_mark: mark });
const measureFields = () => ({ srih_measure: "six-week-question", srih_met: true, srih_checkedon: "2026-12-01", srih_checkedby: "Synthetic Checker" });

async function createAs(userId: string, entitySet: string, fields: object, id = newId()) {
  const reply = await running.call(userId, "PATCH", `${API}/${entitySet}(${id})`, { headers: CREATE, body: fields });
  return { reply, id };
}

describe("RS-32 nothing is deleted from a reference table, by any caller", () => {
  it("fr_006 a delete of a reference row gets 403 for every seeded user, and the row stays", async () => {
    const { id } = await createAs(LEAD, "srih_interactiontypes", interactionTypeFields("rs25-type"));
    let tried = 0;
    for (const user of listSeededUsers()) {
      const reply = await running.call(user.personaId, "DELETE", `${API}/srih_interactiontypes(${id})`);
      expect(reply.status, `delete by ${user.personaId}`).toBe(403);
      tried += 1;
    }
    expect(tried).toBeGreaterThan(0);
    expect(running.mock.readRow(runId(), "srih_interactiontypes", id)).toBeDefined();
  });

  it("fr_006 a seeded reference row (a topic) cannot be deleted either", async () => {
    const topic = seedRowsOf("srih_topics")[0];
    const id = String(topic.mockSeedForm.srih_topicid);
    expect((await running.call(LEAD, "DELETE", `${API}/srih_topics(${id})`)).status).toBe(403);
    expect(running.mock.readRow(runId(), "srih_topics", id)).toBeDefined();
  });
});

describe("RS-33 a code field names an active row of its reference table", () => {
  // Switched on by T015, which seeds the rows these read; red until then, as T009 says.
  it("fr_006 an interaction type that names no row is refused, naming the field", async () => {
    const reply = await running.call(LEAD, "PATCH", `${API}/srih_interactions(${newId()})`, { headers: CREATE, body: { ...seededAccess(), srih_interactiontype: "no-such-type" } });
    expect(reply.status).toBe(400);
    expect(String(reply.body?.error?.message)).toContain("srih_interactiontype");
  });

  it("fr_006 a retired interaction type row is refused on a new interaction with the retired-value wording", async () => {
    await createAs(LEAD, "srih_interactiontypes", interactionTypeFields("rs26-retired", { srih_active: false }));
    const reply = await running.call(LEAD, "PATCH", `${API}/srih_interactions(${newId()})`, { headers: CREATE, body: { ...seededAccess(), srih_interactiontype: "rs26-retired" } });
    expect(reply.status).toBe(400);
    expect(String(reply.body?.error?.message)).toMatch(/SRIH:RS-07:srih_interactiontype .*retired/i);
  });

  it("fr_006 an unknown sentiment code is refused on an assessment", async () => {
    const reply = await running.call(LEAD, "PATCH", `${API}/srih_assessments(${newId()})`, { headers: CREATE, body: { ...seededAccess(), srih_sentiment: "no-such-rating" } });
    expect(reply.status).toBe(400);
    expect(String(reply.body?.error?.message)).toContain("srih_sentiment");
  });
});

describe("FS-DM-02 the mock reads internalOnly from the interaction type rows", () => {
  it("fr_006 a seeded type row says which types need no external person (red until T015 seeds them)", () => {
    const rows = seedRowsOf("srih_interactiontypes");
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.some((row) => row.mockSeedForm.srih_internalonly === true)).toBe(true);
  });
});

describe("RS-34 a measure result is never changed or deleted", () => {
  it("fr_027 a result is created and read, then every change, archive and delete gets 403 for every seeded user", async () => {
    const { reply, id } = await createAs(LEAD, "srih_measureresults", measureFields());
    expect(reply.status).toBe(204);
    const before = JSON.stringify(running.mock.readRow(runId(), "srih_measureresults", id));
    for (const user of listSeededUsers()) {
      for (const [method, body] of [["PATCH", { srih_met: false }], ["PATCH", { statecode: 1 }], ["DELETE", undefined]] as const) {
        const refused = await running.call(user.personaId, method, `${API}/srih_measureresults(${id})`, { headers: { "If-Match": "*" }, body });
        expect(refused.status, `${method} by ${user.personaId}`).toBe(403);
      }
    }
    expect(JSON.stringify(running.mock.readRow(runId(), "srih_measureresults", id))).toBe(before);
  });
});

describe("RS-35 weekly activity: no user token, and the service identity only creates", () => {
  it("fr_022 every user call (list, read, create, change, delete) gets 403", async () => {
    const id = newId();
    expect((await running.call(LEAD, "GET", `${API}/srih_weeklyactivities`)).status).toBe(403);
    expect((await running.call(LEAD, "GET", `${API}/srih_weeklyactivities(${id})`)).status).toBe(403);
    expect((await running.call(LEAD, "PATCH", `${API}/srih_weeklyactivities(${id})`, { headers: CREATE, body: markFields("opened") })).status).toBe(403);
    expect((await running.call(LEAD, "PATCH", `${API}/srih_weeklyactivities(${id})`, { body: { srih_mark: "opened" } })).status).toBe(403);
    expect((await running.call(LEAD, "DELETE", `${API}/srih_weeklyactivities(${id})`)).status).toBe(403);
    expect(running.mock.readRow(runId(), "srih_weeklyactivities", id)).toBeUndefined();
  });

  it("fr_022 the service identity creates a mark once, a repeat is 412, and no update or delete is allowed", async () => {
    const id = newId();
    const created = await running.call(undefined, "PATCH", `${API}/srih_weeklyactivities(${id})`, { ...asService, headers: CREATE, body: markFields("held-business-role") });
    expect(created.status).toBe(204);
    const repeated = await running.call(undefined, "PATCH", `${API}/srih_weeklyactivities(${id})`, { ...asService, headers: CREATE, body: markFields("held-business-role") });
    expect(repeated.status).toBe(412);
    const changed = await running.call(undefined, "PATCH", `${API}/srih_weeklyactivities(${id})`, { ...asService, body: { srih_mark: "opened" } });
    expect(changed.status).toBe(403);
    const deleted = await running.call(undefined, "DELETE", `${API}/srih_weeklyactivities(${id})`, asService);
    expect(deleted.status).toBe(403);
    expect(running.mock.readRow(runId(), "srih_weeklyactivities", id)?.srih_mark).toBe("held-business-role");
  });

  it("fr_022 the service identity may not create a row of any other table (it still reads no record)", async () => {
    const reply = await running.call(undefined, "PATCH", `${API}/srih_measureresults(${newId()})`, { ...asService, headers: CREATE, body: measureFields() });
    expect(reply.status).toBe(403);
  });
});

describe("the count-only read takes the CountQuery filters", () => {
  const count = async (entitySet: string, filter: string, credential = running.run.serviceToken) =>
    running.call(undefined, "GET", `${API}/${entitySet}/$count?$filter=${encodeURIComponent(filter)}`, { credential });

  const WEEK_A = "2030-01-07";
  const WEEK_B = "2030-01-14";
  const WEEK_C = "2030-01-21";
  const totalOf = async (filter: string) => Number((await count("srih_weeklyactivities", filter)).body);

  async function seedMarks() {
    // Mondays in 2030, where the pack's own marks (two weeks of seed that move with the run week) never fall.
    for (const [mark, weekStart] of [["held-business-role", WEEK_A], ["held-business-role", WEEK_A], ["opened", WEEK_A], ["opened", WEEK_B]]) {
      await running.call(undefined, "PATCH", `${API}/srih_weeklyactivities(${newId()})`, { ...asService, headers: CREATE, body: markFields(mark, weekStart) });
    }
  }

  it("fr_022 counts by equality on one column and a half-open date range, as plain text", async () => {
    await seedMarks();
    const held = await count("srih_weeklyactivities", `srih_mark eq 'held-business-role' and srih_weekstart ge ${WEEK_A} and srih_weekstart lt ${WEEK_B}`);
    expect(held.status).toBe(200);
    expect(String(held.body)).toBe("2");
    const nextWeek = await count("srih_weeklyactivities", `srih_weekstart ge ${WEEK_B} and srih_weekstart lt ${WEEK_C}`);
    expect(String(nextWeek.body)).toBe("1");
  });

  it("fr_022 counts with In and with 'ne null'", async () => {
    const bothFilter = "Microsoft.Dynamics.CRM.In(PropertyName='srih_mark',PropertyValues=['opened','held-business-role'])";
    // The seed already holds marks, so the four made here are counted on top of what was there.
    const [bothBefore, hasUserBefore] = [await totalOf(bothFilter), await totalOf("srih_user ne null")];
    await seedMarks();
    expect(await totalOf(bothFilter)).toBe(bothBefore + 4);
    expect(await totalOf("srih_user ne null")).toBe(hasUserBefore + 4);
  });

  it("fr_022 a user token, an unknown column and a filter that is not one of these are refused", async () => {
    expect((await count("srih_weeklyactivities", "srih_mark eq 'opened'", running.run.tokens[LEAD])).status).toBe(403);
    expect((await count("srih_weeklyactivities", "srih_nosuchcolumn eq 'x'")).status).toBe(400);
    expect((await count("srih_weeklyactivities", "contains(srih_mark,'o')")).status).toBe(400);
  });

  it("fr_022 returns a number only: no row, column or id (BRU-09)", async () => {
    await seedMarks();
    const reply = await count("srih_weeklyactivities", "srih_mark eq 'opened'");
    expect(String(reply.body)).toMatch(/^\d+$/);
  });
});

describe("a change set takes 2 to 200 writes, all or none", () => {
  const batch = (codes: string[], badIndex = -1) => ({
    requests: codes.map((code, index) => ({
      id: String(index + 1), method: "PATCH", url: `${API}/srih_interactiontypes(${newId()})`, headers: CREATE,
      body: index === badIndex ? { ...interactionTypeFields(code), srih_nosuchcolumn: 1 } : interactionTypeFields(code),
    })),
  });
  const codes = (total: number) => Array.from({ length: total }, (_, index) => `bulk-${String(index).padStart(3, "0")}`);
  const rows = () => running.mock.rowCount(runId(), "srih_interactiontypes");

  it("fr_027 applies 200 writes together", async () => {
    const before = rows();
    const reply = await running.call(LEAD, "POST", `${API}/$batch`, { body: batch(codes(200)) });
    expect(reply.status).toBe(200);
    expect(rows() - before).toBe(200);
  });

  it("fr_027 keeps none of 200 writes when the last is refused", async () => {
    const before = rows();
    const reply = await running.call(LEAD, "POST", `${API}/$batch`, { body: batch(codes(200), 199) });
    expect(reply.status).toBe(400);
    expect(rows()).toBe(before);
  });

  it("fr_027 refuses 201 writes before any is applied", async () => {
    const before = rows();
    const reply = await running.call(LEAD, "POST", `${API}/$batch`, { body: batch(codes(201)) });
    expect(reply.status).toBe(400);
    expect(rows()).toBe(before);
  });
});

describe("T-ACLK-01 the usage seed is in the week the pack gave it (red until T015 seeds it)", () => {
  it("fr_034 seeds usage marks for week offsets -2 and -1, each on a Monday", () => {
    const marks = seedRowsOf("srih_weeklyactivities");
    expect(marks.length).toBeGreaterThan(0);
    for (const mark of marks) {
      const weekStart = String(mark.mockSeedForm.srih_weekstart);
      expect(new Date(`${weekStart}T00:00:00Z`).getUTCDay(), weekStart).toBe(1);
    }
  });
});
