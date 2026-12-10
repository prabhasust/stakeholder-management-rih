// F-026 T058 (TS-21; NFR-003, NFR-INT-09, NFR-INT-10, NFR-INT-11, FR-017; threat T-18): offline and residency.
// - The F-026 suites pass with outbound network blocked except loopback and with no tenant setting. This file starts
//   further Vitest runs with `vitest.accountability-offline.config.ts` and checks that each passed. They are split so
//   that no run nears the 600 s limit a run has, as F-021 and F-023 did; none is skipped.
// - No new dependency: `package.json` lists the same packages as where this branch left `main`.
// - A mock token on a real door is refused with 401 (T-18): outside simulated mode the backend takes no mock token.
// The region and service half of the residency check is `governance/scripts/check_residency.py` (T059).
import { execFileSync, spawnSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { bearer, issueToken, startBackendForTest } from "../helpers/backend-harness";
import { startIdentityMockForTest, type IdentityMockHarness } from "../helpers/identity-mock-harness";

const RUNS: ReadonlyArray<[string, readonly string[]]> = [
  ["the board, dropped-filter, fault, filter and list suites", ["tests/system/accountability-b", "tests/system/accountability-d", "tests/system/accountability-fa", "tests/system/accountability-fi", "tests/system/accountability-l"]],
  ["the other system suites and the access probe", ["tests/system/accountability-ob", "tests/system/accountability-q", "tests/system/accountability-r", "tests/system/accountability-s", "tests/system/access-probe-accountability"]],
  ["the unit, contract, integration and security suites", ["tests/unit/accountability-", "tests/contract/accountability-", "tests/contract/record-store-f026", "tests/integration/accountability-", "tests/security/accountability-"]],
  ["the web suites", ["apps/web/src/features/accountability/", "apps/web/src/shared/records/PinnedGroups"]],
];

/** Vitest's own entry point, found the way Node finds the package (this folder may have no node_modules of its own). */
const VITEST = join(dirname(createRequire(join(process.cwd(), "package.json")).resolve("vitest/package.json")), "vitest.mjs");

/** This process's settings without any tenant setting, so no run can reach a tenant even by mistake. */
function settingsWithoutTenant(): NodeJS.ProcessEnv {
  return Object.fromEntries(Object.entries(process.env).filter(([name]) => !/TENANT/i.test(name)));
}

describe("TS-21 the F-026 suites with outbound network blocked and no tenant setting", () => {
  it("every F-026 suite is in one of the runs", () => {
    const testSuites = ["system", "unit", "contract", "integration", "security"].flatMap((folder) =>
      readdirSync(`tests/${folder}`)
        .filter((name) => /^(accountability-|access-probe-accountability|record-store-f026).*\.test\.ts$/.test(name) && name !== "accountability-offline.test.ts")
        .map((name) => `tests/${folder}/${name}`));
    const webSuites = readdirSync("apps/web/src/features/accountability").filter((name) => name.endsWith(".test.tsx"))
      .map((name) => `apps/web/src/features/accountability/${name}`);
    const suites = [...testSuites, ...webSuites];
    expect(suites.length).toBeGreaterThan(20);
    expect(suites.filter((suite) => !RUNS.some(([, filters]) => filters.some((filter) => suite.startsWith(filter))))).toEqual([]);
  });

  it.each(RUNS)("%s pass", (_what, filters) => {
    const run = spawnSync(process.execPath, [VITEST, "run", "--config", "vitest.accountability-offline.config.ts", "--maxWorkers=2", ...filters], {
      // Why maxBuffer: the child prints one connector log line per call, which passes spawnSync's 1 MiB default.
      encoding: "utf8", timeout: 600_000, maxBuffer: 256 * 1024 * 1024, env: { ...settingsWithoutTenant(), NO_COLOR: "1", FORCE_COLOR: "0" },
    });
    const output = `${run.stdout}\n${run.stderr}`;
    const failureLines = output.split("\n").filter((line) => /FAIL|Error|Test Files|Tests\s/.test(line));
    const detail = `status=${run.status} signal=${run.signal} error=${run.error}\n${failureLines.join("\n")}`.slice(0, 4000);
    expect(run.status, detail).toBe(0);
    expect(output).toMatch(/Test Files\s+\d+ passed/);
  }, 620_000);
});

describe("NFR-INT-11 no new dependency", () => {
  it("package.json lists the same packages as where this branch left main", () => {
    const base = execFileSync("git", ["merge-base", "HEAD", "main"], { encoding: "utf8" }).trim();
    const before = JSON.parse(execFileSync("git", ["show", `${base}:package.json`], { encoding: "utf8" }));
    const now = JSON.parse(readFileSync("package.json", "utf8"));
    expect({ dependencies: now.dependencies, devDependencies: now.devDependencies })
      .toEqual({ dependencies: before.dependencies, devDependencies: before.devDependencies });
  });
});

describe("T-18 a mock token on a real door", () => {
  let identity: IdentityMockHarness;
  beforeAll(async () => { identity = await startIdentityMockForTest(); });
  afterAll(async () => { await identity.close(); });

  it("is refused with 401 by the accountability door outside simulated mode", async () => {
    const backend = await startBackendForTest({ identity, changeCheckedProfile: (profile) => ({ ...profile, mode: "sandbox" }) });
    try {
      // The same synthetic user the F-004 mock-token test signs in with.
      const token = await issueToken(identity, { userPrincipalName: "test.user01@evo-sim.example" });
      const reply = await backend.request("/api/v1/accountability", { headers: bearer(token) });
      expect(reply.status).toBe(401);
      expect(backend.log.entries.at(-1)?.reason).toBe("mock_token_refused");
    } finally {
      await backend.close();
    }
  });
});
