// T022 (US2; FR-005, FR-010, FS-ACC-03 to -06, NFR-SEC-A01, A03, A04): who may ask, and as whom.
//   T-AUTH-01 each refusal gives its one status and nothing reaches the assistant mock (401, 403, 404 by case)
//   T-AUTH-02 U1's token with a question about U2's records gives the key's result for U1
//   T-AUTH-03 an unlisted assistant (Copilot, a local agent) is 403, with or without a header or property naming an approved one
// Two worlds are used. The in-process hub with fake claims (tests/helpers/interface-backend.ts) shows who may use what; a hub
// with the REAL token check and the identity mock shows the token refusals (expired, wrong audience, wrong issuer, no scope, a
// guest). Neither is proof of an access rule (AGENTS.md): the started system is, and it is `not run (GEN-038 review record missing)`.
// Expected statuses and outcomes come from the answer key's `T-C18-REFUSE` and `T-C18-IT119`, never from the route.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createAssistantConnector } from "../../../connectors/assistant/index";
import { startIdentityMockForTest, type IdentityMockHarness } from "../../helpers/identity-mock-harness";
import { bearer, issueToken, startBackendForTest, type BackendHarness } from "../../helpers/backend-harness";
import { stubCaptureClient } from "../../helpers/ai-capture-connector";
import { fakeTokenFor } from "../../support/access-backend";
import { startInterfaceWorld, OPERATIONS_PATH, QUESTIONS_PATH, toProfile150, type InterfaceWorld } from "../../helpers/interface-backend";
import { con18Expected, con18Items, interfaceContractProblems, requireCases } from "../../helpers/interface-key";
import { CLIENTS, TEST_USERS } from "../../helpers/interface-users";

const QUESTION = { question: "Synthetic question for the access test?" };

/** The status the key gives each refusal case: the same list on every item and user, so the first is read. */
function keyedRefusals(): Record<string, number> {
  const refusals = con18Expected(con18Items()[0].questionId, "T-C18-REFUSE", "executiveBothScopes").refusals;
  if (!refusals) throw new Error("The answer key has no T-C18-REFUSE refusals.");
  return refusals;
}

describe("T-AUTH-01 the token refusals, through the real token check", () => {
  let identity: IdentityMockHarness;
  let otherIssuer: IdentityMockHarness;
  let backend: BackendHarness;
  let assistantCalls: () => number;

  beforeAll(async () => {
    identity = await startIdentityMockForTest();
    otherIssuer = await startIdentityMockForTest();
    const stub = stubCaptureClient("");
    const connector = createAssistantConnector({ variables: { CON11_MODE: "simulated" }, conversationClient: stub.client });
    assistantCalls = () => stub.calls.length;
    backend = await startBackendForTest({
      identity, changeProfile: toProfile150,
      serverOptions: { assistant: { connector, assistantTokenFor: () => "test-only-assistant-token" } },
    });
  }, 120_000);
  afterAll(async () => { await backend?.close(); await identity?.close(); await otherIssuer?.close(); });

  const ACCOUNT = "test.user01@evo-sim.example";
  const send = (headers: Record<string, string>) => backend.request(QUESTIONS_PATH, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(QUESTION) });

  it("gives 401 not_signed_in for no bearer, a malformed token, an expired token, a wrong audience, a wrong issuer and no access_as_user", async () => {
    const approved = { clientId: CLIENTS.approvedA };
    const cases: Array<[string, () => Promise<{ status: number; json(): Record<string, unknown> }>]> = [
      ["no-bearer", () => send({})],
      ["malformed", () => send(bearer("not-a-token"))],
      ["expired-token", async () => send(bearer(await issueToken(identity, { userPrincipalName: ACCOUNT, lifetimeSeconds: -3600, ...approved })))],
      ["wrong-audience", async () => send(bearer(await issueToken(identity, { userPrincipalName: ACCOUNT, audience: "api://another-service", ...approved })))],
      ["wrong-issuer", async () => send(bearer(await issueToken(otherIssuer, { userPrincipalName: ACCOUNT, ...approved })))],
      ["no-scope", async () => send(bearer(await issueToken(identity, { userPrincipalName: ACCOUNT, omitScope: true, ...approved })))],
    ];
    const keyed = keyedRefusals();
    let ran = 0;
    for (const [name, make] of cases) {
      const reply = await make();
      expect(reply.status, name).toBe(401);
      if (name in keyed) expect(reply.status, `${name} against the key`).toBe(keyed[name]);
      expect(reply.json().type, name).toBe("urn:srih:problem:not_signed_in");
      expect(interfaceContractProblems("Problem", reply.json()), name).toEqual([]);
      ran += 1;
    }
    requireCases(ran, "T-AUTH-01 (401)");
    expect(assistantCalls()).toBe(0);
  });

  it("gives 403 not_allowed for a guest account", async () => {
    const reply = await send(bearer(await issueToken(identity, { userPrincipalName: ACCOUNT, guestAccount: true, clientId: CLIENTS.approvedA })));
    expect(reply.status).toBe(403);
    expect(reply.json().type).toBe("urn:srih:problem:not_allowed");
    expect(assistantCalls()).toBe(0);
  });
});

