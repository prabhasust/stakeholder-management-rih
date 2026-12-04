// T017 (TS-F009-CON-03, direct case; FR-012, FR-027, NFR-SEC-A11, Q7): CON-01 never reads the support group. A group id
// in `refusedGroupIds` is refused as `forbidden` before anything is sent, so the identity mock's log shows no request.
// The pick-up never asks for it either (the profile loader refuses a pick-up list holding it, T006); this is the
// second line, in the connector itself.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createRequestContext } from "../../connectors/shared/request-context";
import { buildCon01 } from "../helpers/con01-harness";
import { startIdentityMockForTest, type IdentityMockHarness } from "../helpers/identity-mock-harness";
import { HUB_GROUP_ID, OTHER_HUB_GROUP_ID } from "../helpers/mini-identity-seed";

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
