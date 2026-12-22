// F-045 T094 (T-START-01, the whole-system half; FR-016, NFR-INT-07, NFR-INT-09, SIM-MCK-14): the started system, with the repository's real Catalogue, has the watch read registered
// (read from the start's own report, not from a test-wired job), serves all seven operations (none is 501, 503 or missing), and lists the new contract among the served ones.
// The registration cases that need no whole system are `tests/integration/policy-watch/start-registration.test.ts`.
// NOT RUN in the session that wrote it: `startSystem` stops at "The seed GEN-035 has no review record yet", a record a person writes (T035). It is written so the first
// run after that record exists is the first proof.
import { randomUUID } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { SERVED_CONTRACTS } from "../../scripts/local-system/served-contracts";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";

const CONTRACT = "specs/045-policy-and-consultation-watch/contracts/policy-watch-bff.openapi.yaml";
const ANSWER_KEY = "data/synthetic/answer-key/policy-watch-answer-key.json";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 180_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const keyUsers = () => (JSON.parse(readFileSync(ANSWER_KEY, "utf8")) as { entries: Array<{ users: Array<{ hubUserId: string; mayAct?: boolean }> }> }).entries[0].users;

describe("T-START-01 the started system serves the policy watch (fr_016)", () => {
  it("fr_016 the start reports the watch read as registered, with the repository's real Catalogue", () => {
    expect(existsSync(ANSWER_KEY)).toBe(true);
    expect(system.background.policyWatch).toBe("registered");
  });

  it("fr_016 the new contract is in the served-contracts list, served by the backend", () => {
    expect(SERVED_CONTRACTS.find((contract) => contract.path === CONTRACT)).toMatchObject({ servedBy: "backend", feature: "F-045" });
  });

  it("fr_016 all seven operations answer: none is 501, 503 or missing", async () => {
    const user = keyUsers().find((candidate) => candidate.mayAct)!.hubUserId;
    const token = await system.tokenFor(user);
    const id = randomUUID();
    const send = (method: string, path: string, body?: unknown) =>
      callBackend(system, token, method, `/api/v1/policy-watch${path}`, { body, headers: { "idempotency-key": randomUUID(), "if-match": "1" } });
    const replies = await Promise.all([
      send("GET", "/items"),
      send("GET", `/items/${id}`),
      send("POST", `/items/${id}/decisions`, { targetKind: "person", targetId: randomUUID(), outcome: "reject" }),
      send("POST", `/items/${id}/links`, { issue: randomUUID() }),
      send("DELETE", `/items/${id}/links/${randomUUID()}`),
      send("POST", `/items/${id}/receipts`, { receiptId: "RCPT-ZZ000000" }),
      send("GET", `/linked-to/person/${randomUUID()}`),
    ]);
    for (const reply of replies) expect([501, 503], JSON.stringify(reply.body)).not.toContain(reply.status);
    // The list is the one that can answer 200 with nothing stored.
    expect(replies[0].status).toBe(200);
  });
});
