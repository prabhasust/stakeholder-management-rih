// The F-040 suites need no network (F-040 NFR-003, SIM-ENV-05). Test: T-OFF-01. Every suite blocks outbound calls
// from its first line; the parity suite is the one exception, because a person may point it at a sandbox, and its
// target blocks outbound calls itself in simulated mode.
import "../support/offline-setup";
import { readdirSync, readFileSync } from "node:fs";
import { connect } from "node:net";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const PARITY_SUITE = "con-22-parity.test.ts";
const SUITE_NAME = /^(con-22-|messaging-seed).*\.test\.ts$/;

const suites = ["unit", "contract", "integration", "security"].flatMap((folder) =>
  readdirSync(join("tests", folder)).filter((name) => SUITE_NAME.test(name)).map((name) => join("tests", folder, name)));

describe("t_off_01 offline", () => {
  it("every F-040 suite imports the offline setup", () => {
    expect(suites.length).toBeGreaterThan(20);
    const without = suites.filter((path) => !path.endsWith(PARITY_SUITE))
      .filter((path) => !readFileSync(path, "utf8").includes('import "../support/offline-setup";'));
    expect(without).toEqual([]);
  });

  it("the parity suite's target calls the same blocker in simulated mode", () => {
    expect(readFileSync("tests/helpers/con-22-parity-target.ts", "utf8")).toMatch(/async function simulatedTarget[^}]*blockOutboundNetwork\(\);/);
  });

  it("a connection off this computer is refused", () => {
    // 192.0.2.1 is reserved for documentation; nothing is there.
    expect(() => connect({ host: "192.0.2.1", port: 443 })).toThrow("Outbound network is blocked");
  });
});
