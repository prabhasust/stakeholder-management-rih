// F-041 T012: T-SEC-02 (FR-020, FR-002; NFR-SEC-D07): the simulated service key and webhook secret are made at each
// start, are long enough to be unguessable, and appear in no output.
import { describe, expect, it, vi } from "vitest";
import { startSystem } from "../helpers/started-system";

interface Observed {
  key: string;
  secret: string;
  output: string;
}

/** Starts the system, uses both credentials once, and gathers everything it wrote or shows. */
async function observeOneStart(): Promise<Observed> {
  const lines: string[] = [];
  const spies = [process.stdout, process.stderr].map((stream) => vi.spyOn(stream, "write").mockImplementation((chunk) => {
    lines.push(String(chunk));
    return true;
  }));
  const system = await startSystem({ write: (line) => lines.push(line) });
  try {
    const { runId, mock } = system.saas;
    await mock.deliver(runId, { variant: "signed", eventId: "SAAS-EVT-001" });
    const shown = [mock.statusView(runId), system.simulation.environment.manager.status(runId), mock.describe(), mock.receivedCalls(runId)];
    return {
      key: system.saas.secrets.getSecret("saas-service-key"),
      secret: system.saas.secrets.getSecret("saas-webhook-secret"),
      output: `${lines.join("\n")}\n${JSON.stringify(shown)}`,
    };
  } finally {
    await system.stop();
    for (const spy of spies) spy.mockRestore();
  }
}

describe("T-SEC-02 the simulated credentials", () => {
  it("are at least 32 random bytes, new at each start, and written nowhere", async () => {
    const first = await observeOneStart();
    const second = await observeOneStart();

    for (const value of [first.key, first.secret, second.key, second.secret]) {
      expect(Buffer.from(value, "base64url").length).toBeGreaterThanOrEqual(32);
    }
    expect(new Set([first.key, first.secret, second.key, second.secret]).size).toBe(4);
    for (const start of [first, second]) {
      expect(start.output).not.toContain(start.key);
      expect(start.output).not.toContain(start.secret);
    }
  }, 300_000);
});
