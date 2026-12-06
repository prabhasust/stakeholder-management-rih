// F-017 T034 (T-OFF-01; NFR-003, NFR-RF-01): the F-017 suites pass with outbound network blocked except loopback.
// It starts a second Vitest run with `vitest.outlook-offline.config.ts`, whose setup file refuses any connection to a
// host other than this computer (F-005's blocker, proved by `records-offline.test.ts` and reused here), and checks
// that the run passed.
//
// The two pack-version cases are left out of that run (pr feedback 1 item j). They test the pack version, not the
// network, and they assert the literal 2.7.0 (pr feedback 2), so they fail on this branch until F-017 is rebased on
// F-014 and given 2.7.0 (pr feedback 1 items 1 and 3).
// Leaving them out keeps this test about network failures only. They still run, and are still expected to fail until
// then, in the full `npm test`.
import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";

/** The names of the two pack-version cases (`outlook-mock-seed.test.ts`, `all-seeds-pack-version.test.ts`). */
const PACK_VERSION_CASES = [
  "puts both Outlook seeds at F-017's pack version 2.7.0",
  "is F-017's pack version 2.7.0",
];

const escapeForRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** A test name pattern that matches every test except the pack-version cases. */
const ALL_BUT_PACK_VERSION_CASES = `^(?!.*(?:${PACK_VERSION_CASES.map(escapeForRegExp).join("|")})).*$`;

describe("T-OFF-01 the F-017 suites with outbound network blocked", () => {
  it("pass", () => {
    const run = spawnSync(process.execPath, [
      "node_modules/vitest/vitest.mjs", "run", "--config", "vitest.outlook-offline.config.ts", "--maxWorkers=2",
      "--testNamePattern", ALL_BUT_PACK_VERSION_CASES,
    ], {
      encoding: "utf8", timeout: 600_000, env: { ...process.env, NO_COLOR: "1", FORCE_COLOR: "0" },
    });
    // A failure shows the end of the child's output, which names the failing test.
    expect(run.status, `${run.stdout}\n${run.stderr}`.slice(-3000)).toBe(0);
    expect(run.stdout + run.stderr).toMatch(/Test Files\s+\d+ passed/);
  }, 620_000);

  it("leaves out only the two pack-version cases", () => {
    const pattern = new RegExp(ALL_BUT_PACK_VERSION_CASES);
    for (const name of PACK_VERSION_CASES) expect(pattern.test(`T-SEED-02 versions ${name}`), name).toBe(false);
    expect(pattern.test("T-SEED-02 versions holds every other seed exactly as the generator derives it, apart from its pack version")).toBe(true);
    expect(pattern.test("T-OFF-01 the F-017 suites with outbound network blocked pass")).toBe(true);
  });
});
