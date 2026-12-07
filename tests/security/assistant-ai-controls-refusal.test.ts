// T028 T-CTL-12 (US3; FR-018, FR-019; TF1 item 2): reading the AI switch or a field mode needs a hub role (plan:
// "reading the switch or a mode needs a hub role"). Grant: U1, a hub user who is not an administrator, reads all
// three, each valid against the contract. Refusal: U5, who holds no hub role, is refused 403 on each, is given no
// value, and each request leaves exactly one F-006 refusal entry.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { callHub, contractProblems } from "../helpers/assistant-ask";
import { U1, U5 } from "../helpers/assistant-key";
import { sendRequest } from "../helpers/identity-mock-harness";
import { startSystem, type StartedSystem } from "../helpers/started-system";

const START_TIME_LIMIT = 300_000;
const READS: ReadonlyArray<[string, string | undefined]> = [
  ["/api/v1/ai/switch", "AiSwitch"],
  ["/api/v1/ai/field-modes/capture-item/summary", "AiFieldMode"],
  ["/api/v1/ai/field-modes", undefined],
];

describe("T-CTL-12 the AI control reads need a hub role", () => {
  let system: StartedSystem;
  beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, START_TIME_LIMIT);
  afterAll(async () => { await system?.stop(); });

  it("grant: U1 (a hub role, not an administrator) reads each of the three, valid against the contract", async () => {
    const token = await system.tokenFor(U1);
    for (const [path, schema] of READS) {
      const reply = await callHub(system, "GET", path, token);
      expect(reply.status, path).toBe(200);
      if (schema) expect(contractProblems(schema, reply.json()), path).toEqual([]);
      else expect(Object.keys(reply.json())).toEqual(["fieldModes"]);
    }
  });

  it("refusal: U5 (no hub role) is refused 403 on each, given no value, with exactly one F-006 refusal entry each", async () => {
    const token = await system.tokenFor(U5);
    for (const [path] of READS) {
      const requestId = randomUUID();
      const reply = await sendRequest(system.certificate, `${system.addresses.backend}${path}`, {
        headers: { authorization: `Bearer ${token}`, "x-request-id": requestId },
      });
      expect(reply.status, path).toBe(403);
      expect(reply.json().type).toBe("urn:srih:problem:not_allowed");
      expect(JSON.stringify(reply.json())).not.toMatch(/enabled|fieldModes|"mode"/);
      const entries = system.records.accessLogRows().filter((row) => row.srih_requestid === requestId);
      expect(entries, path).toHaveLength(1);
      expect(entries[0]).toMatchObject({ srih_outcome: "refused", srih_actinguser: U5 });
    }
  });
});
