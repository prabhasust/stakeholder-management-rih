// F-022 T010 (T-AUDIT-02; FR-037, SC-009, NFR-003, SIM-MCK-05, SIM-MCK-16; threat R3): a write sent straight to the store through
// the connector and refused by the records mock's rules RS-39 and RS-41 to RS-44 (the plan's RS-21 and RS-23 to RS-26) makes the
// mock write one access-log entry, outcome `refused`, the action the write was, the record it named and no wording. A refused
// action call writes one too. An accepted direct write of an allowed column writes none of its own. The same case list is run in
// sandbox by a person before the refusal of record-store-delta.md section 4 is lifted.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { scopeOptionOf, sensitivityOptionOf } from "../../mocks/record-store/columns";
import { API } from "../support/records-mock-client";
import { startRegisterStoreHarness, type RegisterStoreHarness } from "../support/register-store-harness";
import { APPROVER, buildWorld, change, hubIdOf, LEAD, logEntriesFor, OWNER, rowOf, versionOf, VERSIONS, POSITIONS } from "../support/f022-position-world";

let harness: RegisterStoreHarness;
beforeAll(async () => { harness = await startRegisterStoreHarness(); });
afterAll(async () => { await harness.close(); });

const running = () => harness.running;
const failureOf = (result: { status: string; error?: { category: string; reason?: string } }) => (result.status === "failure" ? result.error : undefined);

/** Every field name an entry holds that could carry wording: none may exist. */
const WORDING_COLUMNS = /body|title|comment|wording|text|note/i;

function expectOneRefusedEntry(recordId: string, expected: { action: "create" | "edit"; table: string }): void {
  const entries = logEntriesFor(running(), recordId);
  expect(entries).toHaveLength(1);
  expect(entries[0]).toMatchObject({ srih_action: expected.action, srih_outcome: "refused", srih_recordtable: expected.table, srih_recordcount: 1 });
  expect(entries[0].srih_detail).toBeUndefined();
  expect(Object.keys(entries[0]).filter((name) => WORDING_COLUMNS.test(name))).toEqual([]);
}

