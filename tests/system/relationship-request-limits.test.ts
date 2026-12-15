// F-025 T027, refusals part (TS-02; FR-023, FR-019, SC-006, BE-08, BE-09, threat T-14): what the 13 relationship doors
// refuse before they look at the store.
// - No token, or a bad one (malformed, wrong signature, expired), is 401 with one problem body and no hub data.
// - A role claimed in a header (`X-Role`, `X-Roles`) or in the body changes nothing: the caller is decided by the
//   roles in the token only, so the reply is the one the same caller gets without the claim.
// - A recordAssessment body over the declared limit is 413 and saves nothing.
// - The backend's own rate limit is 429 with a whole-number `Retry-After` of 1 or more, no hub data and no store call.
//   That test runs last: it uses up the limit for this started system.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { allAssessmentRows, nonHolders, stakeholderOf } from "../support/relationship-key";
import { callDeclared, declaredOperations, RELATIONSHIP_BASE } from "../support/relationship-doors";

let system: StartedSystem;
let validToken: string;
let noRightToken: string;
beforeAll(async () => {
  system = await startSystem({ write: () => undefined });
  noRightToken = await system.tokenFor(nonHolders()[0]);
  validToken = noRightToken;
}, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const OPERATIONS = declaredOperations();

/** A token shaped like a real one: header and payload are real JSON, so only the signature or the clock can refuse it. */
function forgedToken(claims: Record<string, unknown>): string {
  const part = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");
  return `${part({ alg: "RS256", typ: "JWT" })}.${part(claims)}.${Buffer.from("not-the-signing-key").toString("base64url")}`;
}

/** The first fields of a problem body that must be the same for every refusal, whichever door or reason. */
const problemOf = (reply: DoorReply) => ({ status: reply.status, type: reply.body?.type, title: reply.body?.title });

describe("TS-02 refusals before the store (FR-023, FR-019)", () => {
  it("fr_023 no token gives 401 with one problem body on all 13 operations", async () => {
    expect(OPERATIONS).toHaveLength(13);
    const bodies = new Set<string>();
    for (const operation of OPERATIONS) {
      const reply = await callBackend(system, undefined, operation.method, operation.path, operation.takesBody ? { body: {} } : {});
      expect(reply.status, operation.name).toBe(401);
      bodies.add(JSON.stringify(problemOf(reply)));
    }
    expect(bodies.size, "the same problem body on every operation").toBe(1);
  });

  it("fr_023 a malformed, wrongly signed or expired token gives the same 401 and no hub data", async () => {
    const expired = forgedToken({ oid: randomUUID(), exp: Math.floor(Date.now() / 1000) - 3600 });
    const wrongSignature = forgedToken({ oid: randomUUID(), exp: Math.floor(Date.now() / 1000) + 3600 });
    const tokens = ["not-a-token", "a.b", wrongSignature, expired];
    const noToken = problemOf(await callBackend(system, undefined, "GET", `${RELATIONSHIP_BASE}/priority`));
    for (const operation of OPERATIONS) {
      for (const token of tokens) {
        const reply = await callDeclared(system, token, operation);
        expect(reply.status, `${operation.name} ${token.slice(0, 12)}`).toBe(401);
        expect(problemOf(reply), operation.name).toEqual(noToken);
        expect(reply.text, operation.name).not.toMatch(/relationshipStatus|assessments|items/);
      }
    }
  }, 120_000);

  it("fr_019 a role claimed in a header or the body changes nothing: the reply is the one the caller gets without it", async () => {
    // A caller with no right is refused or masked by their own token's roles; claiming a lead's role must not help.
    const claims: Array<Record<string, string>> = [{ "x-role": "se_lead" }, { "x-roles": "se_lead,hub_administrator" }];
    for (const operation of OPERATIONS) {
      const without = await callDeclared(system, noRightToken, operation);
      for (const claim of claims) {
        const withClaim = await callDeclared(system, noRightToken, operation, claim);
        expect(withClaim.status, `${operation.name} ${Object.keys(claim)[0]}`).toBe(without.status);
        expect(withClaim.body?.type, operation.name).toBe(without.body?.type);
        expect(withClaim.body?.assessmentAccess, operation.name).toBe(without.body?.assessmentAccess);
      }
      if (operation.takesBody) {
        const claimedInBody = await callBackend(system, noRightToken, operation.method, operation.path, {
          body: { roles: ["se_lead"], role: "se_lead" }, headers: { "idempotency-key": randomUUID(), "if-match": "\"1\"" },
        });
        const bareBody = await callDeclared(system, noRightToken, operation);
        expect(claimedInBody.status, `${operation.name} body claim`).toBe(bareBody.status);
      }
    }
  }, 180_000);

  it("fr_023 a recordAssessment body over the declared limit is 413 and saves nothing", async () => {
    const { kind, id } = stakeholderOf("ASM-RETRY");
    const before = allAssessmentRows(system).length;
    const reply = await callBackend(system, validToken, "POST", `${RELATIONSHIP_BASE}/${kind}/${id}/assessments`, {
      rawBody: JSON.stringify({ comment: "x".repeat(9_000) }), headers: { "idempotency-key": randomUUID() },
    });
    expect(reply.status).toBe(413);
    expect(allAssessmentRows(system)).toHaveLength(before);
  });
});

describe("T-14 the backend's per-client rate limit on the relationship doors", () => {
  it("fr_023 a flood gives 429 with a whole-number Retry-After of 1 or more and no hub data, on every operation", async () => {
    let throttled: DoorReply | undefined;
    for (let attempt = 0; attempt < 2000 && !throttled; attempt += 1) {
      const reply = await callBackend(system, validToken, "GET", `${RELATIONSHIP_BASE}/priority?pageSize=1`);
      if (reply.status === 429) throttled = reply;
    }
    expect(throttled, "the limit was reached").toBeDefined();
    const storeCallsBefore = system.records.requestLog().length;
    const replies = [throttled as DoorReply];
    for (const operation of OPERATIONS) replies.push(await callDeclared(system, validToken, operation));
    for (const reply of replies) {
      expect(reply.status).toBe(429);
      const retryAfter = Number(reply.headers["retry-after"]);
      expect(Number.isInteger(retryAfter) && retryAfter >= 1, `Retry-After ${String(reply.headers["retry-after"])}`).toBe(true);
      expect(reply.text).not.toMatch(/relationshipStatus|items/);
    }
    expect(system.records.requestLog().length, "no store call while throttled").toBe(storeCallsBefore);
  }, 240_000);
});
