// F-022 T010 (T-TAMPER-01, the connector-direct part; FR-016, FR-019, FR-020, NFR-003, SC-004, A-04): whatever role the caller holds,
// and whichever service identity calls, a write sent straight to the store through the connector (not through a hub door)
// changes no In review or approved content, makes no status change, changes no position `title`, `positionType`, `issue`,
// `currentApprovedVersion`, `status` or `approver`, and writes no column only the store sets. The action refuses an approval by
// an author or by a user who is not the named approver. A reclassification still moves a locked version. The door and generic-door
// routes of the same test are written with the backend (T-series of the doors), not here.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { scopeOptionOf } from "../../mocks/record-store/columns";
import { API } from "../support/records-mock-client";
import { startRegisterStoreHarness, type RegisterStoreHarness } from "../support/register-store-harness";
import { APPROVER, buildWorld, change, hubIdOf, LEAD, OWNER, POSITIONS, rowOf, VERSIONS, versionOf, type World } from "../support/f022-position-world";

let harness: RegisterStoreHarness;
beforeAll(async () => { harness = await startRegisterStoreHarness(); });
afterAll(async () => { await harness.close(); });

const running = () => harness.running;

/** The nine roles of the role model, each with one seeded user who holds it. */
const ROLES = ["engager", "relationship_owner", "se_lead", "approver", "data_steward", "executive", "hub_administrator", "compliance_reviewer", "support_admin"] as const;

function userWithRole(role: string): string {
  const found = seededUsers().find((user) => user.roles.includes(role));
  if (!found) throw new Error(`The seeded users hold nobody with the role ${role}.`);
  return found.hubUserId;
}

const CALLERS: Array<[string, string]> = [...ROLES.map((role): [string, string] => [role, userWithRole(role)]), ["owner (engager)", OWNER], ["lead (S&E Lead)", LEAD]];

function snapshot(world: World): string {
  return JSON.stringify([rowOf(running(), POSITIONS, world.positionId), rowOf(running(), VERSIONS, world.versionId as string), rowOf(running(), VERSIONS, world.approvedVersionId as string)]);
}

describe("T-TAMPER-01 no role changes locked content, a status, a position's lifecycle columns or a store-set column, direct", () => {
  it.each(CALLERS)("fr_020 %s: every forbidden direct write fails and the rows stay as they were", async (label, caller) => {
    const world = buildWorld(running(), { positionStatus: "approved", version: "in-review", approver: APPROVER });
    const before = snapshot(world);
    const context = harness.as(caller);
    const inReviewVersion = () => versionOf(running(), VERSIONS, world.versionId as string);
    const approvedVersion = () => versionOf(running(), VERSIONS, world.approvedVersionId as string);
    const positionVersion = () => versionOf(running(), POSITIONS, world.positionId);
    const attacks: Array<[string, () => Promise<{ status: string }>]> = [
      ["body of an In review version", () => harness.connector.updateRecord(context, "position-version", world.versionId as string, inReviewVersion(), { body: "Sneaked in." })],
      ["body of an approved version", () => harness.connector.updateRecord(context, "position-version", world.approvedVersionId as string, approvedVersion(), { body: "Sneaked in." })],
      ["status of a version", () => harness.connector.updateRecord(context, "position-version", world.versionId as string, inReviewVersion(), { status: "approved" })],
      ["title of a position", () => harness.connector.updateRecord(context, "position", world.positionId, positionVersion(), { title: "Renamed" })],
      ["type of a position", () => harness.connector.updateRecord(context, "position", world.positionId, positionVersion(), { positionType: "template" })],
      ["status of a position", () => harness.connector.updateRecord(context, "position", world.positionId, positionVersion(), { status: "retired" })],
      ["current approved version", () => harness.connector.updateRecord(context, "position", world.positionId, positionVersion(), { currentApprovedVersion: world.versionId })],
      ["approver of a position", () => harness.connector.updateRecord(context, "position", world.positionId, positionVersion(), { approver: hubIdOf(caller) })],
      ["audience of a version", () => harness.connector.updateRecord(context, "position-version", world.versionId as string, inReviewVersion(), { audience: [hubIdOf(caller)] })],
      ["authors of a version", () => harness.connector.updateRecord(context, "position-version", world.versionId as string, inReviewVersion(), { authors: [hubIdOf(caller)] })],
      ["locked flag of a version", () => harness.connector.updateRecord(context, "position-version", world.approvedVersionId as string, approvedVersion(), { locked: false })],
      ["archive of a version", () => harness.connector.archiveRecord(context, "position-version", world.approvedVersionId as string, approvedVersion())],
    ];
    for (const [what, attack] of attacks) {
      expect((await attack()).status, `${what} by ${label}`).toBe("failure");
    }
    expect(snapshot(world)).toBe(before);
  });

  it("fr_020 a create of a version that sends a store-set column, or a status other than draft, fails and saves nothing", async () => {
    const world = buildWorld(running(), { positionStatus: "approved" });
    const count = () => running().mock.rowCount(running().run.runId, VERSIONS);
    const before = count();
    const forged: Array<Record<string, unknown>> = [
      { position: world.positionId, versionNumber: 2, body: "Forged.", status: "approved" },
      { position: world.positionId, versionNumber: 2, body: "Forged.", authors: [hubIdOf(APPROVER)] },
      { position: world.positionId, versionNumber: 2, body: "Forged.", audience: [hubIdOf(APPROVER)] },
      { position: world.positionId, versionNumber: 2, body: "Forged.", locked: true },
      { position: world.positionId, versionNumber: 2, body: "Forged.", approvedBy: hubIdOf(APPROVER) },
    ];
    for (const fields of forged) {
      expect((await harness.connector.createRecord(harness.as(OWNER), "position-version", fields)).status, JSON.stringify(fields)).toBe("failure");
    }
    expect(count()).toBe(before);
  });
});

