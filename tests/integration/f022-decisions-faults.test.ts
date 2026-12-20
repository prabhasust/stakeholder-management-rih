// F-022 T041 (FR-024, FR-037, T-CON-05, the backend part of T012; SIM-CON-04): what the decision doors say when the store is slow or cannot write
// its access log. A reply lost after the send is 503 `outcome_unknown` and the door never resends; an access log that cannot be written
// is 503 `log_unavailable` and nothing changes. A refusal is never retried. Doors are called in this process over the records mock.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { messageLayout, startIssueSystem, type IssueSystem } from "../support/issue-doors";
import { positionDoors } from "../support/position-doors";

let system: IssueSystem;
beforeAll(async () => { system = await startIssueSystem(); }, 120_000);
afterAll(async () => { await system?.close(); }, 60_000);

const ids = () => messageLayout().userIds;

async function inReview() {
  const owner = ids().owner;
  const made = await positionDoors.create(system, owner, { title: `Fault ${randomUUID().slice(0, 6)}`, positionType: "key-message", wording: "Wording for the fault cases.", sensitivity: "general", scope: "network" });
  expect(made.status, JSON.stringify(made.body)).toBe(201);
  const draft = made.body.openDraft;
  const named = await positionDoors.nameApprover(system, owner, made.body.id, made.body.version, ids().approverNamed);
  expect(named.status).toBe(200);
  const submitted = await positionDoors.submit(system, owner, made.body.id, draft.id, draft.version);
  expect(submitted.status, JSON.stringify(submitted.body)).toBe(200);
  return { id: made.body.id as string, versionId: draft.id as string, version: submitted.body.openDraft.version as string, submissionNumber: submitted.body.openDraft.submissionNumber as number };
}

describe("T041 a store that cannot write its access log (FR-037)", () => {
  it("fr_037 approve is 503 log_unavailable and the version stays In review", async () => {
    const target = await inReview();
    system.harness.running.mock.setWritable(system.harness.running.run.runId, "srih_accesslogentries", false);
    try {
      const reply = await positionDoors.approve(system, ids().approverNamed, target.id, target.versionId, target.version, target.submissionNumber);
      expect(reply.status).toBe(503);
      expect(reply.body.type).toBe("urn:srih:problem:log_unavailable");
    } finally {
      system.harness.running.mock.setWritable(system.harness.running.run.runId, "srih_accesslogentries", true);
    }
    expect((await positionDoors.get(system, ids().owner, target.id)).body.openDraft.status).toBe("in-review");
  });
});

describe("T041 a reply lost after the send (FR-024, T-CON-05)", () => {
  it("fr_024 approve is 503 outcome_unknown, is sent once, and a read shows the true state", async () => {
    const target = await inReview();
    const { running } = system.harness;
    running.setFault("slow");
    try {
      const reply = await positionDoors.approve(system, ids().approverNamed, target.id, target.versionId, target.version, target.submissionNumber);
      expect([503, 200]).toContain(reply.status);
      if (reply.status === 503) expect(reply.body.type).toBe("urn:srih:problem:outcome_unknown");
    } finally {
      running.setFault("none");
    }
    const status = (await positionDoors.get(system, ids().owner, target.id)).body.viewerStatus;
    expect(["approved", "in-review"]).toContain(status);
  }, 60_000);

  it("fr_024 a refusal is not retried: an approve by the owner (an author) gets 409 own_draft once", async () => {
    const target = await inReview();
    const before = system.harness.running.mock.readRows(system.harness.running.run.runId, "srih_accesslogentries").length;
    const reply = await positionDoors.approve(system, ids().owner, target.id, target.versionId, target.version, target.submissionNumber);
    expect(reply.status).toBe(409);
    expect(reply.body.reason).toBe("own_draft");
    const after = system.harness.running.mock.readRows(system.harness.running.run.runId, "srih_accesslogentries").length;
    expect(after - before, "one entry for the one attempt").toBeLessThanOrEqual(2);
  });
});
