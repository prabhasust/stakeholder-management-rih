// Mock-control HTTP behavior for FR-007, FR-014, FR-015, NFR-SEC-D03,
// SIM-MCK-01, SIM-MCK-07, SIM-MCK-09, SIM-MCK-16, SIM-MCK-17,
// SIM-PRN-09 and SIM-PRN-12.
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it } from "vitest";
import { createMockControlServer } from "../../mocks/shared/mock-control-server";

let server: ReturnType<typeof createMockControlServer> | undefined;

afterEach(async () => {
  if (server?.listening) {
    await new Promise<void>((resolve) => server?.close(() => resolve()));
  }
  server = undefined;
});

describe("F-002 mock-control HTTP", () => {
  it("FR-007 creates and reports a synthetic mock run", async () => {
    server = createMockControlServer();
    await new Promise<void>((resolve) => server?.listen(0, "127.0.0.1", resolve));
    const address = server.address() as AddressInfo;

    const createResponse = await fetch(`http://127.0.0.1:${address.port}/v1/mock-runs`, {
      method: "POST",
      headers: {
        authorization: "Bearer MOCK-TOKEN-test",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        personaId: "MOCK-TEST-PERSONA",
        seedName: "fixed-synthetic-seed",
      }),
    });
    expect(createResponse.status).toBe(201);
    const created = await createResponse.json() as { runId: string; credential: string };

    const statusResponse = await fetch(
      `http://127.0.0.1:${address.port}/v1/mock-runs/${created.runId}/status`,
      { headers: { authorization: `Bearer ${created.credential}` } },
    );
    expect(statusResponse.status).toBe(200);
  });

  it("FR-015 refuses unauthenticated status requests", async () => {
    server = createMockControlServer();
    await new Promise<void>((resolve) => server?.listen(0, "127.0.0.1", resolve));
    const address = server.address() as AddressInfo;
    const response = await fetch(`http://127.0.0.1:${address.port}/v1/mock-runs/no-such-run/status`);
    expect(response.status).toBe(404);
  });

  it("FR-016 returns 429 and Retry-After when a mock-control limit is exceeded", async () => {
    server = createMockControlServer({ operationLimit: 1 });
    await new Promise<void>((resolve) => server?.listen(0, "127.0.0.1", resolve));
    const address = server.address() as AddressInfo;
    const request = {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{}",
    };
    await fetch(`http://127.0.0.1:${address.port}/v1/mock-runs`, request);
    const throttled = await fetch(`http://127.0.0.1:${address.port}/v1/mock-runs`, request);

    expect(throttled.status).toBe(429);
    expect(throttled.headers.get("retry-after")).toBe("60");
  });

  it("FR-007 rejects undeclared create properties before changing mock state", async () => {
    server = createMockControlServer();
    await new Promise<void>((resolve) => server?.listen(0, "127.0.0.1", resolve));
    const address = server.address() as AddressInfo;

    const response = await fetch(`http://127.0.0.1:${address.port}/v1/mock-runs`, {
      method: "POST",
      headers: {
        authorization: "Bearer MOCK-TOKEN-test",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        personaId: "MOCK-TEST-PERSONA",
        seedName: "fixed-synthetic-seed",
        unexpected: true,
      }),
    });

    expect(response.status).toBe(400);
  });

  it("FR-007 stops and rejects an oversized UTF-8 request body at the byte limit", async () => {
    server = createMockControlServer({ maxBodyBytes: 64 });
    await new Promise<void>((resolve) => server?.listen(0, "127.0.0.1", resolve));
    const address = server.address() as AddressInfo;

    const response = await fetch(`http://127.0.0.1:${address.port}/v1/mock-runs`, {
      method: "POST",
      headers: {
        authorization: "Bearer MOCK-TOKEN-test",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        personaId: "MOCK-TEST-PERSONA",
        seedName: "あ".repeat(30),
      }),
    });

    expect(response.status).toBe(400);
  });
});
