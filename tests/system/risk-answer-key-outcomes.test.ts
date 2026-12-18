// F-023 T093 (FR-001, FR-006, FR-007, FR-009, FR-010, FR-011, FR-015, FR-016, FR-027; SC-003, SC-005, SC-006): every
// `outcomes` entry of the risk answer key, tried through its door on the started system as the user the key names, on a
// freshly reset store. Allowed or refused, the status and field of a refusal, and that a refusal writes nothing.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { profileWithBackendRateLimit } from "../helpers/assistant-ask";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { riskKey } from "../support/risk-doors";
import { expectedReply, prepareOutcome, type KeyOutcome } from "../support/risk-outcomes";
import { storedState } from "../support/risk-writes";

let system: StartedSystem;
// Every outcome is a few requests from one address, far more than the local limit allows (it has its own tests).
beforeAll(async () => { system = await startSystem({ write: () => undefined, profilePath: profileWithBackendRateLimit(10_000) }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const ATTEMPTS = [
  "create", "update", "owner-change", "close", "archive", "escalate", "clear", "link-person", "end-link", "relate",
  "end-relation", "change-matrix", "change-contacts",
];

/** Tries one outcome and returns how the system differed from the key, if it did. */
async function differenceFor(userId: string, outcome: KeyOutcome): Promise<string | undefined> {
  system.records.reset();
  const send = await prepareOutcome(system, userId, outcome);
  const before = storedState(system);
  const reply = await send();
  const got = [reply.status, (reply.body as { field?: string }).field];
  const wanted = expectedReply(outcome);
  if (got[0] !== wanted[0] || (!outcome.allowed && got[1] !== wanted[1])) return `gave ${JSON.stringify(got)}, the key says ${JSON.stringify(wanted)}`;
  if (!outcome.allowed && storedState(system) !== before) return "was refused but wrote something";
  return undefined;
}

describe("T093 every outcome of the answer key through its door (FR-027)", () => {
  it("fr_027 each attempt is allowed or refused as the key says, and a refusal writes nothing", async () => {
    const ran = new Map<string, number>(ATTEMPTS.map((attempt) => [attempt, 0]));
    const differences: string[] = [];
    for (const entry of riskKey().entries) {
      for (const outcome of entry.outcomes) {
        const difference = await differenceFor(entry.seededUser, outcome);
        if (difference) differences.push(`${entry.caseId} ${entry.seededUser} ${outcome.attempt} ${JSON.stringify(outcome.input)} ${difference}`);
        ran.set(outcome.attempt, (ran.get(outcome.attempt) ?? 0) + 1);
      }
    }
    console.info("Answer-key outcomes run, by attempt:", Object.fromEntries(ran));
    expect(differences).toEqual([]);
    expect([...ran].filter(([, count]) => count === 0), "attempt kinds with no case").toEqual([]);
    expect([...ran.keys()].sort()).toEqual([...ATTEMPTS].sort());
  }, 600_000);
});
