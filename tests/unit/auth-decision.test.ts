// FR-005, FR-007, FR-034, FR-037, NFR-SEC-A12, NFR-INT-10, SIM-CON-04 (threats T-01 to T-06, T-29):
// the fixed order of the backend's checks, with a fake verifier and no network.
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { decideAuthOutcome, type AuthOutcome } from "../../services/bff/src/auth/auth-decision";
import { parseEnvironmentProfile, type EnvironmentProfile } from "../../services/bff/src/config/environment-profile";
import {
  IdentityUnavailable,
  TokenRefused,
  type TokenVerifier,
  type UnverifiedToken,
  type VerifiedClaims,
} from "../../services/bff/src/auth/token-verifier";
import { agreeingMembership } from "../support/agreeing-membership";

const HUB_GROUP = "0e5a1000-0000-5000-8000-0000000000c1";
const profileFile = (name: string) => JSON.parse(readFileSync(`tests/fixtures/environment-profiles/${name}.json`, "utf8"));
const simulated = (): EnvironmentProfile => parseEnvironmentProfile(profileFile("simulated"));
const sandbox = (): EnvironmentProfile => parseEnvironmentProfile(profileFile("sandbox"));
// The loader refuses `live` until it has approval evidence (F-002), so a live profile cannot be loaded.
// `decideAuthOutcome` only reads `mode`, so the test sets it on a copy of the sandbox profile.
const live = (): EnvironmentProfile => ({ ...sandbox(), mode: "live" });

const goodClaims = (): VerifiedClaims => ({
  oid: "oid-1", tid: "tid-1", name: "Test User 01", preferred_username: "test.user01@evo-sim.example",
  scp: "access_as_user", acct: 0, groups: [HUB_GROUP],
});

interface FakeOptions {
  unverified?: UnverifiedToken;
  malformed?: boolean;
  verifies?: VerifiedClaims | TokenRefused | IdentityUnavailable;
}

/** A verifier whose `verify` is a spy, so a test can prove it was never reached. */
function fakeVerifier(options: FakeOptions = {}) {
  const verify = vi.fn(async () => {
    const result = options.verifies ?? goodClaims();
    if (result instanceof Error) throw result;
    return result;
  });
  const verifier: TokenVerifier = {
    inspect: () => {
      if (options.malformed) throw new Error("cannot read");
      return options.unverified ?? { header: { kid: "REAL-KEY-1", alg: "RS256" }, claims: {} };
    },
    verify,
    isReady: async () => true,
  };
  return { verifier, verify };
}

const decide = (authorization: string | undefined, verifier: TokenVerifier, profile = simulated()): Promise<AuthOutcome> =>
  decideAuthOutcome(authorization, verifier, profile, agreeingMembership());
const refusedWith = (outcome: AuthOutcome) => (outcome.kind === "refused" ? { reason: outcome.reason, status: outcome.status } : outcome);

describe("decideAuthOutcome: each refusal reason", () => {
  it("allows a valid token of an active hub user and returns the claims", async () => {
    const outcome = await decide("Bearer a.b.c", fakeVerifier().verifier);
    expect(outcome.kind).toBe("allowed");
    if (outcome.kind === "allowed") expect(outcome.claims.oid).toBe("oid-1");
  });

  it("token_missing: no Authorization header, or one that is not a bearer", async () => {
    expect(refusedWith(await decide(undefined, fakeVerifier().verifier))).toEqual({ reason: "token_missing", status: 401 });
    expect(refusedWith(await decide("Basic abc", fakeVerifier().verifier))).toEqual({ reason: "token_missing", status: 401 });
    expect(refusedWith(await decide("Bearer ", fakeVerifier().verifier))).toEqual({ reason: "token_missing", status: 401 });
  });

  it("token_malformed: not three parts, or a JWT the verifier cannot read", async () => {
    expect(refusedWith(await decide("Bearer not-a-jwt", fakeVerifier().verifier))).toEqual({ reason: "token_malformed", status: 401 });
    expect(refusedWith(await decide("Bearer a.b.c", fakeVerifier({ malformed: true }).verifier))).toEqual({ reason: "token_malformed", status: 401 });
  });

  const fromVerifier: Array<[string, TokenRefused["reason"]]> = [
    ["token_signature_invalid", "token_signature_invalid"],
    ["token_expired", "token_expired"],
    ["token_wrong_audience", "token_wrong_audience"],
    ["token_wrong_issuer", "token_wrong_issuer"],
  ];
  for (const [name, reason] of fromVerifier) {
    it(`${name}: when the verifier refuses the token for that reason`, async () => {
      const { verifier } = fakeVerifier({ verifies: new TokenRefused(reason) });
      expect(refusedWith(await decide("Bearer a.b.c", verifier))).toEqual({ reason, status: 401 });
    });
  }

  it("token_wrong_audience: when scp does not hold access_as_user (a token for a different service)", async () => {
    for (const scp of [undefined, "other_scope", ""]) {
      const { verifier } = fakeVerifier({ verifies: { ...goodClaims(), scp } });
      expect(refusedWith(await decide("Bearer a.b.c", verifier))).toEqual({ reason: "token_wrong_audience", status: 401 });
    }
  });

  it("accepts scp that holds access_as_user among others", async () => {
    const { verifier } = fakeVerifier({ verifies: { ...goodClaims(), scp: "profile access_as_user" } });
    expect((await decide("Bearer a.b.c", verifier)).kind).toBe("allowed");
  });

  it("guest_account: acct 1 is refused with 403 even when the account holds a hub group", async () => {
    const { verifier } = fakeVerifier({ verifies: { ...goodClaims(), acct: 1 } });
    expect(refusedWith(await decide("Bearer a.b.c", verifier))).toEqual({ reason: "guest_account", status: 403 });
  });

  it("a token with no acct claim is treated as a member", async () => {
    const { acct: _acct, ...withoutAcct } = goodClaims();
    expect((await decide("Bearer a.b.c", fakeVerifier({ verifies: withoutAcct }).verifier)).kind).toBe("allowed");
  });

  it("no_hub_group: groups present but none is a hub group", async () => {
    const { verifier } = fakeVerifier({ verifies: { ...goodClaims(), groups: ["0e5a1000-0000-5000-8000-0000000000c3"] } });
    expect(refusedWith(await decide("Bearer a.b.c", verifier))).toEqual({ reason: "no_hub_group", status: 403 });
    const empty = fakeVerifier({ verifies: { ...goodClaims(), groups: [] } });
    expect(refusedWith(await decide("Bearer a.b.c", empty.verifier))).toEqual({ reason: "no_hub_group", status: 403 });
  });

  it("group_claim_missing: no groups claim is never read as holding a group", async () => {
    const { groups: _groups, ...withoutGroups } = goodClaims();
    expect(refusedWith(await decide("Bearer a.b.c", fakeVerifier({ verifies: withoutGroups }).verifier))).toEqual({ reason: "group_claim_missing", status: 403 });
  });

  it("an unavailable identity service is its own outcome, not a refusal reason", async () => {
    const { verifier } = fakeVerifier({ verifies: new IdentityUnavailable() });
    expect((await decide("Bearer a.b.c", verifier)).kind).toBe("unavailable");
  });
});

