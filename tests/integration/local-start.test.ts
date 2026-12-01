// Tests tenant-free local start for FR-012, FR-017, FR-018, FR-004, SC-004,
// NFR-INT-09, NFR-INT-10, SIM-TEN-08, SIM-MCK-02, SIM-MCK-03,
// SIM-MCK-14, SIM-PRN-04 and SIM-PRN-12.
import { describe, expect, it } from "vitest";
import { startLocalMockSuite, startLocalPlaceholders, stopLocalMockSuite } from "../../scripts/start-local";

describe("F-001 local start", () => {
  it("reports a tenant-free placeholder result", () => {
    const result = startLocalPlaceholders([]);
    expect(result).toBe(true);
  });
});

// F-012 T047 (FR-016, SIM-MCK-13, SIM-MCK-14, SIM-CON-10, SC-006, TS-32): the flows mock starts with the
// other mocks, offline, within the 300 second budget. This is the one place the start time is timed.
describe("F-012 local start with the flows mock", () => {
  it("reports the flows mock ready within 300 seconds with the network blocked", async () => {
    const reported: string[] = [];
    const writeStderr = process.stderr.write;
    const realFetch = globalThis.fetch;
    process.stderr.write = ((text: string) => {
      reported.push(text);
      return true;
    }) as typeof process.stderr.write;
    // "Network blocked": any request that leaves the loopback address fails.
    globalThis.fetch = ((input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => {
      if (!String(input).startsWith("http://127.0.0.1")) return Promise.reject(new Error("network blocked"));
      return realFetch(input, init);
    }) as typeof fetch;

    const startedAt = performance.now();
    try {
      const succeeded = await startLocalMockSuite(undefined, 0, 0);
      const elapsedSeconds = (performance.now() - startedAt) / 1000;

      expect(succeeded).toBe(true);
      expect(elapsedSeconds).toBeLessThan(300);
      const readyLine = reported.find((line) => line.startsWith("local-start: flows-mock url=") && line.includes("result=ready"));
      expect(readyLine).toBeDefined();
      expect(reported.some((line) => line.startsWith("local-start: mock-control url=") && line.includes("result=ready"))).toBe(true);

      const flowsUrl = /url=(http:\/\/127\.0\.0\.1:\d+)/.exec(readyLine as string)?.[1] as string;
      const unauthenticated = await fetch(`${flowsUrl}/providers/Microsoft.ProcessSimple/environments/Default-synthetic/flows/synthetic-reminder-flow/runs?api-version=2016-11-01`);
      expect(unauthenticated.status).toBe(401);
    } finally {
      await stopLocalMockSuite();
      process.stderr.write = writeStderr;
      globalThis.fetch = realFetch;
    }
  });
});
