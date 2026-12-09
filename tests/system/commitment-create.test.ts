// F-021 T027 (TS-06; FR-001, FR-002, FS-COM-01, FS-ACC-01, FS-ACC-02, NFR-DAT-06, NFR-SEC-D03, BI-01): `createCommitment` and
// `updateCommitment` through the started system, as each seeded persona. Every expected outcome comes from the answer key
// or from the plan's own users; the fault clause for both doors is in commitment-faults.test.ts.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { sweepProfilePath } from "../support/register-doors";
import { commitmentContractErrors, commitmentDoors, entriesFor, laidCommitment } from "../support/commitment-doors";
import { dateInDays, newCommitmentBody, pageOf, storedState, users, versionOfCommitment } from "../support/commitment-writes";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => { system.records.reset(); });

const create = async (user: string, body: unknown, key?: string) => commitmentDoors.change(system, await system.tokenFor(user), "POST", "", body, { key });
const update = async (user: string, commitmentId: string, body: unknown, version?: string) => {
  const token = await system.tokenFor(user);
  return commitmentDoors.change(system, token, "PATCH", `/${commitmentId}`, body, { version: version ?? await versionOfCommitment(system, token, commitmentId) });
};
const commitmentCount = () => system.records.readRows("srih_commitments").length;

