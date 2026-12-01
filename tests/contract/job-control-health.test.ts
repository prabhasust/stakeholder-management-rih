// T056: health endpoints need no token and show states only (FR-004, BE-15, T-19, TS-40).
import { afterEach, describe, expect, it } from "vitest";
import { loadContractFile, schemaFromContract, validateAgainstSchema } from "../support/contract-shape";
import { startServiceHarness, type ServiceHarness } from "../support/background-harness";

const contract = loadContractFile("contracts/background/job-control.openapi.yaml");
const health = schemaFromContract(contract, "Health");

let harness: ServiceHarness | undefined;
afterEach(async () => {
  await harness?.stop();
  harness = undefined;
});

describe("job-control health", () => {
  it("answers liveness and readiness without a token, with a body that matches Health", async () => {
    harness = await startServiceHarness();
    for (const path of ["/health/live", "/health/ready"]) {
      const reply = await harness.call("GET", path);
      expect([200, 503], path).toContain(reply.status);
      expect(validateAgainstSchema(health, reply.body, contract), path).toEqual([]);
    }
    expect((await harness.call("GET", "/health/live")).status).toBe(200);
  });

  it("shows the state of each dependency and nothing else", async () => {
    harness = await startServiceHarness();
    const reply = await harness.call("GET", "/health/ready");
    const body = reply.body as { status: string; dependencies?: Record<string, string> };
    expect(body.status).toBe("ok");
    expect(Object.keys(body.dependencies ?? {}).sort()).toEqual(["CON-09", "CON-13"]);
  });
});
