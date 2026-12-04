// F-010 FR-004, threats T-05 and T-06: step 9 of the backend's checks, "the hub groups grant no role".
// It sits beside tests/unit/auth-decision.test.ts, whose own cases cover steps 1 to 8 and keep their order.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { decideAuthOutcome } from "../../services/bff/src/auth/auth-decision";
import { parseEnvironmentProfile } from "../../services/bff/src/config/environment-profile";
import type { TokenVerifier, VerifiedClaims } from "../../services/bff/src/auth/token-verifier";
import { agreeingMembership } from "../support/agreeing-membership";

const BOARD_READER_GROUP = "0e5a1000-0000-5000-8000-6392c06768ad";
const ENGAGER_GROUP = "0e5a1000-0000-5000-8000-a954ece7383c";
const OWNER_GROUP = "0e5a1000-0000-5000-8000-220a219f52a4";
const OTHER_GROUP = "11111111-0000-5000-8000-000000000001";

const profile = () => parseEnvironmentProfile(JSON.parse(readFileSync("tests/fixtures/environment-profiles/simulated.json", "utf8")));

const claimsWith = (groups: string[] | undefined, extra: Partial<VerifiedClaims> = {}): VerifiedClaims => ({
  oid: "oid-1", tid: "tid-1", name: "Test User 01", preferred_username: "test.user01@evo-sim.example",
  scp: "access_as_user", acct: 0, groups, ...extra,
});

const verifierFor = (claims: VerifiedClaims): TokenVerifier => ({
  inspect: () => ({ header: { kid: "REAL-KEY-1", alg: "RS256" }, claims: {} }),
  verify: async () => claims,
  isReady: async () => true,
});

const decide = (claims: VerifiedClaims) => decideAuthOutcome("Bearer a.b.c", verifierFor(claims), profile(), agreeingMembership());

describe("step 9: an account whose hub groups grant no role", () => {
  it("refuses a board-reader account with 403 and the logged reason no_hub_role", async () => {
    const outcome = await decide(claimsWith([BOARD_READER_GROUP]));
    expect(outcome).toEqual({ kind: "refused", reason: "no_hub_role", status: 403 });
  });

  it("still refuses an account with no hub group as no_hub_group, before this step", async () => {
    expect(await decide(claimsWith([OTHER_GROUP]))).toEqual({ kind: "refused", reason: "no_hub_group", status: 403 });
  });

  it("still refuses a guest account first, and a missing groups claim as group_claim_missing", async () => {
    expect(await decide(claimsWith([BOARD_READER_GROUP], { acct: 1 }))).toEqual({ kind: "refused", reason: "guest_account", status: 403 });
    expect(await decide(claimsWith(undefined))).toEqual({ kind: "refused", reason: "group_claim_missing", status: 403 });
  });

  it("allows an account that holds the board-reader group and a role-granting group, with the roles", async () => {
    const outcome = await decide(claimsWith([BOARD_READER_GROUP, OWNER_GROUP, ENGAGER_GROUP]));
    expect(outcome.kind).toBe("allowed");
    if (outcome.kind === "allowed") expect(outcome.roles).toEqual(["engager", "relationship_owner"]);
  });

  it("carries the roles of a single-role account", async () => {
    const outcome = await decide(claimsWith([ENGAGER_GROUP]));
    if (outcome.kind !== "allowed") throw new Error("expected allowed");
    expect(outcome.roles).toEqual(["engager"]);
  });
});