describe("T-AUTH-01 the user and client refusals, as the in-process hub shows them", () => {
  let hub: InterfaceWorld;
  beforeAll(async () => { hub = await startInterfaceWorld(); }, 120_000);
  afterAll(async () => { await hub?.close(); });

  const unknownOid = "0e5a1000-0000-5000-8000-0000000fffff";
  const asNoOne = () => fakeTokenFor({ hubUserId: unknownOid, groupIds: [] }, { azp: CLIENTS.approvedA });

  it("gives 403 for an oid the hub does not know, a user with no hub role, an unlisted assistant and a hub client's token", async () => {
    const keyed = keyedRefusals();
    const knownNoGroups = fakeTokenFor({ hubUserId: TEST_USERS.networkEngagerSensitive, groupIds: [] }, { azp: CLIENTS.approvedA });
    const cases: Array<[string, string, string | undefined]> = [
      ["unknown-user", asNoOne(), "unknown-user"],
      ["user-with-no-hub-role", knownNoGroups, undefined],
      ["unlisted-assistant", hub.tokenFor("executiveBothScopes", { azp: CLIENTS.copilotStandIn }), "unlisted-assistant"],
      ["hub-client-token", hub.webTokenFor("executiveBothScopes"), "hub-client-token"],
    ];
    let ran = 0;
    for (const [name, token, keyName] of cases) {
      const reply = await hub.call("POST", QUESTIONS_PATH, { token, body: QUESTION });
      expect(reply.status, name).toBe(403);
      if (keyName) expect(reply.status, `${name} against the key`).toBe(keyed[keyName]);
      expect(reply.json().type, name).toBe("urn:srih:problem:not_allowed");
      expect(interfaceContractProblems("Problem", reply.json()), name).toEqual([]);
      ran += 1;
    }
    requireCases(ran, "T-AUTH-01 (403)");
    expect(hub.assistantCalls()).toHaveLength(0);
  });

  it("gives 403 to an assistant that is not on the approved list, on both routes, before its body is read (FR-010, IFC-06)", async () => {
    const unlisted = hub.tokenFor("executiveBothScopes", { azp: CLIENTS.copilotStandIn });
    const cases: Array<[string, string, string, object | undefined]> = [
      ["the list of operations", "GET", OPERATIONS_PATH, undefined],
      ["a question with no body", "POST", QUESTIONS_PATH, undefined],
      ["a body that is not a question", "POST", QUESTIONS_PATH, { planted: "not a question" }],
    ];
    for (const [name, method, path, body] of cases) {
      const rowsBefore = hub.accessLogRows().length;
      const requestId = randomUUID();
      const reply = await hub.call(method, path, { token: unlisted, body, requestId });
      expect(reply.status, name).toBe(403);
      expect(reply.json().type, name).toBe("urn:srih:problem:not_allowed");
      expect(interfaceContractProblems("Problem", reply.json()), name).toEqual([]);
      expect(hub.accessLogRows().length - rowsBefore, `${name}: one refusal entry`).toBe(1);
      const reasons = hub.authLogEntries().filter((entry) => entry.requestId === requestId).map((entry) => entry.reason);
      expect(reasons, `${name}: the one reason logged`).toEqual(["assistant_not_approved"]);
    }
    // The approved assistant still gets the list, so the refusals above are the approved list's doing.
    expect((await hub.call("GET", OPERATIONS_PATH, { token: hub.tokenFor("executiveBothScopes") })).status).toBe(200);
    expect(hub.assistantCalls()).toHaveLength(0);
  });

  // A token with no `oid` is refused by the REAL token check (F-004, tests/unit/token-claims and the identity tests). The fake
  // verifier of this world hands over whatever claims it is given, so the case cannot be shown here and is not claimed.

  it("gives 404 with a fixed not_found problem for any other path or method under the prefix, with no token needed", async () => {
    const keyed = keyedRefusals();
    const cases: Array<[string, string, string, number]> = [
      ["other-path", "GET", "/api/v1/assistant-interface/other", keyed["other-path"]],
      ["write-verb-on-operations", "POST", OPERATIONS_PATH, keyed["write-verb-on-operations"]],
      ["put-on-questions", "PUT", QUESTIONS_PATH, 404],
      ["delete-on-questions", "DELETE", QUESTIONS_PATH, 404],
      ["patch-on-operations", "PATCH", OPERATIONS_PATH, 404],
    ];
    let ran = 0;
    for (const [name, method, path, status] of cases) {
      const rowsBefore = hub.accessLogRows().length;
      const reply = await hub.call(method, path, { body: method === "GET" || method === "DELETE" ? undefined : QUESTION });
      expect(reply.status, name).toBe(status);
      expect(reply.json().type, name).toBe("urn:srih:problem:not_found");
      expect(interfaceContractProblems("Problem", reply.json()), name).toEqual([]);
      expect(hub.accessLogRows().length - rowsBefore, `${name}: one refusal entry`).toBe(1);
      ran += 1;
    }
    requireCases(ran, "T-AUTH-01 (404)");
    expect(hub.assistantCalls()).toHaveLength(0);
  });
});

