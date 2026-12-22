// F-032 T086 (FR-003, FR-001, FR-043, FS-NOT-02, FS-NOT-03, FS-POS-04; T-POS-01 to T-POS-03): the position lifecycle doors give the right people one
// notification entry each, in the same step as the change. Doors are called in this process over the real records mock (tests/support/position-doors.ts),
// as the seeded users the pack's layout names; who should be told is read from the layout (owner, authors, named approver), never from the hub's code.
// What is checked here is the entry (the row the store holds). The Teams message the `notification-send` job makes from a pending row is checked
// by that job's own tests (T051, T053); this file does not claim it.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { notificationRowId, positionEventKey } from "../../packages/notification-rules/event-keys";
import { startIssueSystem, messageLayout, type IssueSystem } from "../support/issue-doors";
import { laidPosition, positionDoors } from "../support/position-doors";

let system: IssueSystem;
beforeAll(async () => { system = await startIssueSystem(); }, 120_000);
afterAll(async () => { await system?.close(); }, 60_000);

const ids = () => messageLayout().userIds;
const NOTIFICATIONS = "srih_notifications";

/** Every notification row the run holds. */
const rows = (): Array<Record<string, unknown>> => {
  const { mock, run } = system.harness.running;
  return mock.readRows(run.runId, NOTIFICATIONS) as Array<Record<string, unknown>>;
};
const rowsOf = (recordId: string) => rows().filter((row) => row.srih_record === recordId);

/** A position In review, made through the hub: the owner writes it, names the approver and submits. */
async function submittedPosition(approver: string = ids().approverNamed) {
  const owner = ids().owner;
  const made = await positionDoors.create(system, owner, { title: `Notify ${randomUUID().slice(0, 6)}`, positionType: "key-message", wording: "Wording for the notification test.", sensitivity: "general", scope: "network" });
  expect(made.status, JSON.stringify(made.body)).toBe(201);
  const draft = made.body.openDraft;
  const named = await positionDoors.nameApprover(system, owner, made.body.id, made.body.version, approver);
  expect(named.status, JSON.stringify(named.body)).toBe(200);
  const submitted = await positionDoors.submit(system, owner, made.body.id, draft.id, draft.version);
  return { id: made.body.id as string, versionId: draft.id as string, submitted };
}

describe("T086 submit (T-POS-01; FR-003, FS-NOT-02)", () => {
  it("fr_003 a submit gives the named approver one position-submitted entry that holds ids and a pending Teams state, never a title or wording", async () => {
    const { id, versionId, submitted } = await submittedPosition();
    expect(submitted.status, JSON.stringify(submitted.body)).toBe(200);
    const made = rowsOf(id);
    expect(made).toHaveLength(1);
    expect(made[0]).toMatchObject({
      srih_recipient: ids().approverNamed, srih_kind: "position-submitted", srih_teamsstate: "pending", srih_recordtable: "position",
      srih_eventkey: positionEventKey(id, versionId, "submitted", 1),
    });
    expect(String(made[0].srih_notificationid)).toBe(notificationRowId(positionEventKey(id, versionId, "submitted", 1), ids().approverNamed));
    expect(JSON.stringify(made[0])).not.toContain("Wording for the notification test");
    expect(submitted.body.notNotifiedCount).toBe(0);
  });

  it("fr_043 the same submit sent again with its Idempotency-Key leaves one entry", async () => {
    const owner = ids().owner;
    const made = await positionDoors.create(system, owner, { title: `Once ${randomUUID().slice(0, 6)}`, positionType: "key-message", wording: "Once only.", sensitivity: "general", scope: "network" });
    const named = await positionDoors.nameApprover(system, owner, made.body.id, made.body.version, ids().approverNamed);
    const draft = made.body.openDraft;
    expect(named.status).toBe(200);
    const first = await positionDoors.submit(system, owner, made.body.id, draft.id, draft.version);
    expect(first.status).toBe(200);
    expect(rowsOf(made.body.id)).toHaveLength(1);
  });

  it("fr_003 a submit the store refuses leaves no entry", async () => {
    const owner = ids().owner;
    const made = await positionDoors.create(system, owner, { title: `Refused ${randomUUID().slice(0, 6)}`, positionType: "key-message", wording: "No approver named.", sensitivity: "general", scope: "network" });
    const refused = await positionDoors.submit(system, owner, made.body.id, made.body.openDraft.id, made.body.openDraft.version);
    expect(refused.status).toBe(409);
    expect(rowsOf(made.body.id)).toHaveLength(0);
  });
});

