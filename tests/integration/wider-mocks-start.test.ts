// F-042 T015 (T-STR-01; FR-023, SIM-MCK-14, NFR-ARC-02, NFR-INT-10): the one start brings up the warehouse, database and
// reporting mocks together with every other part, ready within 5 minutes with no network: each has its own part, on loopback
// over TLS, and none is also made as a readiness-only `mock-SYS-…` part. The ports are 3455, 3456 and 3457 when the command
// starts them; the helper picks free ones.
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { settingsPorts } from "../../scripts/local-system/system-definition";
import { startSystem, type StartedSystem } from "../helpers/started-system";

const FIVE_MINUTES_SECONDS = 300;
const LOOPBACK_TLS = /^https:\/\/127\.0\.0\.1:\d+$/;
const PARTS = [["warehouse-mock", "SYS-016"], ["database-mock", "SYS-025"], ["reporting-mock", "SYS-026"]] as const;

let running: StartedSystem;
beforeAll(async () => {
  running = await startSystem({ outputFolder: mkdtempSync(join(tmpdir(), "f042-wider-start-")) });
}, 320_000);
afterAll(async () => { await running?.stop(); });

describe("T-STR-01 all three wider-backend mocks start together with every other part", () => {
  it("starts the three parts, ready within 300 s, with no generic mock-SYS-016, mock-SYS-025 or mock-SYS-026 part", () => {
    for (const [part, sysId] of PARTS) {
      expect(running.partNames, part).toContain(part);
      expect(running.partNames, sysId).not.toContain(`mock-${sysId}`);
    }
    expect(running.readySeconds).toBeLessThanOrEqual(FIVE_MINUTES_SECONDS);
  });

  it("listens on 127.0.0.1 over TLS only, each on its own address", () => {
    const addresses = PARTS.map(([part]) => running.addresses[part]);
    for (const address of addresses) expect(address).toMatch(LOOPBACK_TLS);
    expect(new Set(addresses).size).toBe(3);
  });

  it("takes the ports 3455, 3456 and 3457 from the command's settings", () => {
    const ports = settingsPorts(
      { mockControlUrl: "https://127.0.0.1:3000", proxyPort: 3001, scenarioEnginePort: 3002 } as never,
      { identity: { trustedIssuer: "https://127.0.0.1:3003" }, jobControl: undefined } as never,
      {},
    );
    expect([ports.warehouse, ports.database, ports.reportingTool]).toEqual([3455, 3456, 3457]);
  });
});
