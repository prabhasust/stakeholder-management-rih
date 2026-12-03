// Backend router for FR-029, FR-028 and SIM-MCK-13 (TS-MOCK-01): a backend mock mounts on the mock server.
import { afterEach, describe, expect, it } from "vitest";
import { BackendRouter } from "../../mocks/shared/backend-router";
import { startMockServer, type RunningMockServer } from "../support/start-mock-server";

let running: RunningMockServer | undefined;

afterEach(async () => {
  await running?.stop();
  running = undefined;
});

async function createRun(baseUrl: string): Promise<{ runId: string; credential: string }> {
  const response = await fetch(`${baseUrl}/v1/mock-runs`, {
    method: "POST",
    headers: { authorization: "Bearer MOCK-TOKEN-test", "content-type": "application/json" },
    body: JSON.stringify({ personaId: "MOCK-TEST-PERSONA", seedName: "fixed-synthetic-seed" }),
  });
  return await response.json() as { runId: string; credential: string };
}

describe("F-008 backend router", () => {
  it("FR-029 SIM-MCK-13: a route registered through the router answers on the mock server, inside the run", async () => {
    const router = new BackendRouter();
    router.register("/siem", async (request, response, context) => {
      response.setHeader("content-type", "application/json");
      response.end(JSON.stringify({ runId: context.runId, subPath: context.subPath, method: request.method }));
    });
    running = await startMockServer({ backendRouter: router });
    const run = await createRun(running.baseUrl);

    const response = await fetch(`${running.baseUrl}/v1/mock-runs/${run.runId}/siem/events/list`, {
      headers: { authorization: `Bearer ${run.credential}` },
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ runId: run.runId, subPath: "/events/list", method: "GET" });
  });

  it("FR-028: a backend route is refused when the run does not exist", async () => {
    const router = new BackendRouter();
    router.register("/pam", async (_request, response) => {
      response.end("{}");
    });
    running = await startMockServer({ backendRouter: router });

    const response = await fetch(`${running.baseUrl}/v1/mock-runs/no-such-run/pam/requests`);

    expect(response.status).toBe(404);
  });

  it("FR-029: the control routes behave as before when a router is mounted", async () => {
    const router = new BackendRouter();
    running = await startMockServer({ backendRouter: router });
    const run = await createRun(running.baseUrl);

    const status = await fetch(`${running.baseUrl}/v1/mock-runs/${run.runId}/status`, {
      headers: { authorization: `Bearer ${run.credential}` },
    });
    const unknown = await fetch(`${running.baseUrl}/v1/mock-runs/${run.runId}/nothing-here`);

    expect(status.status).toBe(200);
    expect(unknown.status).toBe(404);
  });
});
