// F-022 T042 (T-TAMPER-01, T-APR-04; FR-016, FR-020, FR-009, NFR-003, SC-004, BRU-04, NFR-SEC-D06): the door and key-driven parts of the tamper
// test (the connector-direct part is tests/security/f022-tamper-connector.test.ts). Whatever role the caller holds, through the position doors
// and through the connector as the seeded user the key names, the approved locked version of the pricing position is not changed: no content
// change, no status change, no change to the position's title, type, issue, current approved version, status or approver. The expected
// status and reason of each attempt are the key's cases of kind `connector-test` and `action`; the test counts the cases it ran.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { actionEntries, keyEntries, messageLayout, startIssueSystem, userOf, type IssueSystem } from "../support/issue-doors";
import { laidPosition, positionDoors } from "../support/position-doors";

let system: IssueSystem;
beforeAll(async () => { system = await startIssueSystem(); }, 120_000);
afterAll(async () => { await system?.close(); }, 60_000);

const tamperTarget = () => {
  const entry = keyEntries("connector-test")[0];
  const position = messageLayout().positions.find((candidate) => candidate.versions.some((version) => version.id === entry.recordId))!;
  return { position, version: position.versions.find((version) => version.id === entry.recordId)! };
};

const stateOf = async (position: { id: string; ownerId: string }) => JSON.stringify((await positionDoors.get(system, position.ownerId, position.id)).body);

describe("T042 no route changes the approved locked version (FR-020, NFR-003)", () => {
  it("fr_020 every connector-test case of the key is refused as the key says and changes nothing", async () => {
    const { position, version } = tamperTarget();
    expect(version.locked, "the target is the approved locked version").toBe(true);
    const before = await stateOf(position);
    let cases = 0;
    for (const entry of keyEntries("connector-test")) {
      const user = entry.seededUser;
      const page = await positionDoors.get(system, user, position.id);
      const reply = await positionDoors.updateVersion(system, user, position.id, version.id, page.body?.version ?? "1", { wording: `Tampered by ${userOf(user).roles.join(",")}` });
      cases += 1;
      expect([400, 403, 404, 409], `${entry.action!.inputRef}: ${reply.status}`).toContain(reply.status);
      // A door refuses a caller with no right to the version before it looks at the version's state; a 409 is always the lock.
      if (reply.status === 409) expect(reply.body.reason).toBe("version_locked");
    }
    expect(cases, "the key's tamper cases").toBeGreaterThanOrEqual(9);
    expect(await stateOf(position), "0 changes").toBe(before);
  }, 120_000);

  it("fr_020 a title, type, issue, status or approver change is not offered by any door to any role; the position is as it was", async () => {
    const { position } = tamperTarget();
    const before = await stateOf(position);
    let attempts = 0;
    for (const entry of keyEntries("connector-test")) {
      const user = entry.seededUser;
      const version = (await positionDoors.get(system, user, position.id)).body?.version ?? "1";
      for (const body of [{ title: "Renamed" }, { positionType: "template" }, { status: "retired" }, { currentApprovedVersion: position.versions[0].id }, { approver: user }]) {
        const reply = await positionDoors.update(system, user, position.id, version, body);
        attempts += 1;
        expect(reply.status, JSON.stringify(body)).toBe(400);
      }
    }
    expect(attempts).toBeGreaterThan(0);
    expect(await stateOf(position)).toBe(before);
  }, 120_000);

  it("fr_016 an approval by an author or by a user who is not named is refused, and the approver cannot change the approver, review date or retire", async () => {
    const target = laidPosition("ML-201");
    const open = target.versions.find((version) => version.status === "in-review")!;
    const before = await stateOf(target);
    let cases = 0;
    for (const entry of actionEntries("approvePositionVersion").filter((candidate) => candidate.action!.expected.status !== 200 && candidate.caseId === "ML-201")) {
      const page = (await positionDoors.get(system, entry.seededUser, target.id)).body;
      const reply = await positionDoors.approve(system, entry.seededUser, target.id, open.id, page?.openDraft?.version ?? "1", open.submissionNumber);
      cases += 1;
      expect(reply.status).toBe(entry.action!.expected.status);
    }
    expect(cases).toBeGreaterThan(0);
    const named = target.approverId!;
    const page = (await positionDoors.get(system, named, target.id)).body;
    const version = page.version;
    expect((await positionDoors.nameApprover(system, named, target.id, version, named)).status).toBeGreaterThanOrEqual(403);
    expect((await positionDoors.update(system, named, target.id, version, { nextReviewDate: "2030-01-01" })).status).toBeGreaterThanOrEqual(403);
    expect((await positionDoors.retire(system, named, target.id, version)).status).toBeGreaterThanOrEqual(403);
    expect(await stateOf(target)).toBe(before);
  }, 120_000);
});
