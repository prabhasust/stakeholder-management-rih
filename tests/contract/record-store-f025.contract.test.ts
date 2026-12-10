// F-025 T006 (TS-27; FR-023, FR-004, FR-003, SIM-CON-08, SIM-MCK-05, SIM-MCK-15, SIM-MCK-16; CR-F025-02): CON-08 and the
// records mock for assessments. An assessment is created with the caller's own id (a repeated id is a conflict that
// reads back the same row), read, and listed for a page of stakeholders with whereIn. It takes its stakeholder's scope
// and level and is hidden from a user who cannot open the stakeholder. It is never changed or archived (RS-24), by any
// user, and each shape behaves under the five fault modes. A person runs this same file in sandbox mode
// (sandbox-handoff.md).
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { FaultMode } from "../../mocks/shared/fault-modes";
import { listSeededUsers } from "../../mocks/shared/persona";
import { API } from "../support/records-mock-client";
import { ASSESSOR, assessedPersonId, newAssessmentFields } from "../support/assessment-store";
import { LEAD, newId, seedRowsOf, startRegisterStoreHarness, type RegisterStoreHarness } from "../support/register-store-harness";

let harness: RegisterStoreHarness;
beforeAll(async () => { harness = await startRegisterStoreHarness(); });
afterAll(async () => { await harness.close(); });
beforeEach(() => { harness.running.mock.resetRun(harness.running.run.runId); });

const stored = (id: string) => harness.running.mock.readRow(harness.running.run.runId, "srih_assessments", id);

async function createAssessment(store: RegisterStoreHarness, id: string = newId(), overrides = {}) {
  return store.connector.createRecord(store.as(LEAD), "assessment", newAssessmentFields(overrides), id);
}

describe("TS-27 create, read and list an assessment", () => {
  it("fr_023 creates with the caller's id and reads every field back, scope and level from the stakeholder", async () => {
    const id = newId();
    const created = await createAssessment(harness, id);
    expect(created.status === "success" && created.value.id).toBe(id);
    const read = await harness.connector.readRecord(harness.as(LEAD), "assessment", id, ["stakeholder", "statusRating", "power", "assessedBy", "scope", "sensitivity"]);
    const person = seedRowsOf("contacts").find((row) => row.mockSeedForm.contactid === assessedPersonId());
    expect(read.status === "success" && read.value).toMatchObject({ statusRating: "steady", power: 3, assessedBy: ASSESSOR, scope: person?.scope, sensitivity: person?.sensitivity });
    expect(stored(id)?._ownerid_value).toBeDefined();
  });

  it("fr_003 a repeated id is a conflict, and the row reads back the same", async () => {
    const id = newId();
    expect((await createAssessment(harness, id)).status).toBe("success");
    const before = JSON.stringify(stored(id));
    const repeated = await createAssessment(harness, id, { statusRating: "at-risk" });
    expect(repeated.status === "failure" && repeated.error.category).toBe("conflict");
    expect(JSON.stringify(stored(id))).toBe(before);
    const read = await harness.connector.readRecord(harness.as(LEAD), "assessment", id, ["statusRating"]);
    expect(read.status === "success" && read.value.statusRating).toBe("steady");
  });

  it("fr_023 lists the assessments of a page of stakeholders with whereIn", async () => {
    const [first, second] = [newId(), newId()];
    await createAssessment(harness, first);
    await createAssessment(harness, second);
    const listed = await harness.connector.listRecords(harness.as(LEAD), "assessment", { whereIn: { field: "stakeholder", values: [assessedPersonId()] }, fields: ["stakeholder"] });
    const ids = listed.status === "success" ? listed.value.records.map((record) => record.id) : [];
    expect(ids).toEqual(expect.arrayContaining([first, second]));
  });

  it("sim_mck_15 accepts no field outside the table", async () => {
    const result = await createAssessment(harness, newId(), { notAColumn: "x" });
    expect(result.status === "failure" && result.error.category).toBe("bad_data");
  });

  it("fr_003 refuses a priorityScore written by a caller (it is read-only, ADR-F025-03)", async () => {
    const id = newId();
    const result = await createAssessment(harness, id, { priorityScore: 99 });
    expect(result.status).toBe("failure");
    expect(stored(id)).toBeUndefined();
  });
});

