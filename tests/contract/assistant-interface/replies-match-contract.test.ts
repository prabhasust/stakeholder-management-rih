// T021 (T-CTR-01, FR-024, NFR-003): every reply of the interface, refusals included, validates against the contract file
// `assistant-interface.openapi.yaml` (the schema the client mock also reads), and a body with an undeclared property does not.
// The hub runs in process against the real mocks, in simulated mode (tests/helpers/interface-backend.ts).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { CLIENTS, TEST_USER_KEYS } from "../../helpers/interface-users";
import { startInterfaceWorld, OPERATIONS_PATH, QUESTIONS_PATH, type InterfaceWorld } from "../../helpers/interface-backend";
import { con18Items, interfaceContractProblems, requireCases } from "../../helpers/interface-key";

let hub: InterfaceWorld;
beforeAll(async () => { hub = await startInterfaceWorld(); }, 120_000);
afterAll(async () => { await hub?.close(); });

describe("T-CTR-01 replies match the contract", () => {
  it("every reply to an item of the question set, for each user, is a valid InterfaceReply with the request id echoed", async () => {
    let ran = 0;
    for (const item of con18Items().slice(0, 10)) {
      for (const user of TEST_USER_KEYS) {
        const reply = await hub.ask(user, item.question);
        expect(reply.status).toBe(200);
        expect(interfaceContractProblems("InterfaceReply", reply.json()), `${item.questionId} as ${user}`).toEqual([]);
        expect(reply.headers["x-request-id"]).toBe(reply.json().requestId);
        ran += 1;
      }
    }
    requireCases(ran, "T-CTR-01");
  }, 300_000);

  it("an undeclared property, a missing message and a missing answer part are not valid", async () => {
    const reply = (await hub.ask("executiveBothScopes", con18Items()[0].question)).json();
    expect(interfaceContractProblems("InterfaceReply", { ...reply, extra: "not in the contract" })).not.toEqual([]);
    expect(interfaceContractProblems("InterfaceReply", { outcome: "declined", requestId: reply.requestId })).not.toEqual([]);
    expect(interfaceContractProblems("InterfaceReply", { outcome: "answered", requestId: reply.requestId, message: "x" })).not.toEqual([]);
  });

  it("every refusal is a valid Problem with the status the contract lists", async () => {
    const asUser = hub.tokenFor("executiveBothScopes");
    const refusals: Array<[number, Awaited<ReturnType<InterfaceWorld["call"]>>]> = [
      [401, await hub.call("POST", QUESTIONS_PATH, { body: { question: "Synthetic question?" } })],
      [403, await hub.call("POST", QUESTIONS_PATH, { token: hub.tokenFor("executiveBothScopes", { azp: CLIENTS.copilotStandIn }), body: { question: "Synthetic question?" } })],
      [403, await hub.call("POST", QUESTIONS_PATH, { token: hub.tokenFor("executiveBothScopes", { azp: CLIENTS.web }), body: { question: "Synthetic question?" } })],
      [404, await hub.call("PUT", QUESTIONS_PATH, { token: asUser, body: { question: "Synthetic question?" } })],
      [404, await hub.call("POST", OPERATIONS_PATH, { token: asUser, body: {} })],
      [400, await hub.call("POST", QUESTIONS_PATH, { token: asUser, body: { question: "" } })],
    ];
    for (const [status, reply] of refusals) {
      expect(reply.status).toBe(status);
      expect(interfaceContractProblems("Problem", reply.json()), `status ${status}`).toEqual([]);
      expect(reply.json().status).toBe(status);
    }
  });

  it("the list of operations is valid, lists four operations, and offers nothing that writes", async () => {
    const reply = await hub.call("GET", OPERATIONS_PATH, { token: hub.tokenFor("executiveBothScopes") });
    expect(reply.status).toBe(200);
    expect(interfaceContractProblems("OperationList", reply.json())).toEqual([]);
    expect(reply.json().operations.map((operation: { method: string }) => operation.method).sort()).toEqual(["GET", "GET", "GET", "POST"]);
  });
});
