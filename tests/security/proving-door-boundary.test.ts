// T012 (TS-30; FR-028, NFR-SEC-D06, DEC-F013-01, threat T-08): the test-only proving write door can never reach the
// product. Nothing under services/, apps/ or the start command imports it, and the backend refuses at start to mount
// test routes unless the mode is simulated and the test harness variable is set.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { loadEnvironmentProfile } from "../../services/bff/src/config/environment-profile";
import { createBackendServer, type BackendOptions } from "../../services/bff/src/server";
import { agreeingMembership } from "../support/agreeing-membership";

const simulatedProfile = () => loadEnvironmentProfile("tests/fixtures/environment-profiles/simulated.json");

const PROVING_DOOR = "framework-write-door";

/** Every source file under a folder. */
function sourcesUnder(folder: string): string[] {
  return readdirSync(folder).flatMap((name) => {
    const path = join(folder, name);
    if (statSync(path).isDirectory()) return name === "node_modules" ? [] : sourcesUnder(path);
    return /\.(ts|tsx|js|mjs)$/.test(name) ? [path] : [];
  });
}

const tls = { cert: readFileSync(".local/tls/cert.pem"), key: readFileSync(".local/tls/key.pem") };
const testRoutes: BackendOptions["testRoutes"] = async () => false;
// F-009: the backend needs a membership source; this test is about test routes, so the directory agrees with every token.
const membership = agreeingMembership();
const hadHarness = process.env.SRIH_TEST_HARNESS;
afterEach(() => {
  if (hadHarness === undefined) delete process.env.SRIH_TEST_HARNESS;
  else process.env.SRIH_TEST_HARNESS = hadHarness;
});

describe("TS-30 the proving write door stays in tests", () => {
  it("nfr_sec_d06 nothing under services/, apps/ or scripts/start-local.ts imports the proving door", () => {
    const offenders = [...sourcesUnder("services"), ...sourcesUnder("apps"), "scripts/start-local.ts"]
      .filter((path) => readFileSync(path, "utf8").includes(PROVING_DOOR));
    expect(offenders).toEqual([]);
  });

  it("fr_028 the backend refuses test routes at start without the harness variable", () => {
    delete process.env.SRIH_TEST_HARNESS;
    expect(() => createBackendServer({ profile: simulatedProfile(), tls, testRoutes, membership })).toThrow(/test routes/i);
  });

  it("fr_028 the backend refuses test routes at start in a mode other than simulated, even with the harness variable", () => {
    process.env.SRIH_TEST_HARNESS = "1";
    expect(() => createBackendServer({ profile: { ...simulatedProfile(), mode: "sandbox" }, tls, testRoutes, membership })).toThrow(/test routes/i);
  });

  it("fr_028 the backend takes test routes in simulated mode with the harness variable", () => {
    process.env.SRIH_TEST_HARNESS = "1";
    expect(() => createBackendServer({ profile: simulatedProfile(), tls, testRoutes, membership })).not.toThrow();
  });
});
