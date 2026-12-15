// F-021 T068 part (TS-25; FR-026, FS-REG-09, F-014 CR-F021-03): the commitments on a person's page, through the started system.
// - For each case and seeded user the key names, a person page lists the commitment exactly when the key says it is listed: a
//   commitment the user may not open, and a removed one, are left out.
// - Each row carries the stored status and the due date, from which the overdue mark is worked out with the shared rules; the
//   mark equals the key's `overdueMarked`. (The register contract allows no `dueState` field, so the screen works it out.)
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { canberraDateOf, dueState, type CommitmentStatusValue } from "../../packages/commitment-rules";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { commitmentKey, commitmentLayout, laidCommitment } from "../support/commitment-doors";
import { users } from "../support/commitment-writes";
import { registerDoors, sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

interface LinkedRow { id: string; status?: string | null; date: string | null }

describe("T068 commitments on a person's page (FR-026)", () => {
  it("fr_026 each person page lists the commitment as the key says, with the overdue mark the key says", async () => {
    const findings: string[] = [];
    const today = canberraDateOf(new Date());
    const entries = commitmentKey().entries.filter((entry) => (entry.registerLists?.personLists.length ?? 0) > 0);
    expect(entries.length).toBeGreaterThan(10);
    for (const entry of entries) {
      const one = laidCommitment(entry.caseId);
      const token = await system.tokenFor(entry.seededUser);
      for (const personList of entry.registerLists!.personLists) {
        const reply = await registerDoors.getPersonRecord(system, token, personList.recordId);
        const label = `${entry.caseId} on ${personList.recordId.slice(-4)} as ${entry.seededUser.slice(-6)}`;
        if (reply.status !== 200) { findings.push(`${label}: the person page gave ${reply.status}`); continue; }
        const row = (reply.body.linked.commitments as LinkedRow[]).find((candidate) => candidate.id === one.id);
        if ((row !== undefined) !== personList.listed) { findings.push(`${label}: listed ${row !== undefined}, key ${personList.listed}`); continue; }
        if (row === undefined) continue;
        if (row.status !== one.status) findings.push(`${label}: status ${row.status}, stored ${one.status}`);
        const marked = row.date !== null && dueState({ dueDate: row.date, status: row.status as CommitmentStatusValue }, today) === "overdue";
        if (marked !== personList.overdueMarked) findings.push(`${label}: overdue mark ${marked}, key ${personList.overdueMarked}`);
      }
    }
    expect(findings).toEqual([]);
  }, 300_000);

  it("fr_026 a removed commitment is on no person's page, however it was removed", async () => {
    const removed = commitmentLayout().commitments.filter((one) => one.removal !== null && one.links.length > 0);
    expect(removed.length, "the pack has a removed commitment with a linked person").toBeGreaterThan(0);
    const token = await system.tokenFor(users().lead);
    for (const one of removed) {
      const reply = await registerDoors.getPersonRecord(system, token, one.links[0].personId);
      expect(reply.status, one.caseId).toBe(200);
      expect((reply.body.linked.commitments as LinkedRow[]).map((row) => row.id), one.caseId).not.toContain(one.id);
    }
  });
});
