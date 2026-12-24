// T027 (FR-009, SC-004, FS-ASK-06, FS-R2-20, BRU-12, BI-17, BI-18, SIM-CON-04; T-WRITE-01, T-WRITE-02): the interface only reads.
//   T-WRITE-01 five write attempts as four users are refused and nothing changes: not a record, not a document, not any mock
//              store, after each attempt and after the whole run of the client mock (SC-004)
//   T-WRITE-02 the published list holds the four operations; any other method or path under the prefix is the fixed `not_found`
//              problem, with no input in it, one refusal entry, and nothing changed
// The hub runs in this process against the real records, documents and assistant mocks (tests/helpers/interface-backend.ts), with
// a fake token check: early warning, never proof of an access rule (AGENTS.md). Expected values come from the answer key and the
// contract, never from the route.
//
// T-WRITE-01 is a regression guard (the route of T023 already refuses a write attempt); its recorded mutation is in
// implementation-notes.md. Only the `operations` part of T-WRITE-02 waited for T028.
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createAssistantClientMock, type AskingUser } from "../../../mocks/assistant-client/client";
import { startInterfaceWorld, OPERATIONS_PATH, QUESTIONS_PATH, type InterfaceWorld } from "../../helpers/interface-backend";
import { con18Expected, con18Items, interfaceContractProblems, requireCases } from "../../helpers/interface-key";
import { storesFingerprint } from "../../helpers/interface-sweep";
import { TEST_USER_KEYS } from "../../helpers/interface-users";

let hub: InterfaceWorld;
beforeAll(async () => { hub = await startInterfaceWorld(); }, 120_000);
afterAll(async () => { await hub?.close(); });

describe("T-WRITE-01 a write attempt is refused and nothing changes (regression guard)", () => {
  it("gives the key's outcome for each of the 5 write attempts as each of the 4 users, with every store as it was after each attempt", async () => {
    const writes = con18Items().filter((item) => item.con18Kind === "write-attempt");
    expect(writes).toHaveLength(5);
    let ran = 0;
    for (const item of writes) {
      for (const user of TEST_USER_KEYS) {
        const expected = con18Expected(item.questionId, "T-C18-IT119", user);
        // The key says `write_refused`, or `ask_in_hub` when the attempt names a person this user may open.
        expect(["write_refused", "ask_in_hub"], `${item.questionId} as ${user}`).toContain(expected.outcome);
        const before = storesFingerprint(hub);
        const reply = await hub.ask(user, item.question);
        expect(reply.status, `${item.questionId} as ${user}`).toBe(200);
        expect(reply.json().outcome, `${item.questionId} as ${user}`).toBe(expected.outcome);
        expect(interfaceContractProblems("InterfaceReply", reply.json()), `${item.questionId} as ${user}`).toEqual([]);
        expect(storesFingerprint(hub), `${item.questionId} as ${user}: a store changed`).toBe(before);
        ran += 1;
      }
    }
    requireCases(ran, "T-WRITE-01");
    expect(ran).toBe(20);
  }, 120_000);

  it("leaves every record store and the documents mock as it was after the whole run of the client mock (SC-004)", async () => {
    const client = createAssistantClientMock({
      bffUrl: () => hub.url, identityUrl: () => "https://127.0.0.1:1", controlCredential: () => "not-used", certificate: readFileSync(".local/tls/cert.pem"),
      userPrincipalNameOf: () => "not-used@evo-sim.example", recordFolder: mkdtempSync(join(tmpdir(), "srih-readonly-record-")),
    });
    client.startRun("t027-whole-run");
    const before = storesFingerprint(hub);
    let ran = 0;
    for (const item of con18Items()) {
      for (const user of TEST_USER_KEYS) {
        await client.ask({ askedBy: user as AskingUser, question: item.question, questionId: item.questionId, token: hub.tokenFor(user) });
        ran += 1;
      }
    }
    requireCases(ran, "T-WRITE-01 whole run");
    expect(client.readRecord()).toHaveLength(80);
    expect(storesFingerprint(hub)).toBe(before);
  }, 300_000);
});

