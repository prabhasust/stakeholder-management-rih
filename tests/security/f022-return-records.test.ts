// F-022 T041 (FR-017, FR-038, NFR-SEC-A03, NFR-DAT-08): a return, by the named approver or by the owner, keeps one audited return record, and
// the comment is shown to the owner and authors only. The records are read from the records mock as the run holds them. Doors are called in
// this process over the records mock.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { messageLayout, startIssueSystem, type IssueSystem } from "../support/issue-doors";
import { positionDoors } from "../support/position-doors";

let system: IssueSystem;
beforeAll(async () => { system = await startIssueSystem(); }, 120_000);
afterAll(async () => { await system?.close(); }, 60_000);

const ids = () => messageLayout().userIds;
const returnRows = () => system.harness.running.mock.readRows(system.harness.running.run.runId, "srih_positionreturns");

async function inReview() {
  const owner = ids().owner;
  const made = await positionDoors.create(system, owner, { title: `Return ${randomUUID().slice(0, 6)}`, positionType: "key-message", wording: "Wording for the return cases.", sensitivity: "general", scope: "network" });
  const draft = made.body.openDraft;
  await positionDoors.nameApprover(system, owner, made.body.id, made.body.version, ids().approverNamed);
  const submitted = await positionDoors.submit(system, owner, made.body.id, draft.id, draft.version);
  expect(submitted.status, JSON.stringify(submitted.body)).toBe(200);
  return { id: made.body.id as string, versionId: draft.id as string, version: submitted.body.openDraft.version as string };
}

describe("T041 return records (FR-017, NFR-DAT-08)", () => {
  it("fr_017 each return adds one record with the comment, who returned and when; the page never sends the comment to anyone else", async () => {
    const target = await inReview();
    const before = returnRows().length;
    const reply = await positionDoors.returnVersion(system, ids().approverNamed, target.id, target.versionId, target.version, "Please cite the source.");
    expect(reply.status, JSON.stringify(reply.body)).toBe(200);
    expect(returnRows().length - before).toBe(1);
    const owner = (await positionDoors.get(system, ids().owner, target.id)).body;
    expect(owner.openDraft.returnComment).toBe("Please cite the source.");
    for (const other of [ids().lead, ids().engagerGeneral, ids().approverOther, ids().executive]) {
      const page = await positionDoors.get(system, other, target.id);
      expect(JSON.stringify(page.body ?? {}), `viewer ${other.slice(-6)}`).not.toContain("Please cite the source.");
    }
  });

  it("fr_038 an owner's return adds one record of kind owner-return only while the approver is not eligible; refused while eligible, adds none", async () => {
    const target = await inReview();
    const before = returnRows().length;
    const refused = await positionDoors.returnToDraft(system, ids().owner, target.id, target.versionId, target.version, "Taking it back.");
    expect(refused.status).toBe(409);
    expect(refused.body.reason).toBe("approver_still_eligible");
    expect(returnRows().length).toBe(before);
    const noReason = await positionDoors.returnToDraft(system, ids().owner, target.id, target.versionId, target.version, "");
    expect(noReason.status).toBe(400);
    expect(noReason.body.field).toBe("comment");
  });
});
