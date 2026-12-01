// FR-017, FR-019, SIM-MCK-12 (segment 2 of 2 in F-004; segment 1 is tests/integration/request-id.test.ts; the full chain
// from the web app to a mock is F-005's, DG-04): the request identifier given to CON-01 reaches its diagnostics and
// the identity mock's request log, as client-request-id.
import { afterAll, beforeAll, expect, it } from "vitest";
import { createRequestContext } from "../../connectors/shared/request-context";
import { buildCon01 } from "../helpers/con01-harness";
import { startIdentityMockForTest, type IdentityMockHarness } from "../helpers/identity-mock-harness";

let identity: IdentityMockHarness;
beforeAll(async () => { identity = await startIdentityMockForTest(); });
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
