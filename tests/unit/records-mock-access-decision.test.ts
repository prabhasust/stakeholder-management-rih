// The mock decides which seeded user may read each seed row (T-ACC-04; FR-029, DEC-F005-16 decision 5).
// The seed names only the two mock personas as viewers, as the pack does; RS-09 does the rest.
import { describe, expect, it } from "vitest";
import { canUserSee } from "../../mocks/record-store/access-rules";
import { listSeededUsers } from "../../mocks/shared/persona";
import { expectedViewers, loadRecordsSeed } from "../support/records-fixtures";

describe("T-ACC-04 mock decision for every seed item", () => {
  const users = listSeededUsers();

  it("names only the two mock personas as viewers in the seed", () => {
    for (const record of loadRecordsSeed().records) {
      for (const viewer of record.permittedViewers) expect(["MOCK-READONLY-PERSONA", "MOCK-TEST-PERSONA"], record.itemId).toContain(viewer);
    }
  });

  it("agrees with the rule worked out in the test for every seed item and every seeded user", () => {
    for (const record of loadRecordsSeed().records) {
      const decided = users.filter((user) => canUserSee(user, record.scope, record.sensitivity)).map((user) => user.personaId).sort();
      expect(decided, record.itemId).toEqual(expectedViewers(record).sort());
    }
  });

  it.each([
    ["network", "general", ["SEED-USER-001", "SEED-USER-002", "SEED-USER-004", "SEED-USER-005"]],
    ["network", "restricted", ["SEED-USER-002", "SEED-USER-004"]],
    ["retail-facing", "sensitive", ["SEED-USER-003", "SEED-USER-004"]],
    ["network-and-retail-facing", "general", ["SEED-USER-004"]],
    ["hub-wide", "general", ["SEED-USER-001", "SEED-USER-002", "SEED-USER-003", "SEED-USER-004", "SEED-USER-005", "SEED-USER-006"]],
  ])("%s / %s is seen by %j", (scope, sensitivity, expected) => {
    const seen = users.filter((user) => canUserSee(user, scope, sensitivity as "general")).map((user) => user.personaId).sort();
    expect(seen).toEqual(expected);
  });
});
