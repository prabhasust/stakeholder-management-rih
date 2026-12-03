// The mock decides which seeded user may read each seed row (T-ACC-04; FR-029, DEC-F005-16 decision 5), rewritten on
// purpose for F-006 (T027; tasks feedback 1 item 1): the viewers the records seed names are seeded hub users, and the
// mock's decision equals the access answer key's record visibility for every seed item and every seeded user.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { rowIdOf } from "../../data/synthetic/hub-records";
import { canSeeRecord } from "../../mocks/record-store/access-rules";
import { listSeededUsers } from "../../mocks/shared/persona";
import { loadRecordsSeed, type SeedRecord } from "../support/records-fixtures";

interface Visibility { hubUserId: string; recordId: string; visible: boolean }
const visibility = (JSON.parse(readFileSync("data/synthetic/answer-key/access-answer-key.json", "utf8")) as { accessExpectations: { recordVisibility: Visibility[] } }).accessExpectations.recordVisibility;
const seededIds = new Set(visibility.map((row) => row.hubUserId));

/** Whether every viewer a seed names is a seeded hub user or a service identity. */
const viewersAreSeeded = (records: readonly Pick<SeedRecord, "itemId" | "permittedViewers">[]) =>
  records.every((record) => record.permittedViewers.every((viewer) => seededIds.has(viewer) || viewer.endsWith("-SERVICE-PERSONA")));

describe("T-ACC-04 mock decision for every seed item", () => {
  const users = listSeededUsers();

  it("names only seeded hub users (or a service identity) as viewers in the seed", () => {
    const records = loadRecordsSeed().records;
    expect(viewersAreSeeded(records)).toBe(true);
    // Refusal: a fixture naming a mock persona fails.
    expect(viewersAreSeeded([{ itemId: "FIXTURE", permittedViewers: ["MOCK-TEST-PERSONA"] }])).toBe(false);
  });

  it("agrees with the answer key's record visibility for every seed item and every seeded user", () => {
    for (const record of loadRecordsSeed().records.filter((candidate) => !candidate.itemId.startsWith("FAULT-"))) {
      const recordId = rowIdOf(record.mockSeedForm);
      for (const user of users) {
        const expected = visibility.find((row) => row.hubUserId === user.personaId && row.recordId === recordId)?.visible;
        expect(canSeeRecord(user, String(record.mockSeedForm["@srih.entitySet"]), record.scope, record.sensitivity), `${record.itemId} ${user.personaId}`).toBe(expected);
      }
    }
  });

  // One grant and one refusal per (scope, sensitivity), each read from the answer key, never written here.
  const cells = [
    ["network", "general"], ["network", "sensitive"], ["network", "restricted"],
    ["retail-facing", "general"], ["retail-facing", "sensitive"], ["retail-facing", "restricted"],
    ["network-and-retail-facing", "general"], ["hub-wide", "general"],
  ] as const;
  it.each(cells)("%s / %s has a grant and a refusal the mock agrees with", (scope, sensitivity) => {
    const record = loadRecordsSeed().records.find((candidate) => candidate.scope === scope && candidate.sensitivity === sensitivity && !candidate.itemId.startsWith("FAULT-"))!;
    const recordId = rowIdOf(record.mockSeedForm);
    const rows = visibility.filter((row) => row.recordId === recordId);
    const grant = rows.find((row) => row.visible)!;
    const refusal = rows.find((row) => !row.visible)!;
    const userOf = (hubUserId: string) => users.find((user) => user.personaId === hubUserId)!;
    const entitySet = String(record.mockSeedForm["@srih.entitySet"]);
    expect(canSeeRecord(userOf(grant.hubUserId), entitySet, scope, sensitivity), "grant").toBe(true);
    expect(canSeeRecord(userOf(refusal.hubUserId), entitySet, scope, sensitivity), "refusal").toBe(false);
  });
});