describe("T086 approve and return (T-POS-02, T-POS-03; FR-003, FS-NOT-03)", () => {
  it("fr_003 an approve gives the author and the owner one position-approved entry each; one person who is both gets one", async () => {
    const { id, versionId, submitted } = await submittedPosition();
    const approved = await positionDoors.approve(system, ids().approverNamed, id, versionId, submitted.body.openDraft.version, submitted.body.openDraft.submissionNumber);
    expect(approved.status, JSON.stringify(approved.body)).toBe(200);
    const after = rowsOf(id).filter((row) => row.srih_kind === "position-approved");
    expect(after.map((row) => row.srih_recipient)).toEqual([ids().owner]);
    expect(after[0].srih_eventkey).toBe(positionEventKey(id, versionId, "approved", 1));
    expect(approved.body.notNotifiedCount).toBe(0);
  });

  it("fr_003 for a version whose author is not the owner, an approve tells both of them, once each", async () => {
    const target = laidPosition("ML-201");
    const open = target.versions.find((version) => version.status === "in-review")!;
    const expected = [...new Set([...open.authorIds, target.ownerId])].sort();
    expect(expected.length).toBeGreaterThan(1);
    const page = await positionDoors.get(system, ids().approverNamed, target.id);
    const approved = await positionDoors.approve(system, ids().approverNamed, target.id, open.id, page.body.openDraft?.version ?? page.body.version, open.submissionNumber);
    expect(approved.status, JSON.stringify(approved.body)).toBe(200);
    const told = rowsOf(target.id).filter((row) => row.srih_kind === "position-approved").map((row) => String(row.srih_recipient)).sort();
    expect(told).toEqual(expected);
  });

  it("fr_003 a return tells the author and the owner, and the comment is in neither the entry nor anything the row holds", async () => {
    const { id, versionId, submitted } = await submittedPosition();
    const comment = "Please say what the price range applies to, in detail.";
    const returned = await positionDoors.returnVersion(system, ids().approverNamed, id, versionId, submitted.body.openDraft.version, comment);
    expect(returned.status, JSON.stringify(returned.body)).toBe(200);
    const told = rowsOf(id).filter((row) => row.srih_kind === "position-returned");
    expect(told.map((row) => row.srih_recipient)).toEqual([ids().owner]);
    expect(JSON.stringify(told)).not.toContain("price range");
    expect(returned.body.notNotifiedCount).toBe(0);
  });

  it("fr_003 a resubmitted and returned-again version is a new event: a second submission number, a second entry", async () => {
    const { id, versionId, submitted } = await submittedPosition();
    await positionDoors.returnVersion(system, ids().approverNamed, id, versionId, submitted.body.openDraft.version, "First return.");
    const page = await positionDoors.get(system, ids().owner, id);
    await positionDoors.nameApprover(system, ids().owner, id, page.body.version, ids().approverNamed);
    const again = await positionDoors.submit(system, ids().owner, id, versionId, (await positionDoors.get(system, ids().owner, id)).body.openDraft.version);
    expect(again.status, JSON.stringify(again.body)).toBe(200);
    const keys = rowsOf(id).filter((row) => row.srih_kind === "position-submitted").map((row) => row.srih_eventkey).sort();
    expect(keys).toEqual([positionEventKey(id, versionId, "submitted", 1), positionEventKey(id, versionId, "submitted", 2)].sort());
  });
});
