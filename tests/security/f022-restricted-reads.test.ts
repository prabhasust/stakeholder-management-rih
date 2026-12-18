// F-022 T059 (FR-024, FR-037, SC-009, FS-ACC-08): a read of a restricted or ring-fenced position is logged for every caller, whatever the answer.
// A caller who may open it gets `read` / `allowed` entries naming them; one who may not gets a 404 and a `read` / `refused` entry with the receipt
// `scope`, and nothing of the position in the reply or the entry. Run in this process over the real records mock, as every seeded user.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { callPosition, laidPosition } from "../support/position-doors";
import { startIssueSystem, userOf, type IssueSystem } from "../support/issue-doors";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { ACCESS_LOG } from "../support/f022-position-world";

let system: IssueSystem;
beforeAll(async () => { system = await startIssueSystem(); }, 120_000);
afterAll(async () => { await system?.close(); }, 60_000);

type Entry = Record<string, unknown>;
const rows = (): Entry[] => system.harness.running.mock.readRows(system.harness.running.run.runId, ACCESS_LOG);
const idOf = (entry: Entry) => String(entry.srih_accesslogentryid);

/** What one seeded user's read of the position page answered, and the entries it wrote. */
async function readAs(hubUserId: string, positionId: string) {
  const before = new Set(rows().map(idOf));
  const requestId = randomUUID();
  const reply = await callPosition(system, hubUserId, "GET", `/api/v1/positions/${positionId}`, { requestId });
  return { reply, entries: rows().filter((entry) => !before.has(idOf(entry))), requestId };
}

describe("T059 reads of restricted and ring-fenced positions (data-model 1.7, FR-016)", () => {
  for (const caseId of ["ML-211", "ML-210"]) {
    it(`fr_024 ${caseId}: every caller who opens it has a read entry; every caller refused has a refused read entry and no wording`, async () => {
      const target = laidPosition(caseId);
      let opened = 0;
      let refused = 0;
      for (const user of seededUsers()) {
        const { reply, entries, requestId } = await readAs(userOf(user.hubUserId).hubUserId, target.id);
        const own = entries.filter((entry) => entry.srih_actinguser === user.hubUserId);
        for (const entry of entries) expect(entry.srih_requestid, "the request id on every entry").toBe(requestId);
        if (reply.status === 200) {
          opened += 1;
          expect(own.some((entry) => entry.srih_action === "read" && entry.srih_outcome === "allowed" && String(entry.srih_recordids).includes(target.id)), `${user.hubUserId} opened ${caseId}`).toBe(true);
        } else {
          refused += 1;
          // A caller outside the position's scope or clearance finds it missing (404, receipt scope); one with no hub role at all is refused (403, receipt role).
          expect([403, 404], user.hubUserId).toContain(reply.status);
          expect(own.some((entry) => entry.srih_action === "read" && entry.srih_outcome === "refused"), `${user.hubUserId} refused ${caseId} is logged`).toBe(true);
          // The receipt is F-006's own (receiptFor): a caller whose role has no `view` of the table still finds the record missing, with receipt `action`.
          for (const entry of own) expect(reply.status === 404 ? ["scope", "action"] : ["role"], "the receipt follows the status").toContain(entry.srih_receipt);
          expect(JSON.stringify(reply.body), "nothing of the position in a refusal").not.toContain(target.title);
        }
        for (const entry of entries) expect(JSON.stringify(entry), "no title in an entry").not.toContain(target.title);
      }
      expect(opened, "someone opens it").toBeGreaterThan(0);
      expect(refused, "someone is refused").toBeGreaterThan(0);
    }, 120_000);
  }
});
