// T017 (TS-F009-CON-03, direct case; FR-012, FR-027, NFR-SEC-A11, Q7): CON-01 never reads the support group. A group id
// in `refusedGroupIds` is refused as `forbidden` before anything is sent, so the identity mock's log shows no request.
// The pick-up never asks for it either (the profile loader refuses a pick-up list holding it, T006); this is the
// second line, in the connector itself.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createRequestContext } from "../../connectors/shared/request-context";
import { buildCon01 } from "../helpers/con01-harness";
import { startIdentityMockForTest, type IdentityMockHarness } from "../helpers/identity-mock-harness";
import { HUB_GROUP_ID, miniAccountObjectId, OTHER_HUB_GROUP_ID } from "../helpers/mini-identity-seed";
import { bridgeSupportGroupToIdentity } from "../../scripts/pam-identity-bridge";
import { loadEnvironmentProfile } from "../../services/bff/src/config/environment-profile";
import { createDirectoryPickup } from "../../services/bff/src/directory-access/directory-pickup";

// The test seed's second hub group plays the support group here.
const SUPPORT_GROUP_ID = OTHER_HUB_GROUP_ID;

let identity: IdentityMockHarness;
beforeAll(async () => { identity = await startIdentityMockForTest(); });
afterAll(async () => { await identity.close(); });

const memberReads = (from: number) =>
  identity.mock.stateFor("default").readRequestLog().slice(from).filter((line) => line.operationId === "listGroupMembers");

describe("TS-F009-CON-03 the support group is never read (FR-012, NFR-SEC-A11)", () => {
  it("TS-F009-CON-03 FR-012 listGroupMemberAccounts(supportGroupId) is forbidden and sends 0 requests", async () => {
    const { connector, requests } = buildCon01(identity, { settings: { refusedGroupIds: [SUPPORT_GROUP_ID] } });
    const from = identity.mock.stateFor("default").readRequestLog().length;
    const result = await connector.listGroupMemberAccounts(SUPPORT_GROUP_ID, createRequestContext());
    expect(result.status === "failure" && result.error.category).toBe("forbidden");
    expect(requests).toEqual([]);
    expect(memberReads(from)).toEqual([]);
  });

  it("TS-F009-CON-03 FR-012 refuses the support group whatever the case of its id", async () => {
    const { connector, requests } = buildCon01(identity, { settings: { refusedGroupIds: [SUPPORT_GROUP_ID] } });
    const result = await connector.listGroupMemberAccounts(SUPPORT_GROUP_ID.toUpperCase(), createRequestContext());
    expect(result.status === "failure" && result.error.category).toBe("forbidden");
    expect(requests).toEqual([]);
  });

  it("TS-F009-CON-03 FR-012 still reads every other group", async () => {
    const { connector } = buildCon01(identity, { settings: { refusedGroupIds: [SUPPORT_GROUP_ID] } });
    expect((await connector.listGroupMemberAccounts(HUB_GROUP_ID, createRequestContext())).status).toBe("success");
  });
});

describe("TS-F009-CON-03 (approval case, T050) after an approval the pick-up still never reads the support group", () => {
  it("the pick-up output holds no support-group membership and the identity mock logs 0 reads of that group", async () => {
    const administrator = miniAccountObjectId(1);
    // The approval, as the PAM mock's bridge applies it (tests/integration/pam-identity-bridge.test.ts).
    bridgeSupportGroupToIdentity(() => identity.mock.stateFor("default"))({ user: administrator, supportGroupId: SUPPORT_GROUP_ID, change: "add_membership" });
    expect(identity.mock.stateFor("default").groupIdsOf(administrator)).toContain(SUPPORT_GROUP_ID);

    const { connector } = buildCon01(identity, { settings: { refusedGroupIds: [SUPPORT_GROUP_ID] } });
    const profile = loadEnvironmentProfile("tests/fixtures/environment-profiles/simulated.json");
    const pickup = createDirectoryPickup({
      directory: { listGroupMemberAccounts: (groupId, context) => connector.listGroupMemberAccounts(groupId, context), getUserAccount: (userId, context) => connector.getUserAccount(userId, context) },
      // The pick-up list holds only hub groups: the profile loader refuses one holding the support group (T006).
      settings: { ...profile.directoryPickup!, groupIds: [HUB_GROUP_ID] },
      clock: { now: () => new Date() },
      events: { recordChanges: async () => undefined },
      health: { onSuccess: () => undefined, onFailure: () => undefined, check: async () => undefined },
      log: () => undefined,
    });
    const from = identity.mock.stateFor("default").readRequestLog().length;
    expect((await pickup.runNow()).kind).toBe("succeeded");

    for (const entry of pickup.record().entries.values()) expect([...entry.groupIds]).not.toContain(SUPPORT_GROUP_ID);
    // One member read per pick-up group, and the pick-up list has one group: no read of the support group.
    expect(memberReads(from)).toHaveLength(1);
  });
});