describe("T027 creating a commitment (FR-001, FR-002)", () => {
  it("fr_001 a new commitment is open, owned, dated, placed in the chosen team and level, with its first history", async () => {
    const reply = await create(users().lead, newCommitmentBody({ scope: "retail-facing", sensitivity: "sensitive", description: "Agreed on the call." }));
    expect(reply.status, reply.text).toBe(201);
    expect(commitmentContractErrors("CommitmentRecordView", reply.body)).toEqual([]);
    expect(reply.body).toMatchObject({
      title: newCommitmentBody().title, madeBy: "client", status: "open", dueState: "none", sensitivity: "sensitive", removal: null,
      description: "Agreed on the call.", closureNote: null, closed: null, consulted: [], informed: [], people: [], source: null,
    });
    expect((reply.body.owner as { id: string }).id).toBe(users().lead);
    // The date, the owner and the status each start a history line from nothing (data-model 1.2).
    const history = reply.body.history as Array<{ field: string; fromValue: string | null }>;
    expect(history.map((line) => line.field).sort()).toEqual(["due-date", "owner", "status"]);
    expect(history.every((line) => line.fromValue === null)).toBe(true);
    // The team is never returned; who can open the commitment shows where it was placed.
    expect(reply.text).not.toContain("retail-facing");
    const readers = [await system.tokenFor(users().retailOwner), await system.tokenFor(users().engagerOwner)];
    const statuses = await Promise.all(readers.map(async (token) => (await commitmentDoors.get(system, token, String(reply.body.id))).status));
    expect(statuses).toEqual([200, 404]);
  });

  it("fr_001 in-progress may be chosen at the start, and an empty description, consulted, informed and source are accepted", async () => {
    const reply = await create(users().lead, newCommitmentBody({ status: "in-progress", description: "", consulted: [], informed: [], sourceInteraction: null }));
    expect(reply.status, reply.text).toBe(201);
    expect(reply.body.status).toBe("in-progress");
    expect(commitmentContractErrors("CommitmentRecordView", reply.body)).toEqual([]);
  });

  it("fs_acc_02 who may create follows F-006: an Engager only what they own, others as the key's roles say, and a refusal writes nothing", async () => {
    const asked = [
      { user: users().lead, body: newCommitmentBody(), status: 201 },
      { user: users().steward, body: newCommitmentBody({ owner: users().steward }), status: 201 },
      { user: users().engagerOwner, body: newCommitmentBody({ owner: users().engagerOwner }), status: 201 },
      // An Engager may create only a commitment they own.
      { user: users().engagerOwner, body: newCommitmentBody({ owner: users().lead }), status: 403 },
      { user: users().execFull, body: newCommitmentBody(), status: 403 },
      { user: users().approver, body: newCommitmentBody(), status: 403 },
      { user: users().relOwnerOnly, body: newCommitmentBody(), status: 403 },
      { user: users().admin, body: newCommitmentBody(), status: 403 },
      // A team the user is not in, and a level above their clearance.
      { user: users().engagerOwner, body: newCommitmentBody({ owner: users().engagerOwner, scope: "retail-facing" }), status: 403 },
      { user: users().engagerGeneral, body: newCommitmentBody({ owner: users().engagerGeneral, sensitivity: "restricted" }), status: 403 },
    ];
    for (const [index, { user, body, status }] of asked.entries()) {
      const before = storedState(system);
      const reply = await create(user, body);
      expect(reply.status, `case ${index}: ${reply.text}`).toBe(status);
      if (status === 403) expect(storedState(system), `case ${index} wrote`).toBe(before);
    }
  });

  it("fs_com_01 an invalid or missing value is refused naming the field, and nothing is saved", async () => {
    const without = (field: string) => Object.fromEntries(Object.entries(newCommitmentBody()).filter(([name]) => name !== field));
    const cases: Array<[unknown, string]> = [
      [newCommitmentBody({ title: "" }), "title"], [newCommitmentBody({ title: "   " }), "title"], [newCommitmentBody({ title: "x".repeat(201) }), "title"],
      [newCommitmentBody({ dueDate: "next week" }), "dueDate"], [newCommitmentBody({ dueDate: "2026-02-30" }), "dueDate"], [newCommitmentBody({ dueDate: "" }), "dueDate"],
      [newCommitmentBody({ madeBy: "everyone" }), "madeBy"], [newCommitmentBody({ madeBy: "" }), "madeBy"],
      // "Overdue" is worked out, never stored or chosen (FR-007); done and cancelled are not a way to start.
      [newCommitmentBody({ status: "overdue" }), "status"], [newCommitmentBody({ status: "done" }), "status"], [newCommitmentBody({ status: "" }), "status"],
      [newCommitmentBody({ description: "x".repeat(4001) }), "description"], [newCommitmentBody({ owner: "me" }), "owner"],
      [newCommitmentBody({ scope: "everywhere" }), "scope"], [newCommitmentBody({ sensitivity: "secret" }), "sensitivity"],
      [newCommitmentBody({ closureNote: "done" }), "closureNote"], [newCommitmentBody({ dueDateSetOn: "2026-01-01" }), "dueDateSetOn"],
      [newCommitmentBody({ consulted: Array.from({ length: 21 }, () => "x") }), "consulted"], [newCommitmentBody({ informed: ["not-an-id"] }), "informed"],
      ...["title", "madeBy", "owner", "dueDate", "status", "scope", "sensitivity"].map((field): [unknown, string] => [without(field), field]),
    ];
    const before = commitmentCount();
    for (const [body, field] of cases) {
      const reply = await create(users().lead, body);
      expect([reply.status, reply.body.field], `${field}: ${reply.text}`).toEqual([400, field]);
    }
    expect(commitmentCount()).toBe(before);
  });

  it("fr_001 a name that is no hub user, and a source or person the user may not open, are refused naming the property", async () => {
    const before = storedState(system);
    const unknownId = "00000000-0000-4000-8000-000000000001";
    const cases: Array<[Record<string, unknown>, string]> = [
      [{ consulted: [unknownId] }, "consulted"], [{ informed: [unknownId] }, "informed"],
      [{ sourceInteraction: unknownId }, "sourceInteraction"], [{ people: [{ person: unknownId, role: unknownId }] }, "people"],
    ];
    for (const [changes, field] of cases) {
      const reply = await create(users().lead, newCommitmentBody(changes));
      expect([reply.status, reply.body.field], `${field}: ${reply.text}`).toEqual([400, field]);
    }
    expect(storedState(system)).toBe(before);
  });

  it("fr_005 an owner who may not own the commitment is refused naming owner", async () => {
    // An Executive can see commitments but not change them, so cannot own one.
    const reply = await create(users().lead, newCommitmentBody({ owner: users().execFull }));
    expect([reply.status, reply.body.field], reply.text).toEqual([400, "owner"]);
  });
});

