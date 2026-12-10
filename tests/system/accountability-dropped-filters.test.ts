// F-026 T039 (TS-08; FR-006, FR-010, F-006 FR-029, FS-ACC-03, FS-ACC-04, NFR-RF-01): a filter value the user may not see
// answers like one that does not exist. A request naming S1 as the Retail engager, a random id, a hidden owner and an
// unknown role each gives the same status and the same body, except `droppedFilters`, as the request without that
// filter: the other filters still apply, and no hidden name appears. The owner choices equal the key and never hold the
// Retail owner for a Network tester. The same request after the tester's access changes follows the new access.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { accountabilityKey, accountabilityLayout, callDoor, testerId } from "../support/accountability-doors";
import { sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const S1 = () => accountabilityKey().pack.stakeholders.S1.recordId;
const tokenOf = (tester: Parameters<typeof testerId>[0]) => system.tokenFor(testerId(tester));

/**
 * The reply without `droppedFilters` and `appliedFilters`, which are the parts allowed to differ, and without
 * `nextCursor`, which is bound to the exact query asked (T024), so it differs whenever the query does.
 */
function comparable(body: Record<string, unknown>): string {
  const { droppedFilters: _dropped, appliedFilters: _applied, nextCursor: _cursor, ...rest } = body;
  return JSON.stringify(rest);
}

describe("TS-08 a hidden or unknown filter is dropped alike (FR-006)", () => {
  it.each([
    ["a stakeholder the tester may not see", "retailEngager", () => ({ stakeholder: S1(), stakeholderKind: "person" })],
    ["a stakeholder that does not exist", "retailEngager", () => ({ stakeholder: randomUUID(), stakeholderKind: "person" })],
    ["an owner the tester may not see", "engagerGeneral", () => ({ owner: accountabilityLayout().userIds.retailOwner })],
    ["an owner that does not exist", "engagerGeneral", () => ({ owner: randomUUID() })],
    ["a role that does not exist", "engagerGeneral", () => ({ role: randomUUID() })],
  ] as const)("fr_006 %s is dropped, and the status filter still applies", async (_case, tester, filterOf) => {
    const token = await tokenOf(tester);
    const without = await callDoor(system, token, "listAccountabilityItems", { status: "all" });
    const withIt = await callDoor(system, token, "listAccountabilityItems", { status: "all", ...filterOf() });
    expect(withIt.status, withIt.text).toBe(without.status);
    expect(withIt.body.droppedFilters).toBe(1);
    expect(without.body.droppedFilters).toBe(0);
    expect(comparable(withIt.body)).toBe(comparable(without.body));
    expect((withIt.body.appliedFilters as { status: string }).status).toBe("all");
  }, 120_000);

  it("fs_acc_03 no hidden name appears in a reply that dropped it", async () => {
    const hiddenOwner = accountabilityLayout().userIds.retailOwner;
    const reply = await callDoor(system, await tokenOf("engagerGeneral"), "listAccountabilityItems", { owner: hiddenOwner });
    expect(reply.text).not.toContain(hiddenOwner);
    expect(reply.text).not.toContain("retailOwner");
    const stakeholder = await callDoor(system, await tokenOf("retailEngager"), "listAccountabilityItems", { stakeholder: S1(), stakeholderKind: "person" });
    expect(stakeholder.text).not.toContain(S1());
  }, 120_000);
});

describe("owner choices (FR-005, FR-006)", () => {
  it("fr_006 the owner choices equal the key, and a Network tester never gets the Retail owner", async () => {
    const choices = accountabilityKey().ownerChoices as Record<string, string[]>;
    for (const [tester, expected] of Object.entries(choices)) {
      const reply = await callDoor(system, await tokenOf(tester as Parameters<typeof testerId>[0]), "listAccountabilityOwners");
      expect(reply.status, reply.text).toBe(200);
      expect((reply.body.owners as Array<{ id: string }>).map((owner) => owner.id), tester).toEqual(expected);
    }
    const network = await callDoor(system, await tokenOf("engagerGeneral"), "listAccountabilityOwners");
    expect(network.text).not.toContain(accountabilityLayout().userIds.retailOwner);
  }, 120_000);
});

describe("access changes are followed (NFR-RF-01)", () => {
  it("fs_acc_04 the same request follows the tester's new access", async () => {
    // Access is taken away, as other features' tests do: the store and the backend's own check then both refuse S1.
    const query = { stakeholder: S1(), stakeholderKind: "person" };
    const before = await callDoor(system, await tokenOf("engagerGeneral"), "listAccountabilityItems", query);
    expect(before.body.droppedFilters).toBe(0);
    expect((before.body.rows as unknown[]).length).toBeGreaterThan(0);
    system.records.changeUserAccess(testerId("engagerGeneral"), { scopes: [] });
    const after = await callDoor(system, await tokenOf("engagerGeneral"), "listAccountabilityItems", query);
    expect(after.status, after.text).toBe(200);
    expect(after.body.droppedFilters).toBe(1);
    expect(after.text).not.toContain(S1());
  }, 120_000);
});
