// Seedless mock runs for FR-034, SYN-SEED-01, SYN-PRN-10 and US4-5 (TS-PACK-05).
// Contract: specs/008-audit-labels-security-monitoring/contracts/seedless-mock-runs.openapi.yaml
import { afterEach, describe, expect, it } from "vitest";
import { startMockServer, type RunningMockServer } from "../support/start-mock-server";
import { validateResponse } from "../support/contract-validator";

const CONTRACT = "specs/008-audit-labels-security-monitoring/contracts/seedless-mock-runs.openapi.yaml";
const PATH = "/v1/seedless-mock-runs";

let running: RunningMockServer | undefined;

afterEach(async () => {
  await running?.stop();
  running = undefined;
});

/** `bearer` is the mock credential to send; pass null to send none (a default would hide the 401 case). */
async function post(body: unknown, bearer: string | null = "MOCK-TOKEN-test"): Promise<Response> {
  running ??= await startMockServer();
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (bearer) headers.authorization = `Bearer ${bearer}`;
  return await fetch(`${running.baseUrl}${PATH}`, { method: "POST", headers, body: JSON.stringify(body) });
}

describe("F-008 seedless mock runs", () => {
  it.each(["sys-011", "sys-012"])("US4-5 FR-034: starts a run with no seed for %s, as the contract declares", async (backend) => {
    const response = await post({ personaId: "MOCK-TEST-PERSONA", backend });
    const body = await response.json();

    expect(response.status).toBe(201);
    expect(validateResponse(CONTRACT, PATH, "post", 201, body)).toEqual([]);
    expect(body.state).toBe("ready");
  });

  it("SYN-SEED-01: a seeded backend (sys-010) is refused with 400", async () => {
    const response = await post({ personaId: "MOCK-TEST-PERSONA", backend: "sys-010" });
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(validateResponse(CONTRACT, PATH, "post", 400, body, "application/problem+json")).toEqual([]);
  });

  it("FR-034: an undeclared property and an unknown persona are refused with 400", async () => {
    const extra = await post({ personaId: "MOCK-TEST-PERSONA", backend: "sys-011", seedName: "x" });
    const unknown = await post({ personaId: "NO-SUCH-PERSONA", backend: "sys-011" });

    expect(extra.status).toBe(400);
    expect(unknown.status).toBe(400);
  });

  it("FR-034: a request with no mock token is refused with 401", async () => {
    const response = await post({ personaId: "MOCK-TEST-PERSONA", backend: "sys-011" }, null);

    expect(response.status).toBe(401);
  });

  it("SYN-PRN-10: the run's credential is a mock token that the status operation accepts", async () => {
    const created = await (await post({ personaId: "MOCK-TEST-PERSONA", backend: "sys-012" })).json();

    const status = await fetch(`${running?.baseUrl}/v1/mock-runs/${created.runId}/status`, {
      headers: { authorization: `Bearer ${created.credential}` },
    });

    expect(status.status).toBe(200);
  });
});
