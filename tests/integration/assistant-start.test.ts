// T010 (F-019; FR-027, NFR-002, Story 4 s1, SIM-MCK-14, SIM-ENV-05): T-START-01 mock part. One start, with outbound
// network blocked, readies the assistant mock on loopback with every other part, in under 300 s; the readiness-only
// `mock-SYS-009` part is gone.
// T035 (FR-008, FR-027, NFR-002; TF1 items 1 and 7): T-START-01's BFF part. Every operation of the BFF contract
// answers through the started backend. The list is read from the contract, so an operation the backend does not
// serve fails the test. A backend started without the assistant module is shown to fail the same check.
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { parse } from "yaml";
import { blockOutboundNetwork } from "../support/block-outbound-network";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { sendToMock } from "../helpers/assistant-mock-harness";
import { callHub } from "../helpers/assistant-ask";
import { U4 } from "../helpers/assistant-key";

const BFF_CONTRACT = "specs/019-assistant-connector-and-ai/contracts/assistant-bff.openapi.yaml";

/** Every operation of the BFF contract: its id, method and path. */
function contractOperations(): Array<{ operationId: string; method: string; path: string }> {
  const contract = parse(readFileSync(BFF_CONTRACT, "utf8")) as { paths: Record<string, Record<string, { operationId?: string }>> };
  return Object.entries(contract.paths).flatMap(([path, methods]) => Object.entries(methods)
    .filter(([method]) => ["get", "put", "post", "patch", "delete"].includes(method))
    .map(([method, operation]) => ({ operationId: operation.operationId ?? `${method} ${path}`, method: method.toUpperCase(), path })));
}

/**
 * A harmless request for each operation, by id: the path's parameters filled in and a body that changes nothing new
 * (the switch is set to on, as seeded; a listed field is set to its default `suggest`). An operation with no recipe
 * here is a new one, and fails the check until a recipe is added.
 */
const RECIPES: Record<string, { parameters?: Record<string, string>; body?: unknown }> = {
  askAssistant: { body: { question: "Which synthetic working group met last week?" } },
  readAiSwitch: {},
  changeAiSwitch: { body: { enabled: true } },
  listAiFieldModes: {},
  readAiFieldMode: { parameters: { table: "capture-item", column: "summary" } },
  changeAiFieldMode: { parameters: { table: "capture-item", column: "summary" }, body: { mode: "suggest" } },
};

/** The contract's operations that do not answer 200 through this backend, as the hub administrator U4. */
async function operationsNotAnswering(system: StartedSystem): Promise<string[]> {
  const token = await system.tokenFor(U4);
  const failing: string[] = [];
  for (const operation of contractOperations()) {
    const recipe = RECIPES[operation.operationId];
    if (!recipe) {
      failing.push(`${operation.operationId} (no recipe)`);
      continue;
    }
    const path = operation.path.replace(/\{(\w+)\}/g, (_, name: string) => encodeURIComponent(recipe.parameters?.[name] ?? ""));
    const reply = await callHub(system, operation.method, path, token, recipe.body);
    if (reply.status !== 200) failing.push(operation.operationId);
  }
  return failing;
}

let system: StartedSystem;
let unblock: () => void;
let startedIn: number;
beforeAll(async () => {
  unblock = blockOutboundNetwork();
  const startedAt = Date.now();
  system = await startSystem({ write: () => undefined });
  startedIn = Date.now() - startedAt;
}, 300_000);
afterAll(async () => {
  await system?.stop();
  unblock?.();
}, 60_000);

describe("T-START-01 (mock part) the assistant mock starts with the others", () => {
  it("the assistant-mock part is ready on an https loopback address, and every part is ready within 300 s", async () => {
    expect(system.partNames).toContain("assistant-mock");
    expect(system.addresses["assistant-mock"]).toMatch(/^https:\/\/127\.0\.0\.1:\d+$/);
    expect(startedIn).toBeLessThan(300_000);
    // Recorded as evidence in implementation-notes (T035); real timing is F-036's.
    console.log(`T-START-01 observed: every part ready in ${startedIn} ms`);
    const health = await sendToMock(system.assistant, "GET", "/_srih/health", { "x-srih-mock-run": system.assistant.runCredential });
    expect(health.status).toBe(200);
  });

  it("the readiness-only mock-SYS-009 part no longer exists", () => {
    expect(system.partNames).not.toContain("mock-SYS-009");
  });

  it("the assistant mock's run holds the seed of the current pack version", () => {
    const summary = system.assistant.mock.seedSummary(system.assistant.runId);
    expect(summary?.questionCount).toBe(92); // 65 of F-019, 14 of F-028 (CR-F028-03), 8 of F-022 (AQ-F022-01 to -08) and 5 of F-029 (AQ-F029-01 to -05); seed-routing records them
    expect(summary?.packVersion).toMatch(/^\d+\.\d+\.\d+$/);
  });
});

describe("T-START-01 (BFF part) the six operations of the BFF contract answer through the started backend", () => {
  it("the contract lists six operations, and each answers 200", async () => {
    expect(contractOperations().map((operation) => operation.operationId).sort())
      .toEqual(["askAssistant", "changeAiFieldMode", "changeAiSwitch", "listAiFieldModes", "readAiFieldMode", "readAiSwitch"]);
    expect(await operationsNotAnswering(system)).toEqual([]);
  });

  it("the same check fails on a backend started without the assistant module (a test seam)", async () => {
    // `backendExtras` is spread after the assistant services, so this starts the backend with none: the ask route
    // then answers 503 (fail closed), and the check names it.
    const without = await startSystem({ write: () => undefined, backendExtras: { assistant: undefined } });
    try {
      expect(await operationsNotAnswering(without)).toEqual(["askAssistant"]);
    } finally {
      await without.stop();
    }
  }, 300_000);
});
