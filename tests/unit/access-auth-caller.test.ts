// AM-13 (FR-016, FR-017): a refusal after the token was verified names the caller for the access log; a refusal before
// verification names nobody. The object id is kept beside F-004's and F-010's outcome, whose shape does not change
// (pr feedback 1: the merge resolution put it inside the outcome, which F-010's step 9 tests refuse).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { decideAuthOutcomeWithCaller } from "../../services/bff/src/auth/auth-decision";
import { parseEnvironmentProfile } from "../../services/bff/src/config/environment-profile";
import { TokenRefused, type TokenVerifier, type VerifiedClaims } from "../../services/bff/src/auth/token-verifier";
import { agreeingMembership } from "../support/agreeing-membership";

const BOARD_READER_GROUP = "0e5a1000-0000-5000-8000-6392c06768ad";
const profile = () => parseEnvironmentProfile(JSON.parse(readFileSync("tests/fixtures/environment-profiles/simulated.json", "utf8")));
const decideWithCaller = (verifier: TokenVerifier) =>
  decideAuthOutcomeWithCaller("Bearer a.b.c", verifier, profile(), agreeingMembership());

const claimsWith = (groups: string[] | undefined, extra: Record<string, unknown> = {}): VerifiedClaims => ({
  oid: "oid-verified", tid: "tid-1", name: "Test User 01", preferred_username: "test.user01@evo-sim.example",
  scp: "access_as_user", acct: 0, groups, ...extra,
});

const verifierGiving = (claims: VerifiedClaims): TokenVerifier => ({
  inspect: () => ({ header: { kid: "REAL-KEY-1", alg: "RS256" }, claims: {} }),
  verify: async () => claims,
  isReady: async () => true,
});

const refusingVerifier: TokenVerifier = {
  inspect: () => ({ header: { kid: "REAL-KEY-1", alg: "RS256" }, claims: {} }),
  verify: async () => { throw new TokenRefused("token_signature_invalid"); },
  isReady: async () => true,
};

describe("AM-13 the verified caller beside the outcome", () => {
  it("fr_016 a verified user refused for no hub role is named, and the outcome itself carries no object id", async () => {
    const { outcome, verifiedObjectId } = await decideWithCaller(verifierGiving(claimsWith([BOARD_READER_GROUP])));
    expect(outcome).toEqual({ kind: "refused", reason: "no_hub_role", status: 403 });
    expect(Object.keys(outcome)).not.toContain("objectId");
    expect(verifiedObjectId).toBe("oid-verified");
  });

  it("fr_017 a token refused at verification names nobody, whatever it claims", async () => {
    const { outcome, verifiedObjectId } = await decideWithCaller(refusingVerifier);
    expect(outcome.kind).toBe("refused");
    expect(verifiedObjectId).toBeUndefined();
  });

  it("fr_003 a verified token carrying a claim named kind is still judged by the steps, never taken as an outcome", async () => {
    const forged = claimsWith([BOARD_READER_GROUP], { kind: "allowed", roles: ["hub_administrator"] });
    const { outcome } = await decideWithCaller(verifierGiving(forged));
    expect(outcome).toEqual({ kind: "refused", reason: "no_hub_role", status: 403 });
  });
});