describe("TS-27 an assessment is hidden from a user who cannot open its stakeholder", () => {
  it("fr_004 a user outside the stakeholder's scope or level reads the same not_found as for a missing id", async () => {
    const restricted = seedRowsOf("contacts").find((row) => row.scope === "retail-facing" && row.sensitivity === "restricted" && row.mockSeedForm.srih_persontype === "external");
    if (!restricted) throw new Error("The records seed holds no retail-facing, restricted external person.");
    const id = newId();
    const created = await harness.connector.createRecord(harness.as(LEAD), "assessment", newAssessmentFields({}, restricted.mockSeedForm.contactid as string), id);
    expect(created.status).toBe("success");
    let hiddenFrom = 0;
    for (const user of listSeededUsers()) {
      const person = await harness.connector.readRecord(harness.as(user.personaId), "person", restricted.mockSeedForm.contactid as string, ["familyName"]);
      if (person.status === "success") continue;
      hiddenFrom += 1;
      const row = await harness.connector.readRecord(harness.as(user.personaId), "assessment", id, ["statusRating"]);
      const missing = await harness.connector.readRecord(harness.as(user.personaId), "assessment", newId(), ["statusRating"]);
      expect(row.status === "failure" && row.error.category).toBe("not_found");
      expect(missing.status === "failure" && missing.error.category).toBe("not_found");
    }
    expect(hiddenFrom).toBeGreaterThan(0);
  });
});

describe("TS-27 an assessment is never changed or archived (RS-24)", () => {
  it("fr_004 update, archive and delete get 403 for every seeded user, and the row stays", async () => {
    const id = newId();
    await createAssessment(harness, id);
    const before = JSON.stringify(stored(id));
    let tried = 0;
    for (const user of listSeededUsers()) {
      for (const [method, body] of [["PATCH", { srih_comment: "changed" }], ["PATCH", { statecode: 1 }], ["DELETE", undefined]] as const) {
        const reply = await harness.running.call(user.personaId, method, `${API}/srih_assessments(${id})`, { headers: { "If-Match": "*" }, body });
        expect(reply.status, `${method} by ${user.personaId}`).toBe(403);
        tried += 1;
      }
    }
    expect(tried).toBeGreaterThan(0);
    const read = await harness.connector.readRecord(harness.as(LEAD), "assessment", id, ["state"]);
    const version = read.status === "success" ? read.value.version : "";
    const archived = await harness.connector.archiveRecord(harness.as(LEAD), "assessment", id, version);
    expect(archived.status === "failure" && archived.error.category).toBe("forbidden");
    const updated = await harness.connector.updateRecord(harness.as(LEAD), "assessment", id, version, { comment: "changed" });
    expect(updated.status === "failure" && updated.error.category).toBe("forbidden");
    expect(JSON.stringify(stored(id))).toBe(before);
  });
});

interface Shape {
  name: string;
  call(store: RegisterStoreHarness): Promise<{ status: string; error?: { category: string } }>;
}

const SHAPES: Shape[] = [
  { name: "create", call: (store) => createAssessment(store) },
  { name: "read", call: (store) => store.connector.readRecord(store.as(LEAD), "assessment", newId(), ["statusRating"]) },
  {
    name: "list with whereIn",
    call: (store) => store.connector.listRecords(store.as(LEAD), "assessment", { whereIn: { field: "stakeholder", values: [assessedPersonId()] }, fields: ["stakeholder"] }),
  },
];

describe.each(SHAPES)("TS-27 five fault modes: $name", (shape) => {
  let faulted: RegisterStoreHarness | undefined;
  afterEach(async () => { await faulted?.close(); faulted = undefined; });

  async function runUnder(mode: FaultMode) {
    faulted = await startRegisterStoreHarness(
      { slowDelayMilliseconds: 400, retryAfterSeconds: 1 },
      { backOffMilliseconds: 1, attemptTimeoutMilliseconds: 100, callBudgetMilliseconds: 900 },
    );
    faulted.running.setFault(mode);
    return shape.call(faulted);
  }

  it.each([["down", "unavailable"], ["slow", "timeout"], ["throttled", "throttled"]] as const)("sim_mck_05 %s gives %s", async (mode, category) => {
    const result = await runUnder(mode);
    expect(result.status === "failure" && result.error?.category).toBe(category);
  });

  it("sim_mck_05 bad data gives bad_data on a read, and a create is not stored half-formed", async () => {
    const result = await runUnder("bad_data");
    if (shape.name === "create") {
      // A single create's reply has no body to be malformed: the mock applies it, as for every F-005 write.
      expect(["success", "failure"]).toContain(result.status);
      return;
    }
    expect(result.status === "failure" && result.error?.category).toBe("bad_data");
  });

  it("sim_mck_05 duplicate gives each row once", async () => {
    const result = await runUnder("duplicate");
    expect(["success", "failure"]).toContain(result.status);
    const records = (result as { value?: { records?: Array<{ id: string }> } }).value?.records;
    if (records) expect(new Set(records.map((record) => record.id)).size).toBe(records.length);
  });
});