describe("T-AUDIT-02 a refused direct write through the connector is recorded by the mock", () => {
  it("fr_037 a status change of a version", async () => {
    const world = buildWorld(running(), { positionStatus: "approved", version: "draft" });
    const result = await harness.connector.updateRecord(harness.as(OWNER), "position-version", world.versionId as string, versionOf(running(), VERSIONS, world.versionId as string), { status: "approved" });
    expect(failureOf(result)?.category).toBe("bad_data");
    expect(rowOf(running(), VERSIONS, world.versionId as string)?.srih_status).toBe("draft");
    expectOneRefusedEntry(world.versionId as string, { action: "edit", table: "srih_positionversion" });
  });

  it("fr_037 an edit of an In review version", async () => {
    const world = buildWorld(running(), { positionStatus: "approved", version: "in-review", approver: APPROVER });
    const result = await harness.connector.updateRecord(harness.as(OWNER), "position-version", world.versionId as string, versionOf(running(), VERSIONS, world.versionId as string), { body: "Sneaked in wording." });
    expect(failureOf(result)).toMatchObject({ category: "refused", reason: "version_locked", retryable: false });
    expectOneRefusedEntry(world.versionId as string, { action: "edit", table: "srih_positionversion" });
    expect(JSON.stringify(logEntriesFor(running(), world.versionId as string))).not.toContain("Sneaked in wording.");
  });

  it("fr_037 a position's title", async () => {
    const world = buildWorld(running(), { positionStatus: "approved" });
    const result = await harness.connector.updateRecord(harness.as(OWNER), "position", world.positionId, versionOf(running(), POSITIONS, world.positionId), { title: "Renamed from outside the lifecycle" });
    expect(failureOf(result)?.category).toBe("bad_data");
    expectOneRefusedEntry(world.positionId, { action: "edit", table: "srih_position" });
    expect(JSON.stringify(logEntriesFor(running(), world.positionId))).not.toContain("Renamed");
  });

  it("fr_037 a write to a return reason", async () => {
    const world = buildWorld(running(), { positionStatus: "approved", version: "in-review", approver: APPROVER });
    const id = randomUUID();
    // The connector has no operation for a return reason (it is not one of its tables: only the store's action writes one), so
    // the write is sent to the mock directly, as a caller who bypasses the connector would send it.
    const reply = await running().call(LEAD, "PATCH", `${API}/srih_positionreturns(${id})`, {
      headers: { "If-None-Match": "*" },
      body: {
        "srih_position@odata.bind": `/${POSITIONS}(${world.positionId})`, "srih_positionversion@odata.bind": `/${VERSIONS}(${world.versionId})`,
        srih_submissionnumber: 1, srih_returnkind: "approver-return", srih_comment: "Forged reason.",
        "srih_returnedby@odata.bind": `/systemusers(${hubIdOf(LEAD)})`, srih_returnedon: "2026-12-01T00:00:00.000Z",
      },
    });
    expect(reply.status).toBe(403);
    expect(rowOf(running(), "srih_positionreturns", id)).toBeUndefined();
    expectOneRefusedEntry(id, { action: "create", table: "srih_positionreturn" });
    expect(JSON.stringify(logEntriesFor(running(), id))).not.toContain("Forged reason.");
  });

  it("fr_037 a second relation row for the same issue and interaction", async () => {
    const [network, general] = [scopeOptionOf("network"), sensitivityOptionOf("general")];
    const issue = running().mock.readRows(running().run.runId, "srih_issues").find((row) => row.srih_scope === network && row.srih_sensitivity === general);
    const interaction = running().mock.readRows(running().run.runId, "srih_interactions").find((row) => row.srih_scope === network && row.srih_sensitivity === general && row.srih_status !== "draft");
    if (!issue || !interaction) throw new Error("The seed holds no network, general issue and interaction.");
    const fields = { issue: String(issue.srih_issueid), interaction: String(interaction.srih_interactionid) };
    const first = randomUUID();
    const second = randomUUID();
    expect((await harness.connector.createRecord(harness.as(LEAD), "issue-interaction", fields, first)).status).toBe("success");
    expect(logEntriesFor(running(), first)).toHaveLength(0);
    const result = await harness.connector.createRecord(harness.as(LEAD), "issue-interaction", fields, second);
    expect(result.status).toBe("failure");
    expectOneRefusedEntry(second, { action: "create", table: "srih_issueinteraction" });
  });

  it("fr_037 a direct write blocked by an open version (RS-41)", async () => {
    const world = buildWorld(running(), { positionStatus: "approved", version: "draft" });
    const result = await harness.connector.updateRecord(harness.as(LEAD), "position", world.positionId, versionOf(running(), POSITIONS, world.positionId), { nextReviewDate: "2027-06-30" });
    expect(failureOf(result)).toMatchObject({ category: "refused", reason: "change_in_progress" });
    expectOneRefusedEntry(world.positionId, { action: "edit", table: "srih_position" });
  });

  it("fr_037 a refused action call", async () => {
    const world = buildWorld(running(), { positionStatus: "approved", version: "in-review", approver: APPROVER, authors: [OWNER, APPROVER] });
    const refused = await change(running(), APPROVER, world, { Change: "approve", VersionId: world.versionId, SubmissionNumber: 1 });
    expect(refused.status).toBe(409);
    const entries = logEntriesFor(running(), world.versionId as string);
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({ srih_action: "approve", srih_outcome: "refused", srih_recordtable: "srih_positionversion" });
  });

  it("fr_037 an accepted direct write of an allowed column writes none of its own", async () => {
    const world = buildWorld(running(), { positionStatus: "approved" });
    const before = running().mock.readRows(running().run.runId, "srih_accesslogentries").length;
    const result = await harness.connector.updateRecord(harness.as(OWNER), "position", world.positionId, versionOf(running(), POSITIONS, world.positionId), { nextReviewDate: "2027-06-30" });
    expect(result.status).toBe("success");
    expect(running().mock.readRows(running().run.runId, "srih_accesslogentries").length).toBe(before);
  });

  it("fr_037 a refused write inside a change set keeps its entry although the change set is undone", async () => {
    const free = buildWorld(running(), { positionStatus: "approved" });
    const blocked = buildWorld(running(), { positionStatus: "approved", version: "draft" });
    const freeBefore = rowOf(running(), POSITIONS, free.positionId);
    const result = await harness.connector.applyChangeSet(harness.as(LEAD), [
      { action: "update", table: "position", id: free.positionId, version: versionOf(running(), POSITIONS, free.positionId), changes: { nextReviewDate: "2027-01-01" } },
      { action: "update", table: "position", id: blocked.positionId, version: versionOf(running(), POSITIONS, blocked.positionId), changes: { nextReviewDate: "2027-02-02" } },
    ]);
    expect(result.status).toBe("failure");
    expect(rowOf(running(), POSITIONS, free.positionId)).toEqual(freeBefore);
    expect(logEntriesFor(running(), blocked.positionId).filter((entry) => entry.srih_outcome === "refused")).toHaveLength(1);
    expect(logEntriesFor(running(), free.positionId)).toHaveLength(0);
  });
});