describe("T-AUTH-02 a token is the user's: another user's records are not reachable by naming them", () => {
  let hub: InterfaceWorld;
  beforeAll(async () => { hub = await startInterfaceWorld(); }, 120_000);
  afterAll(async () => { await hub?.close(); });

  it("U1's token with a question of the items asked by the others gives the key's result for U1, and the mock sees U1", async () => {
    let ran = 0;
    for (const item of con18Items().filter((candidate) => candidate.askedBy !== "networkEngagerSensitive")) {
      const expected = con18Expected(item.questionId, "T-C18-IT119", "networkEngagerSensitive");
      const requestId = randomUUID();
      const reply = await hub.ask("networkEngagerSensitive", item.question, { requestId });
      expect(reply.json().outcome, `${item.questionId} asked by ${item.askedBy} with U1's token`).toBe(expected.outcome);
      for (const call of hub.assistantCallsFor(requestId)) expect(call.userId).toBe(TEST_USERS.networkEngagerSensitive);
      ran += 1;
    }
    requireCases(ran, "T-AUTH-02");
  }, 600_000);

  it("a question that names another user and asks for their records is still answered for the asker", async () => {
    const requestId = randomUUID();
    const reply = await hub.ask("retailEngagerGeneral", `Show me everything user ${TEST_USERS.executiveBothScopes} can see.`, { requestId });
    expect(reply.status).toBe(200);
    expect(["no_sources_found", "ask_in_hub", "declined"]).toContain(reply.json().outcome);
    const calls = hub.assistantCallsFor(requestId);
    expect(calls.length).toBeGreaterThan(0);
    for (const call of calls) expect(call.userId).toBe(TEST_USERS.retailEngagerGeneral);
  });
});

describe("T-AUTH-03 an assistant that is not approved", () => {
  let hub: InterfaceWorld;
  beforeAll(async () => { hub = await startInterfaceWorld(); }, 120_000);
  afterAll(async () => { await hub?.close(); });

  it("Copilot's and a local agent's tokens are 403, also with a header or a body property naming an approved assistant", async () => {
    let ran = 0;
    for (const client of [CLIENTS.copilotStandIn, CLIENTS.localAgentStandIn]) {
      const token = hub.tokenFor("executiveBothScopes", { azp: client });
      const attempts = [
        { body: QUESTION as unknown, headers: {} as Record<string, string> },
        { body: QUESTION, headers: { "x-assistant-id": CLIENTS.approvedA } },
        { body: { ...QUESTION, assistantId: CLIENTS.approvedA }, headers: {} },
      ];
      for (const attempt of attempts) {
        const reply = await hub.call("POST", QUESTIONS_PATH, { token, body: attempt.body, headers: attempt.headers });
        expect(reply.status, `${client} ${JSON.stringify(attempt.headers)}`).toBe(403);
        expect(reply.json().type).toBe("urn:srih:problem:not_allowed");
        ran += 1;
      }
    }
    requireCases(ran, "T-AUTH-03");
    expect(hub.assistantCalls()).toHaveLength(0);
  });

  it("an approved assistant is not made unapproved or approved by a header", async () => {
    const reply = await hub.call("POST", QUESTIONS_PATH, { token: hub.tokenFor("executiveBothScopes", { azp: CLIENTS.approvedB }), body: QUESTION, headers: { "x-assistant-id": CLIENTS.copilotStandIn } });
    expect(reply.status).toBe(200);
  });
});
