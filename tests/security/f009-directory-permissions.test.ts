// T017 (TS-F009-CON-04; FR-012, NFR-SEC-A11, NFR-INT-06): CON-01 can only read. Its port has no operation that writes,
// and a whole pick-up's worth of calls (every read, every page) reaches the identity mock as GET requests only.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createRequestContext } from "../../connectors/shared/request-context";
import { buildCon01 } from "../helpers/con01-harness";
import { startIdentityMockForTest, type IdentityMockHarness } from "../helpers/identity-mock-harness";
import { HUB_GROUP_ID, NON_HUB_GROUP_ID, miniAccountObjectId } from "../helpers/mini-identity-seed";

let identity: IdentityMockHarness;
beforeAll(async () => { identity = await startIdentityMockForTest(); });
afterAll(async () => { await identity.close(); });

// Every operation the port may have: F-004's three listings and F-009's two pick-up reads. A name that writes would fail.
const READ_OPERATIONS = ["listUsers", "listGroups", "listGroupMembers", "listGroupMemberAccounts", "getUserAccount"];

describe("TS-F009-CON-04 CON-01 is read-only (FR-012, NFR-SEC-A11)", () => {
  it("TS-F009-CON-04 FR-012 exposes the five read operations and nothing else", () => {
    const { connector } = buildCon01(identity);
    expect(Object.keys(connector).sort()).toEqual([...READ_OPERATIONS].sort());
  });

  it("TS-F009-CON-04 FR-012 sends only GET to the directory for every read, the token request aside", async () => {
    const { connector, requests } = buildCon01(identity, { settings: { pageSize: 1 } });
    const context = createRequestContext();
    await connector.listGroupMemberAccounts(HUB_GROUP_ID, context);
    await connector.listGroupMemberAccounts(NON_HUB_GROUP_ID, context);
    await connector.getUserAccount(miniAccountObjectId(3), context);
    const directory = requests.filter((request) => request.url.includes("/graph/v1.0/"));
    expect(directory.length).toBeGreaterThanOrEqual(4);
    expect([...new Set(directory.map((request) => request.method))]).toEqual(["GET"]);
    const others = requests.filter((request) => !request.url.includes("/graph/v1.0/"));
    for (const request of others) expect(new URL(request.url).pathname).toMatch(/\/oauth2\/v2\.0\/token$/);
  });

  it("TS-F009-CON-04 FR-012 the identity mock logged no directory change while CON-01 read", () => {
    const changes = identity.mock.stateFor("default").readRequestLog().filter((line) => line.operationId === "applyDirectoryChange");
    expect(changes).toEqual([]);
  });
});
