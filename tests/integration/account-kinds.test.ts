// T115 (FR-034, FR-035, FR-036, SIM-DAT-10, SYN-KEY-06; SC-008, SC-009): the outcome observed for each of the 70 accounts is the
// one the answer key expects for its kind. An account is not_signed_in when no token is issued or the backend returns 401.
// The run needs the approved review record (H5).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { bearer, startBackendForTest, type BackendHarness } from "../helpers/backend-harness";
import { startIdentityMockForTest, type IdentityMockHarness } from "../helpers/identity-mock-harness";
import { REAL_IDENTITY_SEED, SKIPPED_UNTIL_REVIEWED, identitySeedIsReviewed, outcomeOf, seededAccounts, signInThroughTheMock } from "../helpers/real-identity-seed";

describe.skipIf(!identitySeedIsReviewed())(`each account's outcome is the answer key's on the real seed (${SKIPPED_UNTIL_REVIEWED})`, () => {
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

  it("matches the answer key for all 70 accounts, and names the account kind of any that does not", async () => {
    const accounts = seededAccounts();
    expect(accounts).toHaveLength(70);
    const mismatches: string[] = [];
    for (const account of accounts) {
      const token = await signInThroughTheMock(identity, account.userPrincipalName, account.tenantKey);
      const status = token === undefined ? undefined : (await backend.request("/api/me", { headers: bearer(token) })).status;
      const observed = outcomeOf(token, status);
      if (observed !== account.expectedOutcome) mismatches.push(`${account.itemId} (${account.accountKind}): ${observed}, expected ${account.expectedOutcome}`);
    }
    expect(mismatches).toEqual([]);
  }, 240_000);

  it("has at least one account of every kind, so no kind goes untested", () => {
    const kinds = new Set(seededAccounts().map((account) => account.accountKind));
    expect([...kinds].sort()).toEqual(["disabled_leaver", "gov_sim_mailbox", "hub_user_active", "no_hub_group"]);
  });
});