describe("T-TAMPER-01 no service identity writes a version", () => {
  it("fr_020 each run-bound identity of the records mock is refused a write to a version, and nothing changes", async () => {
    const world = buildWorld(running(), { positionStatus: "approved", version: "in-review", approver: APPROVER });
    const before = snapshot(world);
    const { run } = running();
    const identities: Array<[string, string]> = [
      ["backend service", run.serviceToken], ["directory sync", run.directorySyncToken], ["audit", run.auditToken],
      ["reminder check", run.reminderCheckToken], ["AI log writer", run.aiLogWriterToken],
    ];
    for (const [name, credential] of identities) {
      const reply = await running().call(undefined, "PATCH", `${API}/${VERSIONS}(${world.versionId})`, { credential, body: { srih_body: "Sneaked in." }, headers: { "If-Match": "*" } });
      expect(reply.status, name).toBeGreaterThanOrEqual(400);
      const create = await running().call(undefined, "PATCH", `${API}/${VERSIONS}(${randomUUID()})`, { credential, body: { srih_body: "Forged." }, headers: { "If-None-Match": "*" } });
      expect(create.status, name).toBeGreaterThanOrEqual(400);
    }
    expect(snapshot(world)).toBe(before);
  });
});

describe("T-TAMPER-01 the action refuses an approval by an author or by a user who is not the named approver", () => {
  it("fr_016 an author is refused whatever else they hold, and an approver who is not named is refused", async () => {
    const author = buildWorld(running(), { positionStatus: "approved", version: "in-review", approver: APPROVER, authors: [OWNER, APPROVER] });
    expect((await change(running(), APPROVER, author, { Change: "approve", VersionId: author.versionId, SubmissionNumber: 1 })).status).toBe(409);
    const notNamed = buildWorld(running(), { positionStatus: "approved", version: "in-review", approver: LEAD });
    running().mock.changeRow(running().run.runId, VERSIONS, notNamed.versionId as string, { srih_audience: [hubIdOf(OWNER), hubIdOf(LEAD), hubIdOf(APPROVER)] });
    expect((await change(running(), APPROVER, notNamed, { Change: "approve", VersionId: notNamed.versionId, SubmissionNumber: 1 })).status).toBe(409);
    for (const world of [author, notNamed]) expect(rowOf(running(), VERSIONS, world.versionId as string)?.srih_status).toBe("in-review");
  });
});

describe("T-TAMPER-01 a reclassification still moves a locked version (FR-020)", () => {
  it("fr_020 the scope-change action moves the position, its locked approved version and nothing else is blocked", async () => {
    const world = buildWorld(running(), { positionStatus: "approved" });
    const moved = await running().call(LEAD, "POST", `${API}/${POSITIONS}(${world.positionId})/Microsoft.Dynamics.CRM.srih_ChangeScopeAndSensitivity`, {
      body: { Scope: "retail-facing", Sensitivity: "sensitive", LogRequestId: randomUUID() }, headers: { "If-Match": versionOf(running(), POSITIONS, world.positionId) },
    });
    expect(moved.status).toBe(200);
    const version = rowOf(running(), VERSIONS, world.approvedVersionId as string);
    const position = rowOf(running(), POSITIONS, world.positionId);
    expect(version).toMatchObject({ srih_locked: true, srih_scope: position?.srih_scope, srih_sensitivity: position?.srih_sensitivity });
    expect(position?.srih_scope).toBe(scopeOptionOf("retail-facing"));
  });
});
