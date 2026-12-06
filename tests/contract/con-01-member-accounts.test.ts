// T015 (TS-F009-CON-01; FR-015, SIM-M365-01, SIM-CON-08, threat T-08): CON-01's two pick-up reads against the identity
// mock 1.1.0 contract. `listGroupMemberAccounts` reads every page of a group's members and `getUserAccount` reads one
// account; both ask for `id,accountEnabled` only, return `{objectId, accountEnabled}` only, and never follow a next
// link to another address (it would carry the service token there).
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createRequestContext } from "../../connectors/shared/request-context";
import { buildCon01 } from "../helpers/con01-harness";
import { startIdentityMockForTest, type IdentityMockHarness } from "../helpers/identity-mock-harness";
import { HUB_GROUP_ID, NON_HUB_GROUP_ID, miniAccountObjectId } from "../helpers/mini-identity-seed";

const HUB_USER = miniAccountObjectId(1);
const NO_HUB_GROUP_USER = miniAccountObjectId(2);
const DISABLED_LEAVER = miniAccountObjectId(3);
const UNKNOWN_USER = "0e5a1000-0000-5000-8000-0000000001ff";

let identity: IdentityMockHarness;
beforeAll(async () => { identity = await startIdentityMockForTest(); });
afterAll(async () => { await identity.close(); });
beforeEach(() => { expect(identity.manager.reset("default", "MOCK-TEST-PERSONA")).toBe(true); });

const graphRequests = <T extends { url: string }>(requests: T[]): T[] => requests.filter((request) => request.url.includes("/graph/v1.0/"));

describe("TS-F009-CON-01 listGroupMemberAccounts (FR-015, SIM-M365-01)", () => {
  it("TS-F009-CON-01 FR-015 asks for id and accountEnabled only and returns objectId and accountEnabled only", async () => {
    const { connector, requests } = buildCon01(identity, { settings: { pageSize: 100 } });
    const result = await connector.listGroupMemberAccounts(HUB_GROUP_ID, createRequestContext());
    expect(result.status).toBe("success");
    if (result.status !== "success") return;
    expect([...result.value].sort((a, b) => a.objectId.localeCompare(b.objectId))).toEqual([
      { objectId: HUB_USER, accountEnabled: true },
      { objectId: DISABLED_LEAVER, accountEnabled: false },
    ]);
    const [first] = graphRequests(requests);
    expect(first.method).toBe("GET");
    expect(new URL(first.url).pathname).toMatch(new RegExp(`/groups/${HUB_GROUP_ID}/members$`));
    expect(new URL(first.url).searchParams.get("$select")).toBe("id,accountEnabled");
  });

  it("TS-F009-CON-01 FR-015 reads across 3 pages and returns every member once", async () => {
    identity.mock.stateFor("default").applyDirectoryChange({ directoryObjectId: NO_HUB_GROUP_USER, change: "add_membership", groupId: HUB_GROUP_ID });
    const { connector, requests, diagnostics } = buildCon01(identity, { settings: { pageSize: 1 } });
    const result = await connector.listGroupMemberAccounts(HUB_GROUP_ID, createRequestContext());
    expect(result.status).toBe("success");
    if (result.status === "success") {
      expect(result.value.map((member) => member.objectId).sort()).toEqual([HUB_USER, NO_HUB_GROUP_USER, DISABLED_LEAVER].sort());
    }
    expect(graphRequests(requests)).toHaveLength(3);
    expect(diagnostics.at(-1)?.pageCount).toBe(3);
  });

  it("TS-F009-CON-01 threat T-08 refuses a next link to another address as bad_data and does not follow it", async () => {
    const { connector, requests } = buildCon01(identity, {
      settings: { pageSize: 1 },
      rewrite: (_url, body) => body.replace(/https:\/\/127\.0\.0\.1:\d+/g, "https://elsewhere.invalid"),
    });
    const result = await connector.listGroupMemberAccounts(HUB_GROUP_ID, createRequestContext());
    expect(result.status === "failure" && result.error.category).toBe("bad_data");
    expect("value" in result).toBe(false);
    expect(requests.some((request) => request.url.includes("elsewhere.invalid"))).toBe(false);
  });

  it("TS-F009-CON-01 FR-015 keeps only objectId and accountEnabled when a reply carries more fields (P-03)", async () => {
    const { connector } = buildCon01(identity, {
      settings: { pageSize: 100 },
      rewrite: (_url, body) => body.replaceAll('"accountEnabled":true', '"accountEnabled":true,"displayName":"Test User 01","mail":"x@evo-sim.example"'),
    });
    const result = await connector.listGroupMemberAccounts(HUB_GROUP_ID, createRequestContext());
    expect(result.status).toBe("success");
    if (result.status === "success") for (const member of result.value) expect(Object.keys(member).sort()).toEqual(["accountEnabled", "objectId"]);
  });

  it("TS-F009-CON-01 FR-015 refuses a user member with no accountEnabled as bad_data", async () => {
    const { connector } = buildCon01(identity, {
      settings: { pageSize: 100 },
      rewrite: (_url, body) => body.replace(/,"accountEnabled":(true|false)/g, ""),
    });
    const result = await connector.listGroupMemberAccounts(HUB_GROUP_ID, createRequestContext());
    expect(result.status === "failure" && result.error.category).toBe("bad_data");
  });
});

describe("TS-F009-CON-01 getUserAccount (FR-015, data-model §1)", () => {
  it("TS-F009-CON-01 FR-015 asks for id and accountEnabled only and returns objectId and accountEnabled only", async () => {
    const { connector, requests } = buildCon01(identity);
    const result = await connector.getUserAccount(DISABLED_LEAVER, createRequestContext());
    expect(result.status === "success" && result.value).toEqual({ objectId: DISABLED_LEAVER, accountEnabled: false });
    const [first] = graphRequests(requests);
    expect(new URL(first.url).pathname).toMatch(new RegExp(`/users/${DISABLED_LEAVER}$`));
    expect(new URL(first.url).searchParams.get("$select")).toBe("id,accountEnabled");
  });

  it("TS-F009-CON-01 FR-015 an unknown user is not_found", async () => {
    const { connector } = buildCon01(identity);
    const result = await connector.getUserAccount(UNKNOWN_USER, createRequestContext());
    expect(result.status === "failure" && result.error.category).toBe("not_found");
  });

  it("TS-F009-CON-01 FR-015 refuses an object id that is not a directory id, sending nothing", async () => {
    const { connector, requests } = buildCon01(identity);
    const result = await connector.getUserAccount("../groups", createRequestContext());
    expect(result.status === "failure" && result.error.category).toBe("bad_data");
    expect(graphRequests(requests)).toEqual([]);
  });

  it("TS-F009-CON-01 FR-015 a reply for another user is bad_data", async () => {
    const { connector } = buildCon01(identity, { rewrite: (_url, body) => body.replace(DISABLED_LEAVER, HUB_USER) });
    const result = await connector.getUserAccount(DISABLED_LEAVER, createRequestContext());
    expect(result.status === "failure" && result.error.category).toBe("bad_data");
  });

  it("TS-F009-CON-01 FR-015 the member read of a group the user left no longer lists them", async () => {
    identity.mock.stateFor("default").applyDirectoryChange({ directoryObjectId: NO_HUB_GROUP_USER, change: "remove_membership", groupId: NON_HUB_GROUP_ID });
    const { connector } = buildCon01(identity, { settings: { pageSize: 100 } });
    const result = await connector.listGroupMemberAccounts(NON_HUB_GROUP_ID, createRequestContext());
    expect(result.status === "success" && result.value).toEqual([]);
  });
});