describe("T027 changing a commitment (FR-001, FR-004)", () => {
  const ready = () => laidCommitment("COM-RACI");

  it("fr_001 title, made by, description and due date change, and a new due date writes one due-date history line", async () => {
    const token = await system.tokenFor(users().lead);
    const before = await pageOf(system, token, ready().id);
    const reply = await update(users().lead, ready().id, { title: "Agree the glossary", madeBy: "stakeholder", description: "New wording.", dueDate: dateInDays(30) });
    expect(reply.status, reply.text).toBe(200);
    expect(commitmentContractErrors("CommitmentRecordView", reply.body)).toEqual([]);
    expect(reply.body).toMatchObject({ title: "Agree the glossary", madeBy: "stakeholder", description: "New wording.", dueDate: dateInDays(30) });
    const lines = (reply.body.history as Array<{ field: string }>).filter((line) => line.field === "due-date");
    expect(lines.length).toBe(before.history.filter((line) => line.field === "due-date").length + 1);
  });

  it("fr_001 a change that sends no new due date writes no history line, and a description can be emptied", async () => {
    const token = await system.tokenFor(users().lead);
    const before = await pageOf(system, token, ready().id);
    const reply = await update(users().lead, ready().id, { description: null, dueDate: before.dueDate });
    expect(reply.status, reply.text).toBe(200);
    expect(reply.body.description).toBeNull();
    expect((reply.body.history as unknown[]).length).toBe(before.history.length);
  });

  it("fr_001 only the four editable properties are accepted, at least one", async () => {
    for (const [body, field] of [[{}, "body"], [{ status: "done" }, "status"], [{ owner: users().lead }, "owner"], [{ sensitivity: "restricted" }, "sensitivity"], [{ title: "" }, "title"], [{ dueDate: "soon" }, "dueDate"]] as const) {
      const reply = await update(users().lead, ready().id, body);
      expect([reply.status, reply.body.field], `${field}: ${reply.text}`).toEqual([400, field]);
    }
  });

  it("fs_acc_02 the key's update outcomes hold, and a refused update writes nothing", async () => {
    let checked = 0;
    for (const entry of entriesFor("COM-RACI", "COM-OWN", "COM-OWNER-CHANGED", "COM-SOFTDEL", "COM-ARCHIVED")) {
      for (const outcome of (entry.writes ?? []).filter((candidate) => candidate.action === "update")) {
        system.records.reset();
        const commitmentId = laidCommitment(entry.caseId).id;
        const token = await system.tokenFor(entry.seededUser);
        // A user who may not open it has no version; any value shows the door refuses before using it.
        const page = await commitmentDoors.get(system, token, commitmentId);
        const before = storedState(system);
        const reply = await commitmentDoors.change(system, token, "PATCH", `/${commitmentId}`, { description: "Changed by a test." }, { version: String(page.body?.version ?? "1") });
        const expected = outcome.allowed ? 200 : outcome.reason === "commitment_removed" ? 400 : 403;
        expect(reply.status, `${entry.caseId} ${entry.seededUser}: ${reply.text}`).toBe(expected);
        if (!outcome.allowed) expect(storedState(system)).toBe(before);
        checked += 1;
      }
    }
    expect(checked).toBeGreaterThan(20);
  }, 120_000);

  it("nfr_dat_06 a stale If-Match is 412 and the other change is kept", async () => {
    const token = await system.tokenFor(users().lead);
    const version = await versionOfCommitment(system, token, ready().id);
    expect((await update(users().lead, ready().id, { description: "First." }, version)).status).toBe(200);
    const late = await update(users().lead, ready().id, { description: "Second." }, version);
    expect([late.status, late.body.type]).toEqual([412, "urn:srih:problem:conflict"]);
    expect((await pageOf(system, token, ready().id)).description).toBe("First.");
  });

  it("nfr_sec_d03 a repeat by a user who has since lost the right is refused", async () => {
    const owned = laidCommitment("COM-OWN-ENGAGER");
    const token = await system.tokenFor(users().engagerOwner);
    const version = await versionOfCommitment(system, token, owned.id);
    const key = randomUUID(); // fresh each run: a fixed literal trips the secret scan (generic-api-key)
    const send = () => commitmentDoors.change(system, token, "PATCH", `/${owned.id}`, { description: "Once." }, { version, key });
    expect((await send()).status).toBe(200);
    system.records.changeUserAccess(users().engagerOwner, { scopes: [] });
    const repeat = await send();
    expect([403, 404], repeat.text).toContain(repeat.status);
  });
});
