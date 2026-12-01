// T114 (FR-005, FR-024, SIM-TEN-01, SIM-TEN-02; SC-002; threat T-02): the 25 Gov-Sim accounts sign in at their own tenant, and
// the token they get is refused by the backend as not signed in, with no hub record. At the Evo-Sim authority they get no
// code. The run needs the approved review record (H5).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { bearer, startBackendForTest, type BackendHarness } from "../helpers/backend-harness";
import { startIdentityMockForTest, type IdentityMockHarness } from "../helpers/identity-mock-harness";
import { REAL_IDENTITY_SEED, SKIPPED_UNTIL_REVIEWED, identitySeedIsReviewed, seededAccounts, signInThroughTheMock } from "../helpers/real-identity-seed";

describe.skipIf(!identitySeedIsReviewed())(`Gov-Sim accounts are refused on the real seed (${SKIPPED_UNTIL_REVIEWED})`, () => {
  let identity: IdentityMockHarness;
  let backend: BackendHarness;
  beforeAll(async () => {
    identity = await startIdentityMockForTest({ seedPath: REAL_IDENTITY_SEED });
    backend = await startBackendForTest({ identity });
  });
  afterAll(async () => {
    await backend.close();
    await identity.close();
  });

  const govAccounts = () => seededAccounts().filter((account) => account.tenantKey === "gov-sim");

  it("gives each of the 25 Gov-Sim accounts a token from the Gov-Sim tenant that the backend refuses with 401 and no hub record", async () => {
    expect(govAccounts()).toHaveLength(25);
    for (const account of govAccounts()) {
      const token = await signInThroughTheMock(identity, account.userPrincipalName, "gov-sim");
      expect(token, account.itemId).toBeDefined();
      const reply = await backend.request("/api/me", { headers: bearer(token as string) });
      expect(reply.status, account.itemId).toBe(401);
      expect(reply.text, account.itemId).not.toMatch(/groupIds|objectId|userPrincipalName/);
    }
  }, 120_000);

  it("gives a Gov-Sim account no code at the Evo-Sim authority", async () => {
    for (const account of govAccounts()) {
      expect(await signInThroughTheMock(identity, account.userPrincipalName, "evo-sim"), account.itemId).toBeUndefined();
    }
  }, 120_000);
});
