// T053 (T-MASK-01, T-MASK-02, T-MASK-03, SC-004; FR-010, FS-ACC-05, NFR-PRV-04): hidden fields through
// AccessControlledRecords over the records mock. A user without the column profile gets every field of
// `access.hiddenFields` as null on read, list, changes and export, and the value in no reply, search included; a holder
// of the profile gets the values; a search for words found only in a hidden field does not find the record for a user
// without the profile. Which fields are empty for whom is the answer key's `emptyFields`. Synthetic data only.
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { tableOfEntitySet } from "../../connectors/record-store/mapping";
import type { SeededHubUserEntry } from "../../data/synthetic/seeded-users";
import type { TableName } from "../../packages/canonical-model/types";
import { storeTableOf } from "../../services/bff/src/access/access-controlled-records";
import { startAccessRecords, type AccessRecordsWorld } from "../support/access-backend";
import { accessCallerFor, AccessWorld } from "../support/access-world";

interface SeedRecord { itemId: string; mockSeedForm: Record<string, unknown> }
const key = JSON.parse(readFileSync("data/synthetic/answer-key/access-answer-key.json", "utf8")) as {
  seededHubUsers: SeededHubUserEntry[];
  accessExpectations: { recordVisibility: Array<{ hubUserId: string; recordId: string; visible: boolean; emptyFields: string[] }> };
};
const seed = JSON.parse(readFileSync("data/synthetic/seeds/sys-006.json", "utf8")) as { records: SeedRecord[] };
/** The free-text opinion fields: their values are long enough to be searched for and never appear by chance. */
const FREE_TEXT = new Set(["notes", "stakeholderViews", "comment"]);

const opinionTables = ["interaction", "assessment"] as const;
const recordsOf = (table: TableName) => seed.records
  .filter((record) => record.mockSeedForm["@srih.entitySet"] && tableOfEntitySet(String(record.mockSeedForm["@srih.entitySet"])) === table)
  .map((record) => String(record.mockSeedForm[`${storeTableOf(table)}id`]));

/** Role holders who see business records of exactly this one scope. */
const businessUsersIn = (scope: string) => key.seededHubUsers.filter((user) => user.scopes.join() === scope
  && user.roles.some((role) => !["hub_administrator", "compliance_reviewer", "support_admin"].includes(role)));
const pairs = ["network", "retail-facing"].flatMap((scope) => {
  const holder = businessUsersIn(scope).find((user) => user.holdsColumnProfile);
  const nonHolder = businessUsersIn(scope).find((user) => !user.holdsColumnProfile);
  return holder && nonHolder ? [{ scope, holder, nonHolder }] : [];
});
const rowOf = (user: SeededHubUserEntry, recordId: string) =>
  key.accessExpectations.recordVisibility.find((row) => row.hubUserId === user.hubUserId && row.recordId === recordId);

let world: AccessRecordsWorld;
beforeAll(async () => { world = await startAccessRecords(); });
afterAll(async () => { await world.close(); });

describe("T-MASK-01 to T-MASK-03 hidden fields (SC-004)", () => {
  it("has a holder and a non-holder of the column profile in at least one scope", () => {
    expect(pairs.length).toBeGreaterThan(0);
  });

  it("returns each hidden field as null to a non-holder and the value to a holder, and the value in no reply", async () => {
    for (const { holder, nonHolder } of pairs) {
      const asHolder = world.recordsFor(holder);
      const asNonHolder = world.recordsFor(nonHolder);
      const hiddenValues = new Map<string, string>();
      let shown = 0;
      for (const table of opinionTables) {
        for (const id of recordsOf(table)) {
          const row = rowOf(nonHolder, id);
          if (!row?.visible || !rowOf(holder, id)?.visible) continue;
          const theirs = await asNonHolder.read(table, id);
          const mine = await asHolder.read(table, id);
          expect(theirs.status).toBe("success");
          expect(mine.status).toBe("success");
          if (theirs.status !== "success" || mine.status !== "success") continue;
          for (const field of row.emptyFields.map((name) => name.split(".")[1])) {
            expect(theirs.value[field], `${table}.${field} of ${id}`).toBeNull();
            const value = mine.value[field];
            if (typeof value === "string" && value !== "") {
              shown += 1;
              if (FREE_TEXT.has(field)) hiddenValues.set(value, id);
            }
          }
        }
      }
      // The check is not vacuous: the holder was shown hidden values, and there are free-text ones to look for.
      expect(shown).toBeGreaterThan(0);
      expect(hiddenValues.size).toBeGreaterThan(0);

      // No reply of the non-holder, on any route, holds a hidden value.
      const replies: unknown[] = [];
      for (const table of opinionTables) {
        replies.push(await asNonHolder.list(table, { pageSize: 100 }), await asNonHolder.changesSince(table), await asNonHolder.exportRows(table, { pageSize: 100 }));
      }
      const seen = JSON.stringify(replies);
      expect([...hiddenValues.keys()].filter((value) => seen.includes(value))).toEqual([]);

      // T-MASK-03: words found only in a hidden field do not find the record for the non-holder.
      for (const [value, id] of hiddenValues) {
        const searched = await asNonHolder.search(value);
        const found = searched.status === "success" ? searched.value.hits.map((hit) => hit.id) : [];
        expect(found, value).not.toContain(id);
      }
    }
  }, 300_000);

  it("masks with the hub's own rule even when the store returns the value (the second check)", async () => {
    const [{ holder, nonHolder, scope }] = pairs;
    const store = new AccessWorld();
    const id = store.store.put("interaction", { scope, sensitivity: "general", notes: "Synthetic note only a holder sees" });
    for (const [user, expected] of [[nonHolder, null], [holder, "Synthetic note only a holder sees"]] as const) {
      const records = store.recordsFor(accessCallerFor(user));
      const read = await records.read("interaction", id);
      const listed = await records.list("interaction", {});
      expect(read.status === "success" ? read.value.notes : "refused", user.personaKey).toBe(expected);
      expect(listed.status === "success" ? listed.value.records[0]?.notes : "refused", user.personaKey).toBe(expected);
    }
  });
});
