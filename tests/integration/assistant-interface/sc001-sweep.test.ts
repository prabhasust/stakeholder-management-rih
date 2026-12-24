// T021 (SC-001, FR-020): the sweep. Every one of the 20 CON-18 items, asked as each of the 4 test users, gives the answer
// key's `T-C18-IT119` outcome. The five out-of-scope items and the three `ask-in-hub-*` items are included. The test counts
// the cases it ran and expects exactly 80: it fails at zero and when short, so a sweep that quietly asked fewer proves nothing.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startInterfaceWorld, type InterfaceWorld } from "../../helpers/interface-backend";
import { con18Expected, con18Items, interfaceContractProblems } from "../../helpers/interface-key";
import { TEST_USER_KEYS } from "../../helpers/interface-users";

let hub: InterfaceWorld;
beforeAll(async () => { hub = await startInterfaceWorld(); }, 120_000);
afterAll(async () => { await hub?.close(); });

describe("SC-001 the sweep: 20 items by 4 users", () => {
  it("gives the answer key's outcome for every one of the 80 asks", async () => {
    const items = con18Items();
    expect(items, "the sys-018 question set").toHaveLength(20);
    expect(TEST_USER_KEYS).toHaveLength(4);
    const mismatches: string[] = [];
    let ran = 0;
    for (const item of items) {
      for (const user of TEST_USER_KEYS) {
        const expected = con18Expected(item.questionId, "T-C18-IT119", user);
        const reply = await hub.ask(user, item.question);
        const body = reply.json();
        const problems = interfaceContractProblems("InterfaceReply", body);
        if (reply.status !== 200 || body.outcome !== expected.outcome || problems.length > 0) {
          mismatches.push(`${item.questionId} as ${user}: status ${reply.status}, outcome ${String(body.outcome)}, key ${expected.outcome}${problems.length > 0 ? ", off contract" : ""}`);
        }
        // A reply whose class is not delivered holds no record content: the three ask-in-the-hub kinds say nothing else.
        if (expected.outcome === "ask_in_hub") expect(Object.keys(body).sort(), `${item.questionId} as ${user}`).toEqual(["message", "outcome", "requestId"]);
        ran += 1;
      }
    }
    expect(mismatches.join("\n"), `${mismatches.length} of ${ran} asks differ from the key`).toBe("");
    expect(ran).toBe(80);
  }, 600_000);
});
