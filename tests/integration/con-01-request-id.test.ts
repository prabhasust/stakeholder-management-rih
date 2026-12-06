// FR-017, FR-019, SIM-MCK-12 (segment 2 of 2 in F-004; segment 1 is tests/integration/request-id.test.ts; the full chain
// from the web app to a mock is F-005's, DG-04): the request identifier given to CON-01 reaches its diagnostics and
// the identity mock's request log, as client-request-id.
// F-009 T015 (E05 check 5) adds the same for the two pick-up reads, on every request of the call: pages and retries.
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createRequestContext } from "../../connectors/shared/request-context";
import { buildCon01 } from "../helpers/con01-harness";
import { startIdentityMockForTest, type IdentityMockHarness } from "../helpers/identity-mock-harness";
import { HUB_GROUP_ID, miniAccountObjectId } from "../helpers/mini-identity-seed";

let identity: IdentityMockHarness;
beforeAll(async () => { identity = await startIdentityMockForTest({ throttleRetryAfterSeconds: 1 }); });
afterAll(async () => { await identity.close(); });

it("the request identifier is in CON-01's diagnostics and in the identity mock's request log", async () => {
  const { connector, diagnostics } = buildCon01(identity);
  const context = createRequestContext();
  await connector.listUsers(context);
  expect(diagnostics[0].requestIdentifier).toBe(context.requestIdentifier);
  const logged = identity.mock.stateFor("default").readRequestLog();
  const listing = logged.filter((entry) => entry.operationId === "listUsers");
  expect(listing.length).toBeGreaterThan(0);
  for (const entry of listing) expect(entry.requestIdentifier).toBe(context.requestIdentifier);
});

it("the caller's correlation identifier is kept in the diagnostics", async () => {
  const { connector, diagnostics } = buildCon01(identity);
  await connector.listGroups(createRequestContext("correlation-from-the-caller"));
  expect(diagnostics[0].correlationIdentifier).toBe("correlation-from-the-caller");
});

describe("TS-F009-CON-01 E05 check 5: the pick-up reads carry the caller's request identifier", () => {
  afterEach(() => { identity.manager.setFault("default", "none"); });

  /** The mock's log lines for one operation since the log was last read. */
  const linesFor = (operationId: string, from: number) =>
    identity.mock.stateFor("default").readRequestLog().slice(from).filter((entry) => entry.operationId === operationId);

  it("listGroupMemberAccounts sends it on every page and reports it in diagnostics", async () => {
    const { connector, diagnostics, requests } = buildCon01(identity, { settings: { pageSize: 1 } });
    const context = createRequestContext();
    const from = identity.mock.stateFor("default").readRequestLog().length;
    expect((await connector.listGroupMemberAccounts(HUB_GROUP_ID, context)).status).toBe("success");
    expect(diagnostics.at(-1)?.requestIdentifier).toBe(context.requestIdentifier);
    const pages = linesFor("listGroupMembers", from);
    expect(pages).toHaveLength(2);
    for (const line of pages) expect(line.requestIdentifier).toBe(context.requestIdentifier);
    for (const request of requests.filter((sent) => sent.url.includes("/members"))) {
      expect(request.headers["client-request-id"]).toBe(context.requestIdentifier);
    }
  });

  it("getUserAccount sends it on every try, retries included, and reports it in diagnostics", async () => {
    const { connector, diagnostics } = buildCon01(identity, { settings: { retryLimit: 1, callTimeLimitSeconds: 3 } });
    // A token first, so the throttled fault reaches the directory read and not the token request.
    expect((await connector.listGroups(createRequestContext())).status).toBe("success");
    identity.manager.setFault("default", "throttled");
    const context = createRequestContext();
    const from = identity.mock.stateFor("default").readRequestLog().length;
    const result = await connector.getUserAccount(miniAccountObjectId(1), context);
    expect(result.status === "failure" && result.error.category).toBe("throttled");
    expect(diagnostics.at(-1)?.requestIdentifier).toBe(context.requestIdentifier);
    const tries = linesFor("getUserAccount", from);
    expect(tries).toHaveLength(2);
    for (const line of tries) expect(line.requestIdentifier).toBe(context.requestIdentifier);
  });
});
