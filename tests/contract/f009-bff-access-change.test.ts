// T030 (FR-008, FR-010, FR-012; threat T-18): every refusal F-009 adds is a reply the contracts in force already
// declare. Each body validates against the F-009 overlay (bff-access-change.openapi.yaml) and against F-004's and
// F-010's Problem, with undeclared properties refused; the two 401 headers are the overlay's two values.
// The token check is not under test (F-004 proves it): the fake verifier accepts the test's claims, and the
// membership record is written by the test, so each refusal is reached on purpose.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { MembershipEntry, MembershipRecord } from "../../services/bff/src/directory-access/membership-record";
import { compileOpenApiSchema, F010_CONTRACT_FOLDER, loadOpenApi, resolveRef, type OpenApiDocument } from "../helpers/contract-validator";
import { startBackendForTest, type BackendHarness } from "../helpers/backend-harness";
import { FakeClaimsVerifier, fakeTokenFor } from "../support/access-backend";

const F009_CONTRACT_FOLDER = "specs/009-joiners-movers-and-leavers/contracts";
const overlay = loadOpenApi("bff-access-change.openapi.yaml", F009_CONTRACT_FOLDER);
const PROBLEM_CHECKS = [
  { contract: "F-009 bff-access-change", check: compileOpenApiSchema(overlay, "Problem") },
  { contract: "F-004 bff-auth", check: compileOpenApiSchema(loadOpenApi("bff-auth.openapi.yaml"), "Problem") },
  { contract: "F-010 bff-me", check: compileOpenApiSchema(loadOpenApi("bff-me.openapi.yaml", F010_CONTRACT_FOLDER), "Problem") },
];

const HUB_GROUP = "0e5a1000-0000-5000-8000-0000000000c1";
const SECOND_HUB_GROUP = "0e5a1000-0000-5000-8000-0000000000c2";
const userId = (n: number) => `5d0c1a00-0000-4000-8000-00000000f0${String(n).padStart(2, "0")}`;
const REMOVED = userId(1);
const DISABLED = userId(2);
const GAINED = userId(3);
const NOW = new Date("2026-12-04T01:00:00.000Z");
const TOKEN_ISSUED_SECONDS = Math.floor(NOW.getTime() / 1000) - 600;

const entry = (directoryObjectId: string, accountEnabled: boolean, groups: Array<[string, Date]>): MembershipEntry => ({
  directoryObjectId, accountEnabled, groupIds: new Set(groups.map(([group]) => group)), groupSeenAt: new Map(groups),
});

/** One record for every case: read five minutes ago, unless a test makes it too old. */
let record: MembershipRecord;
const freshRecord = (): MembershipRecord => ({
  readAt: new Date(NOW.getTime() - 5 * 60_000),
  entries: new Map([
    // Removed from every hub group: the record holds them in a non-hub group only (403).
    [REMOVED, entry(REMOVED, true, [["0e5a1000-0000-5000-8000-6392c06768ad", new Date(0)]])],
    [DISABLED, entry(DISABLED, false, [])],
    // Gained the second hub group after the token was issued (401 token_predates_change).
    [GAINED, entry(GAINED, true, [[HUB_GROUP, new Date(0)], [SECOND_HUB_GROUP, new Date(NOW.getTime() - 60_000)]])],
  ]),
});

let backend: BackendHarness;
beforeAll(async () => {
  record = freshRecord();
  backend = await startBackendForTest({
    verifier: new FakeClaimsVerifier(),
    membership: { record: () => record, clock: { now: () => NOW }, maxAgeMinutes: 60 },
  });
});
afterAll(async () => { await backend.close(); });

const ask = (user: string, path = "/api/me") => backend.request(path, {
  headers: {
    authorization: `Bearer ${fakeTokenFor({ hubUserId: user, groupIds: [HUB_GROUP] }, { iat: TOKEN_ISSUED_SECONDS })}`,
    "x-request-id": randomUUID(),
  },
});

/** The header values the overlay declares for a 401. */
function declaredAuthenticateValues(document: OpenApiDocument): string[] {
  const responses = (document as unknown as { components: { responses: Record<string, { headers: Record<string, { schema: { enum: string[] } }> }> } }).components.responses;
  return resolveRef(document, responses.NotSignedIn).headers["WWW-Authenticate"].schema.enum;
}

function expectDeclaredProblem(reply: Awaited<ReturnType<BackendHarness["request"]>>, status: number, type: string) {
  expect(reply.status).toBe(status);
  expect(String(reply.headers["content-type"])).toContain("application/problem+json");
  const body = reply.json();
  expect(body.type).toBe(`urn:srih:problem:${type}`);
  expect(String(reply.headers["x-request-id"])).toBe(body.requestId);
  for (const { contract, check } of PROBLEM_CHECKS) {
    expect(check(body), contract).toBe(true);
    // T-18: a property no contract declares is refused by every one of them.
    expect(check({ ...body, reason: "membership_unconfirmed" }), contract).toBe(false);
  }
}

describe("T030 FR-008 every F-009 refusal matches the contracts in force", () => {
  it("FR-004 401 token_predates_change: not_signed_in's body, and the second declared WWW-Authenticate value", async () => {
    const reply = await ask(GAINED);
    expectDeclaredProblem(reply, 401, "not_signed_in");
    expect(reply.headers["www-authenticate"]).toBe('Bearer error="invalid_token", error_description="token_predates_change"');
    expect(declaredAuthenticateValues(overlay)).toContain(reply.headers["www-authenticate"]);
  });

  it("FR-003 401 not_signed_in for a disabled account, with the first declared WWW-Authenticate value", async () => {
    const reply = await ask(DISABLED);
    expectDeclaredProblem(reply, 401, "not_signed_in");
    expect(reply.headers["www-authenticate"]).toBe('Bearer error="invalid_token"');
    expect(declaredAuthenticateValues(overlay)).toContain(reply.headers["www-authenticate"]);
  });

  it("FR-002 403 not_allowed for a user the directory no longer has in a hub group", async () => {
    expectDeclaredProblem(await ask(REMOVED), 403, "not_allowed");
  });

  it("FR-010 503 identity_unavailable with the CR-F009-01 text and no Retry-After", async () => {
    record = { ...freshRecord(), readAt: new Date(NOW.getTime() - 60 * 60_000) };
    try {
      const reply = await ask(REMOVED);
      expectDeclaredProblem(reply, 503, "identity_unavailable");
      expect(reply.json()).toMatchObject({ title: "We can't confirm your access right now.", detail: "Try again in a few minutes." });
      expect(reply.headers["retry-after"]).toBeUndefined();
    } finally {
      record = freshRecord();
    }
  });

  it("FR-012 the overlay's 503 example is the text the backend sends", () => {
    const responses = (overlay as unknown as { components: { responses: Record<string, { content: Record<string, { example: Record<string, unknown> }> }> } }).components.responses;
    const example = responses.IdentityUnavailable.content["application/problem+json"].example;
    expect(example).toMatchObject({ title: "We can't confirm your access right now.", detail: "Try again in a few minutes." });
  });
});
