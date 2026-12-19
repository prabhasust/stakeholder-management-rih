// F-042 T011 (T-STR-01; FR-023, SIM-MCK-14, NFR-ARC-02): the one start brings up the warehouse mock (SYS-016) beside every other
// part: its own part, on loopback over TLS, with its seed loaded, and not also made as a readiness-only `mock-SYS-016` part.
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";

const FIVE_MINUTES_SECONDS = 300;
const LOOPBACK_TLS = /^https:\/\/127\.0\.0\.1:\d+$/;

let running: StartedSystem;
beforeAll(async () => {
  running = await startSystem({ outputFolder: mkdtempSync(join(tmpdir(), "f042-warehouse-start-")) });
}, 320_000);
afterAll(async () => { await running?.stop(); });

describe("T-STR-01 the warehouse mock starts with every other part", () => {
  it("starts warehouse-mock, ready within 300 s, with no generic mock-SYS-016 part", () => {
    expect(running.partNames).toContain("warehouse-mock");
    expect(running.partNames).not.toContain("mock-SYS-016");
    expect(running.readySeconds).toBeLessThanOrEqual(FIVE_MINUTES_SECONDS);
  });

  it("listens on 127.0.0.1 over TLS only", () => {
    expect(running.addresses["warehouse-mock"]).toMatch(LOOPBACK_TLS);
  });
});
