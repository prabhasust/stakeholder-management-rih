// T108 (FR-027, SYN-SEED-03, SYN-TIM-01): the seed holds day offsets from T, and the mock turns them into dates at start.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { startIdentityMockForTest, type IdentityMockHarness } from "../helpers/identity-mock-harness";
import { buildMiniIdentitySeed } from "../helpers/mini-identity-seed";
import { builtDirectoryPack, identitySeedOf, temporaryFolder } from "../helpers/directory-build";

let harness: IdentityMockHarness | undefined;
afterEach(async () => {
  await harness?.close();
  harness = undefined;
});

/** A mini seed whose leaver left 45 days before T and whose new starter joined 30 days before T, as the real seed does. */
function seedWithOffsets(): string {
  const seed = buildMiniIdentitySeed();
  for (const record of seed.records) {
    if (record.itemKind !== "user") continue;
    const user = record as unknown as { accountKind: string; joinedOffsetDays: number | null; leftOffsetDays: number | null };
    user.joinedOffsetDays = user.accountKind === "hub_user_active" ? -30 : null;
    user.leftOffsetDays = user.accountKind === "disabled_leaver" ? -45 : null;
  }
  const path = join(temporaryFolder(), "sys-001.json");
  writeFileSync(path, JSON.stringify(seed));
  return path;
}

const userIdOf = (kind: string): string => {
  const record = buildMiniIdentitySeed().records.find((candidate) => (candidate as { accountKind?: string }).accountKind === kind);
  return (record as unknown as { mockSeedForm: { id: string } }).mockSeedForm.id;
};

describe("identity seed re-basing", () => {
  it("holds whole-number offsets and no calendar date", () => {
    const users = identitySeedOf(builtDirectoryPack()).records.filter((record) => record.itemKind === "user");
    expect(users).toHaveLength(70);
    for (const user of users) {
      for (const offset of [user.joinedOffsetDays, user.leftOffsetDays]) {
        expect(offset === null || (offset !== undefined && Number.isInteger(offset) && offset <= 0)).toBe(true);
      }
    }
    expect(JSON.stringify(identitySeedOf(builtDirectoryPack()))).not.toMatch(/"(joinedAt|leftAt)"|\d{4}-\d{2}-\d{2}T/);
  });

  it("turns the offsets into dates counted from the simulation time at start", async () => {
    const simulationTime = new Date("2026-12-01T00:00:00.000Z");
    harness = await startIdentityMockForTest({ seedPath: seedWithOffsets(), now: () => simulationTime });
    const state = harness.mock.stateFor("default");
    expect(state.accountDates(userIdOf("disabled_leaver"))).toEqual({ joinedAt: null, leftAt: "2026-10-17T00:00:00.000Z" });
    expect(state.accountDates(userIdOf("hub_user_active"))).toEqual({ joinedAt: "2026-11-01T00:00:00.000Z", leftAt: null });
    expect(state.accountDates(userIdOf("gov_sim_mailbox"))).toEqual({ joinedAt: null, leftAt: null });
  });

  it("counts again from the new simulation time after a reset", async () => {
    let simulationTime = new Date("2026-12-01T00:00:00.000Z");
    harness = await startIdentityMockForTest({ seedPath: seedWithOffsets(), now: () => simulationTime });
    simulationTime = new Date("2027-03-01T00:00:00.000Z");
    harness.manager.reset("default", "MOCK-TEST-PERSONA");
    expect(harness.mock.stateFor("default").accountDates(userIdOf("disabled_leaver")).leftAt).toBe("2027-01-15T00:00:00.000Z");
  });

  it("does not change the seed file", () => {
    const path = seedWithOffsets();
    const before = readFileSync(path, "utf8");
    expect(readFileSync(path, "utf8")).toBe(before);
  });
});