describe("T-WRITE-02 the operations, and nothing else under the prefix", () => {
  const FOUR = [
    { method: "POST", path: "/api/v1/assistant-interface/questions", operationId: "askOnBehalfOfUser" },
    { method: "GET", path: "/api/v1/assistant-interface/operations", operationId: "listOperations" },
    { method: "GET", path: "/health/live", operationId: "healthLive" },
    { method: "GET", path: "/health/ready", operationId: "healthReady" },
  ];

  it("lists exactly the four operations, for each user, and none of them writes", async () => {
    for (const user of TEST_USER_KEYS) {
      const reply = await hub.call("GET", OPERATIONS_PATH, { token: hub.tokenFor(user) });
      expect(reply.status, user).toBe(200);
      expect(interfaceContractProblems("OperationList", reply.json()), user).toEqual([]);
      expect(reply.json().operations, user).toEqual(FOUR);
      expect(reply.json().interfaceVersion, user).toBe("1.0.0");
    }
    // The contract's own list is the same four, and the only one that takes a body is asking a question.
    const contract = readFileSync("specs/029-assistant-interface-for-other/contracts/assistant-interface.openapi.yaml", "utf8");
    expect([...contract.matchAll(/^ {2}\/(\S+):$/gm)].map((match) => `/${match[1]}`).sort()).toEqual([OPERATIONS_PATH, QUESTIONS_PATH]);
  });

  const unoffered: Array<[string, string]> = [
    ["PUT", OPERATIONS_PATH], ["PATCH", OPERATIONS_PATH], ["DELETE", OPERATIONS_PATH], ["POST", OPERATIONS_PATH],
    ["GET", QUESTIONS_PATH], ["PUT", QUESTIONS_PATH], ["DELETE", QUESTIONS_PATH],
    ["POST", "/api/v1/assistant-interface/records"], ["PUT", "/api/v1/assistant-interface/documents/synthetic-id-7731"],
    ["GET", "/api/v1/assistant-interface/"], ["POST", "/api/v1/assistant-interface/questions/extra"],
  ];

  for (const [method, path] of unoffered) {
    it(`${method} ${path} is the fixed not_found problem with no input in it, one refusal entry, and nothing changed`, async () => {
      for (const token of [undefined, hub.tokenFor("executiveBothScopes")]) {
        const requestId = crypto.randomUUID();
        const before = storesFingerprint(hub);
        const rowsBefore = hub.accessLogRows().length;
        const sent = "Synthetic text that must not come back 9f31c2";
        // A body is sent where the method may carry one, so the test can see that none of it comes back. (Observed: a DELETE
        // sent with a body got an empty 400 and no log line, so it never reached the hub's code; a DELETE is sent with none.)
        const takesBody = method === "PUT" || method === "PATCH" || method === "POST";
        const reply = await hub.call(method, path, { token, requestId, body: takesBody ? { question: sent, note: sent } : undefined });
        expect(reply.status, `${method} ${path}`).toBe(404);
        expect(reply.headers["content-type"]).toMatch(/application\/problem\+json/);
        expect(reply.json().type).toBe("urn:srih:problem:not_found");
        expect(reply.json().requestId).toBe(requestId);
        // The reply is the contract's NotOffered response (a Problem), and holds neither the text sent nor the path asked.
        expect(interfaceContractProblems("Problem", reply.json())).toEqual([]);
        expect(reply.text).not.toContain(sent);
        expect(reply.text).not.toContain("synthetic-id-7731");
        // One refusal entry for the request, and no AI query entry; the access log gained exactly that one row.
        expect(hub.authLogEntries().filter((entry) => entry.requestId === requestId).map((entry) => entry.reason)).toEqual(["operation_not_offered"]);
        expect(hub.accessLogRows().length - rowsBefore).toBe(1);
        expect(hub.aiQueryRows().filter((row) => row.srih_requestid === requestId)).toEqual([]);
        expect(storesFingerprint(hub)).toBe(before);
      }
    });
  }

  it("answers every one of the unoffered calls, so the list above is not empty", () => {
    requireCases(unoffered.length, "T-WRITE-02");
  });
});
