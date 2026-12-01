// T063: `npm run start:background` starts the service under the simulation profile on JOB_CONTROL_PORT
// (FR-002, quickstart, SIM-RT-04).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { startBackgroundSimulated } from "../../scripts/start-background-simulated";

describe("start:background", () => {
  it("starts on JOB_CONTROL_PORT and answers liveness with 200", async () => {
    const service = await startBackgroundSimulated({ JOB_CONTROL_PORT: "39211" });
    try {
      expect(service.port).toBe(39211);
      const reply = await fetch("http://127.0.0.1:39211/health/live");
      expect(reply.status).toBe(200);
    } finally {
      await service.stop();
    }
  });

  it("is a script in package.json that runs the simulated start", () => {
    const scripts = (JSON.parse(readFileSync("package.json", "utf8")) as { scripts: Record<string, string> }).scripts;
    expect(scripts["start:background"]).toBe("tsx scripts/start-background-simulated.ts");
  });
});
