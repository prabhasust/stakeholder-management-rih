// FR-008, FR-029 (T059's change-feed part; found while building T068): the change feed gives an allowed user the
// changed records they may see, with their fields. F-005's `listChangesSince` asks the store for ids only, so the hub
// reads each changed record as the user before its second check; otherwise every row lacks its scope and level and
// the second check drops them all. A record the user may not see is still left out. Synthetic data only.
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { SeededHubUserEntry } from "../../data/synthetic/seeded-users";
import { startAccessRecords, type AccessRecordsWorld } from "../support/access-backend";

const key = JSON.parse(readFileSync("data/synthetic/answer-key/access-answer-key.json", "utf8")) as {
  seededHubUsers: SeededHubUserEntry[];
  recordVisibility: Array<{ hubUserId: string; recordId: string; visible: boolean; table?: string }>;
};
/** A single-role network engager: sees network records up to their clearance, and no retail-facing record. */
const engager = key.seededHubUsers.find((user) => user.roles.length === 1 && user.roles[0] === "engager" && user.scopes.length === 1 && user.scopes[0] === "network")!;

let world: AccessRecordsWorld;
beforeAll(async () => { world = await startAccessRecords(); });
afterAll(async () => { await world.close(); });

describe("the change feed returns the records the user may see", () => {
  it("fr_008 an allowed user gets changed interactions with their scope and level, none outside their scope", async () => {
    const changes = await world.recordsFor(engager).changesSince("interaction");
    expect(changes.status).toBe("success");
    if (changes.status !== "success") return;
    expect(changes.value.changed.length).toBeGreaterThan(0);
    for (const row of changes.value.changed) {
      expect(row.scope, row.id).toBe("network");
      expect(row.sensitivity, row.id).toBeDefined();
    }
  });
});