describe("decideAuthOutcome: the order of the checks", () => {
  it("a guest in a hub group is guest_account, not judged by groups; a guest with no group is still guest_account", async () => {
    const noGroup = fakeVerifier({ verifies: { ...goodClaims(), acct: 1, groups: [] } });
    expect(refusedWith(await decide("Bearer a.b.c", noGroup.verifier))).toEqual({ reason: "guest_account", status: 403 });
  });

  it("the scope check comes before the guest check, and the guest check before the group check", async () => {
    const both = fakeVerifier({ verifies: { ...goodClaims(), scp: "wrong", acct: 1, groups: [] } });
    expect((await decide("Bearer a.b.c", both.verifier)) as { reason?: string }).toMatchObject({ reason: "token_wrong_audience" });
  });

  it("a missing token is judged before the verifier is asked anything", async () => {
    const { verifier, verify } = fakeVerifier();
    await decide(undefined, verifier);
    expect(verify).not.toHaveBeenCalled();
  });
});

describe("decideAuthOutcome: the mock-token guard (FR-007, NFR-INT-10)", () => {
  const mockByKey = { header: { kid: "MOCK-KEY-evo-sim-1", alg: "RS256" }, claims: {} } satisfies UnverifiedToken;
  const mockByClaim = { header: { kid: "ordinary-key", alg: "RS256" }, claims: { simulated: true } } satisfies UnverifiedToken;

  for (const [profileName, makeProfile] of [["sandbox", sandbox], ["live", live]] as const) {
    for (const [how, unverified] of [["key identifier", mockByKey], ["simulated claim", mockByClaim]] as const) {
      it(`a mock token (by ${how}) at a ${profileName} profile is mock_token_refused before any key fetch`, async () => {
        const { verifier, verify } = fakeVerifier({ unverified });
        const outcome = await decide("Bearer a.b.c", verifier, makeProfile());
        expect(refusedWith(outcome)).toEqual({ reason: "mock_token_refused", status: 401 });
        expect(verify).not.toHaveBeenCalled();
      });
    }
  }

  it("is the same answer with the key endpoint down", async () => {
    const { verifier, verify } = fakeVerifier({ unverified: mockByKey, verifies: new IdentityUnavailable() });
    expect(refusedWith(await decide("Bearer a.b.c", verifier, sandbox()))).toEqual({ reason: "mock_token_refused", status: 401 });
    expect(verify).not.toHaveBeenCalled();
  });

  it("a wrong-signature mock token is mock_token_refused, not token_signature_invalid", async () => {
    const { verifier } = fakeVerifier({ unverified: mockByKey, verifies: new TokenRefused("token_signature_invalid") });
    expect(refusedWith(await decide("Bearer a.b.c", verifier, sandbox()))).toEqual({ reason: "mock_token_refused", status: 401 });
  });

  it("only ever refuses: at a simulated profile a mock token is checked like any other", async () => {
    const { verifier, verify } = fakeVerifier({ unverified: mockByKey });
    expect((await decide("Bearer a.b.c", verifier, simulated())).kind).toBe("allowed");
    expect(verify).toHaveBeenCalledOnce();
  });

  it("a token that only says simulated: false is not a mock token", async () => {
    const { verifier } = fakeVerifier({ unverified: { header: { kid: "k", alg: "RS256" }, claims: { simulated: false } } });
    expect((await decide("Bearer a.b.c", verifier, sandbox())).kind).toBe("allowed");
  });
});
