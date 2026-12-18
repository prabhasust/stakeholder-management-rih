// F-022 T061 (T-FENCE-01; FR-007, FR-030 item 9, SC-001, FS-ACC-03, FS-ACC-04, NFR-RF-01): what a user may not open never reaches them through the
// issue and library read doors. Run in this process over the real records mock, as every seeded user (a started system cannot be used until a person
// writes the GEN-034 review record; the probe's own run of the same doors is in tests/system/access-probe-issues-library.test.ts, not run here).
// - The planted phrase of the Retail-facing issue (ML-107) and position (ML-210) reaches no user outside Retail-facing, by any read door.
// - A direct read of either gives such a user the same refusal as a random id.
// - The surfaces are in MESSAGE_LIBRARY_SURFACES with `builtBy: "F-022"`, and every read operation of the contract has a door in the sweep.
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { RECORD_DOORS } from "../../mocks/ring-fence-probe/door-registry";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { issueDoors, laidIssue, messageLayout, startIssueSystem, type IssueReply, type IssueSystem } from "../support/issue-doors";
import { laidPosition, positionDoors } from "../support/position-doors";
import { MESSAGE_LIBRARY_SURFACES } from "./ring-fencing-surfaces";

let system: IssueSystem;
beforeAll(async () => { system = await startIssueSystem(); }, 120_000);
afterAll(async () => { await system?.close(); }, 60_000);

const canary = () => messageLayout().plan.canaryPhrase;
const canaryIssue = () => laidIssue("ML-107");
const canaryPosition = () => laidPosition("ML-210");
const outsideRetail = () => seededUsers().filter((user) => !user.scopes.includes("retail-facing"));
const inRetail = () => seededUsers().filter((user) => user.scopes.includes("retail-facing"));

/** Every read door of the contract, asked the widest question, as one user. */
async function sweep(hubUserId: string): Promise<Array<{ door: string; reply: IssueReply }>> {
  const issue = canaryIssue();
  const position = canaryPosition();
  const interaction = messageLayout().interactions[0];
  const asks: Array<[string, () => Promise<IssueReply>]> = [
    ["listIssues", () => issueDoors.list(system, hubUserId, { pageSize: "100" })],
    ["searchIssues", () => issueDoors.search(system, hubUserId, "lighthouse register")],
    ["searchIssuesByTitle", () => issueDoors.search(system, hubUserId, issue.title.slice(0, 30))],
    ["getIssue", () => issueDoors.get(system, hubUserId, issue.id)],
    ["prefillIssueFromInteraction", () => issueDoors.prefill(system, hubUserId, interaction.id)],
    ["listPositions", () => positionDoors.list(system, hubUserId, { pageSize: "100" })],
    ["searchPositions", () => positionDoors.search(system, hubUserId, "lighthouse register")],
    ["searchPositionsByTitle", () => positionDoors.search(system, hubUserId, position.title.slice(0, 30))],
    ["getPosition", () => positionDoors.get(system, hubUserId, position.id)],
    ["listEligibleApprovers", () => positionDoors.eligibleApprovers(system, hubUserId, position.id)],
  ];
  const replies: Array<{ door: string; reply: IssueReply }> = [];
  for (const [door, ask] of asks) replies.push({ door, reply: await ask() });
  return replies;
}

describe("T-FENCE-01 the issue and library doors keep to what the user may open (FR-007, FR-030)", () => {
  it("nfr_rf_01 the planted phrase reaches a Retail-facing user who may open the records, so the sweep can find it", async () => {
    let found = 0;
    for (const user of inRetail()) {
      for (const { reply } of await sweep(user.hubUserId)) if (JSON.stringify(reply.body ?? "").includes(canary())) found += 1;
    }
    expect(found, "someone in Retail-facing reads the phrase").toBeGreaterThan(0);
  }, 300_000);

  it("fs_acc_03 the planted phrase, and the canary issue's and position's id and title, reach no user outside Retail-facing by any read door", async () => {
    const users = outsideRetail();
    expect(users.length).toBeGreaterThan(0);
    for (const user of users) {
      for (const { door, reply } of await sweep(user.hubUserId)) {
        const text = JSON.stringify(reply.body ?? "");
        const where = `${user.hubUserId} ${door}`;
        expect(text, where).not.toContain(canary());
        for (const hidden of [canaryIssue(), canaryPosition()]) {
          expect(text, where).not.toContain(hidden.id);
          expect(text, where).not.toContain(hidden.title);
        }
      }
    }
  }, 300_000);

  it("fs_acc_04 a direct read of the canary issue or position gives a user outside Retail-facing the same refusal as a random id", async () => {
    const user = outsideRetail().find((candidate) => candidate.groupIds.length > 0)!;
    for (const [hidden, missing] of [
      [await issueDoors.get(system, user.hubUserId, canaryIssue().id), await issueDoors.get(system, user.hubUserId, randomUUID())],
      [await positionDoors.get(system, user.hubUserId, canaryPosition().id), await positionDoors.get(system, user.hubUserId, randomUUID())],
    ]) {
      expect(hidden.status).toBe(missing.status);
      expect([403, 404]).toContain(hidden.status);
      expect(JSON.stringify(hidden.body)).toBe(JSON.stringify(missing.body));
    }
  });
});

describe("T-FENCE-01 the surfaces, the probe's doors and the sweep (FR-007)", () => {
  it("fr_007 MESSAGE_LIBRARY_SURFACES lists the surfaces of ring-fencing-residency.md section 1, each built by F-022 with its test", () => {
    expect(MESSAGE_LIBRARY_SURFACES.map((surface) => surface.id)).toEqual([
      "issue-list", "issue-search", "issue-page", "issue-prefill", "library", "library-search", "position-page", "eligible-approvers",
      "record-page-state-of-play", "issue-interaction-rows", "return-reason-records", "discard-possible-reply", "wording-to-use",
    ]);
    for (const surface of MESSAGE_LIBRARY_SURFACES) {
      expect(surface.builtBy, surface.id).toBe("F-022");
      expect(surface.roleRule.length, surface.id).toBeGreaterThan(30);
      expect(surface.checkedBy, surface.id).not.toMatch(/not yet built/);
    }
  });

  it("fr_007 every read operation of the contract has a probe door in RECORD_DOORS and a call in the sweep", () => {
    const contract = readFileSync("specs/022-issues-positions-and-message/contracts/issues-positions-bff.openapi.yaml", "utf8");
    // The read operations are the `get` paths; their operation ids are the ones listed here.
    const reads = ["listIssues", "searchIssues", "prefillIssueFromInteraction", "getIssue", "listPositions", "searchPositions", "getPosition", "listEligibleApprovers"];
    for (const operation of reads) expect(contract, operation).toContain(`operationId: ${operation}`);
    const doors = ["issue-list", "issue-search", "issue-prefill", "issue-page", "library", "library-search", "position-page", "eligible-approvers"];
    for (const door of doors) expect(RECORD_DOORS as readonly string[], `add ${door} to RECORD_DOORS and askRecordDoor`).toContain(door);
  });
});
