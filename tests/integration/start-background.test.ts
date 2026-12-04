// T063: the background service starts under the simulation profile on its job-control port and answers liveness
// (FR-002, quickstart, SIM-RT-04). F-013 T015: the service is a part of the started system (R-02), so the test starts
// it through the shared helper on a chosen port, as JOB_CONTROL_PORT sets it for the command.
import { readFileSync } from "node:fs";
import net from "node:net";
import { describe, expect, it } from "vitest";
import { startSystem } from "../helpers/started-system";

/** A port nothing is listening on right now. */
function freePort(): Promise<number> {
  return new Promise((resolve) => {
    const probe = net.createServer();
    probe.listen(0, "127.0.0.1", () => {
      const { port } = probe.address() as net.AddressInfo;
      probe.close(() => resolve(port));
    });
  });
}

describe("start:background", () => {
  it("starts on the job-control port it is given and answers liveness with 200", async () => {
    const port = await freePort();
    const system = await startSystem({ write: () => undefined, portOverrides: { background: port } });
    try {
      expect(system.background.service.port).toBe(port);
      const reply = await fetch(`http://127.0.0.1:${port}/health/live`);
      expect(reply.status).toBe(200);
    } finally {
      await system.stop();
    }
  });

  it("is a script in package.json that runs the simulated start", () => {
    const scripts = (JSON.parse(readFileSync("package.json", "utf8")) as { scripts: Record<string, string> }).scripts;
    expect(scripts["start:background"]).toBe("tsx scripts/start-background-simulated.ts");
  });
});
