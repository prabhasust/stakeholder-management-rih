// F-027 T018 (T-START-01 mock part; FR-041, NFR-002, NFR-INT-09, SIM-MCK-14): one start, with outbound network blocked,
// readies the reports mock on loopback with every other part in under 300 s; the readiness-only `mock-SYS-008` is gone.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { loadSimulationSettings } from "../../mocks/scenario-engine/environment-guard";
import { DEFAULT_LOCAL_PROFILE } from "../../scripts/local-system/start-system";
import { settingsPorts } from "../../scripts/local-system/system-definition";
import { loadEnvironmentProfile } from "../../services/bff/src/config/environment-profile";
import { callReports } from "../helpers/reports-mock-harness";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { blockOutboundNetwork } from "../support/block-outbound-network";

let system: StartedSystem;
let unblock: () => void;
let startedInMilliseconds: number;
beforeAll(async () => {
  unblock = blockOutboundNetwork();
  const startedAt = Date.now();
  system = await startSystem({ write: () => undefined });
  startedInMilliseconds = Date.now() - startedAt;
}, 300_000);
afterAll(async () => {
  await system?.stop();
  unblock?.();
}, 60_000);

describe("T-START-01 (mock part) the reports mock starts with the others", () => {
  it("the reports-mock part is ready on an https loopback address, and every part is ready within 300 s", async () => {
    expect(system.partNames).toContain("reports-mock");
    expect(system.addresses["reports-mock"]).toMatch(/^https:\/\/127\.0\.0\.1:\d+$/);
    expect(startedInMilliseconds).toBeLessThan(300_000);
    expect((await callReports(system.reports, "GET", "/_srih/health", {})).status).toBe(200);
  });

  it("the command's own port for it is 3449", () => {
    expect(settingsPorts(loadSimulationSettings(), loadEnvironmentProfile(DEFAULT_LOCAL_PROFILE), {}).reports).toBe(3449);
  });

  it("the readiness-only mock-SYS-008 part no longer exists", () => {
    expect(system.partNames).not.toContain("mock-SYS-008");
  });
});
