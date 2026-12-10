// T054 (T-CNT-01, SC-013; FR-029, NFR-RF-01): counts never tell a user about records they may not see.
// - Between two identical queries, records are added and removed outside the user's scope: the rows, the number of
//   pages, the "more results" cursor, the search total and the export count are unchanged, and the total equals the
//   number of records the answer key says the user may see.
// - A filter on a hidden field is refused (bad_data naming the field, never its value) before any store call.
// - A page fetched after a role change between pages is decided on the new role (CHK044).
// Synthetic data only.
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { SeededHubUserEntry } from "../../data/synthetic/seeded-users";
import type { AccessControlledRecords } from "../../services/bff/src/access/access-controlled-records";
import { startAccessRecords, type AccessRecordsWorld } from "../support/access-backend";
import { accessCallerFor, AccessWorld } from "../support/access-world";

const key = JSON.parse(readFileSync("data/synthetic/answer-key/access-answer-key.json", "utf8")) as {
  seededHubUsers: SeededHubUserEntry[];
  accessExpectations: { recordVisibility: Array<{ hubUserId: string; recordId: string; visible: boolean }> };
};
const seed = JSON.parse(readFileSync("data/synthetic/seeds/sys-006.json", "utf8")) as { records: Array<{ mockSeedForm: Record<string, unknown> }> };
// A removed interaction (F-016: soft-deleted or archived, `statecode` 1) is not in the list, so it is not counted.
const interactionIds = new Set(seed.records.filter((record) => record.mockSeedForm["@srih.entitySet"] === "srih_interactions" && record.mockSeedForm.statecode !== 1).map((record) => String(record.mockSeedForm.srih_interactionid)));
const engagerIn = (scope: string) => key.seededHubUsers.find((user) => user.roles.join() === "engager" && user.scopes.join() === scope)!;
const reader = engagerIn("network");

/** What the user can count: every page of the list, the search total and the export count. */
async function countsSeenBy(records: AccessControlledRecords) {
  const ids: string[] = [];
  let pages = 0;
  let cursor: string | undefined;
  do {
    const page = await records.list("interaction", { pageSize: 50, cursor, fields: ["subject"] });
    if (page.status !== "success") throw new Error(`list refused: ${page.error.category}`);
    ids.push(...page.value.records.map((row) => row.id));
    pages += 1;
    cursor = page.value.nextCursor;
  } while (cursor);
  const searched = await records.search("Synthetic");
  const exported = await records.exportRows("interaction", { pageSize: 100 });
  return {
    ids: ids.sort(), pages,
    searchTotal: searched.status === "success" ? searched.value.count : -1,
    exportCount: exported.status === "success" ? exported.value.count : -1,
  };
}

let world: AccessRecordsWorld;
beforeAll(async () => { world = await startAccessRecords(); });
afterAll(async () => { await world.close(); });

describe("T-CNT-01 counts are of what the user may see (SC-013)", () => {
  it("are unchanged when records outside the user's scope are added and removed, and equal the answer key", async () => {
    const before = await countsSeenBy(world.recordsFor(reader));
    const visibleInteractions = key.accessExpectations.recordVisibility.filter((row) => row.hubUserId === reader.hubUserId && row.visible && interactionIds.has(row.recordId));
    expect(before.ids.filter((id) => interactionIds.has(id))).toHaveLength(visibleInteractions.length);

    // Another team's data steward adds three records in their own scope and removes one. F-016 CR-F016-02 A: the steward
    // adds them as their own drafts, because another user's draft is missing to the user who would remove it.
    // Only a data steward or an S&E lead may retire a business record (FS 2.2).
    const steward = key.seededHubUsers.find((user) => user.roles.includes("data_steward") && user.scopes.join() === "retail-facing")!;
    const theirs = world.recordsFor(steward);
    const added: Array<{ id: string; version: string }> = [];
    for (let index = 0; index < 3; index += 1) {
      const created = await theirs.create("interaction", {
        scope: "retail-facing", sensitivity: "general", responsiblePerson: steward.hubUserId,
        subject: `Synthetic retail meeting ${index}`, interactionType: "meeting", occurredAt: "2026-11-01T00:00:00.000Z", status: "draft",
      });
      expect(created.status, created.status === "failure" ? JSON.stringify(created.error) : "").toBe("success");
      if (created.status === "success") added.push(created.value);
    }
    const archived = await world.recordsFor(steward).archive("interaction", added[0].id, added[0].version);
    expect(archived.status, archived.status === "failure" ? JSON.stringify(archived.error) : "").toBe("success");

    expect(await countsSeenBy(world.recordsFor(reader))).toEqual(before);
  }, 120_000);

  it("refuses a filter on a hidden field before any store call, naming the field and not the value", async () => {
    const nonHolder = key.seededHubUsers.find((user) => user.roles.length > 0 && !user.holdsColumnProfile && user.scopes.length > 0)!;
    const accessWorld = new AccessWorld();
    const records = accessWorld.recordsFor(accessCallerFor(nonHolder));
    for (const call of [
      () => records.list("interaction", { where: { notes: "Synthetic secret word" } }),
      () => records.exportRows("interaction", { where: { notes: "Synthetic secret word" } }),
    ]) {
      const reply = await call();
      expect(reply).toMatchObject({ status: "failure", error: { category: "bad_data", fieldName: "notes" } });
      expect(JSON.stringify(reply)).not.toContain("Synthetic secret word");
    }
    expect(accessWorld.store.readCalls()).toBe(0);
  });

  it("decides a page fetched after a role change on the new role (CHK044)", async () => {
    const first = await world.recordsFor(reader).list("interaction", { pageSize: 10, fields: ["subject"] });
    expect(first.status).toBe("success");
    const cursor = first.status === "success" ? first.value.nextCursor : undefined;
    expect(cursor).toBeDefined();
    // The same person's next token carries no group that gives a role.
    const next = await world.recordsFor({ hubUserId: reader.hubUserId, groupIds: [] }).list("interaction", { pageSize: 10, cursor, fields: ["subject"] });
    expect(next).toMatchObject({ status: "failure", error: { category: "not_allowed" } });
  });
});
