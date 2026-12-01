// T113 (FR-004, FR-025, FR-036, NFR-SEC-A11, SIM-TEN-01; IT-102; SC-001): every hub user in the real seed signs in through
// authorize, the sign-in form and the token request (not issueTestToken), and the backend answers 200 with exactly the
// groups it holds. The count comes from the answer key. The run needs the approved review record (H5).
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { bearer, simulatedProfileJson, startBackendForTest, type BackendHarness } from "../helpers/backend-harness";
import { startIdentityMockForTest, type IdentityMockHarness } from "../helpers/identity-mock-harness";
import { builtDirectoryPack } from "../helpers/directory-build";
import { REAL_IDENTITY_SEED, SKIPPED_UNTIL_REVIEWED, identitySeedIsReviewed, seededAccounts, signInThroughTheMock } from "../helpers/real-identity-seed";

describe("the profile for the real seed", () => {
  it("lists every hub group of the generated seed, so a hub user is let in and nobody else is", () => {
    const hubGroups = builtDirectoryPack().pack.items
      .filter((item) => item.directory?.itemKind === "group" && item.directory.hubGroup === true)
      .map((item) => (item.realInterfaceForm as { id: string }).id);
    const listed = (simulatedProfileJson().identity.hubGroupIds as string[]);
    expect(hubGroups).toHaveLength(11);
    for (const id of hubGroups) expect(listed, id).toContain(id);
    const others = builtDirectoryPack().pack.items.find((item) => item.directory?.hubGroup === false);
    expect(listed).not.toContain((others?.realInterfaceForm as { id: string }).id);
  });
});

describe.skipIf(!identitySeedIsReviewed())(`every hub user signs in on the real seed (${SKIPPED_UNTIL_REVIEWED})`, () => {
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

  const me = async (token: string) => backend.request("/api/me", { headers: bearer(token) });

  it("gives every hub_user_active account 200 and exactly its own groups", async () => {
    const hubUsers = seededAccounts().filter((account) => account.accountKind === "hub_user_active");
    const keyed = (JSON.parse(readFileSync("data/synthetic/answer-key/identity-answer-key.json", "utf8")) as { entries: Array<{ accountKind?: string }> }).entries.filter((entry) => entry.accountKind === "hub_user_active");
    expect(hubUsers.length).toBe(keyed.length);
    expect(hubUsers.length).toBeGreaterThan(0);
    for (const account of hubUsers) {
      const token = await signInThroughTheMock(identity, account.userPrincipalName, "evo-sim");
      expect(token, account.itemId).toBeDefined();
      const reply = await me(token as string);
      expect(reply.status, account.itemId).toBe(200);
      expect((reply.json().groupIds as string[]).slice().sort(), account.itemId).toEqual(account.groupIds.slice().sort());
    }
  }, 120_000);

  it("issues the major projects lead no token", async () => {
    const leaver = seededAccounts().find((account) => account.storylineRole === "major-projects-lead");
    expect(await signInThroughTheMock(identity, (leaver as { userPrincipalName: string }).userPrincipalName, "evo-sim")).toBeUndefined();
  });

  it("signs the new starter in", async () => {
    const starter = seededAccounts().find((account) => account.storylineRole === "new-starter");
    const token = await signInThroughTheMock(identity, (starter as { userPrincipalName: string }).userPrincipalName, "evo-sim");
    expect(token).toBeDefined();
    expect((await me(token as string)).status).toBe(200);
  });
});
