// T046 (FR-017, FR-018, FR-019, SIM-RT-07, SIM-DAT-10; SC-009): the pack's generated scenario files, played by F-043's
// engine against the local landscape, give a run report in which 100% of actual results equal the expected ones,
// and together the runs cover every change kind of FR-019.
//
// TS-F009-SIM/02:
//   - `every-change-kind.yaml` (FR-019 items 1 to 9) and each `elevation-*.yaml` (item 10) play to the end in step
//     mode; every expectation in each run report is a pass, every step was played, and the run result is `pass`;
//   - a missing elevation file, or a report with any mismatch, fails the test;
//   - the same files parse unchanged for a sandbox profile (dry run): they hold no address, run id or mode of this
//     landscape, and the engine refuses to play them in sandbox mode in this build (F-043 FR-017), so a person runs
//     the sandbox play (T049, handoff.md).
//
// What runs: tests/support/f009-scenario-landscape.ts (F-043's environment, the identity mock on the reviewed seed,
// the real backend start whose pick-up reads that identity run, and the hub's jobs on the engine's ticks).
// Synthetic data only.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { EnvironmentGuardError } from "../../mocks/scenario-engine/environment-guard";
import { playScenarioById } from "../../mocks/scenario-engine/run-controller";
import { parseScenarioText } from "../../mocks/scenario-engine/scenario-file";
import { validateScenario } from "../../mocks/scenario-engine/scenario-validator";
import type { RunReport } from "../../mocks/scenario-engine/types";
import { TODAY } from "../helpers/simulation-harness";
import { answerKeyEntry, changeRecords } from "../support/f009-change-world";
import { startScenarioLandscape, type PamRoster, type ScenarioLandscape } from "../support/f009-scenario-landscape";

const FOLDER = "tests/scenarios/f009";
/** FR-019 item 10: one file per elevation kind of the answer key. */
const ELEVATION_FILES = {
  "elevation-approved": "elevation_approved",
  "elevation-overlap": "elevation_overlap",
  "elevation-removal-fails": "elevation_removal_fails",
  "elevation-never-approved": "elevation_never_approved",
} as const;
type ElevationFile = keyof typeof ELEVATION_FILES;

const parsed = (name: string) => validateScenario(parseScenarioText(readFileSync(`${FOLDER}/${name}.yaml`, "utf8")));

let landscape: ScenarioLandscape | undefined;
beforeEach(async () => {
  landscape = await startScenarioLandscape();
});
afterEach(async () => {
  await landscape?.close();
  landscape = undefined;
});

/**
 * Plays a file step by step, letting the hub's jobs finish after each step. `afterFirstStep` runs once the engine has
 * made its mock runs (the privileged access mock's groups are set there, as F-008's local jobs set them).
 */
async function playToEnd(name: string, afterFirstStep?: (before: Set<string>) => Promise<void>): Promise<RunReport> {
  const hub = landscape!;
  const before = hub.runIdsNow();
  const { run } = await playScenarioById(hub.env, `f009/${name}`, { timingMode: "step", targetProfile: "local", today: TODAY });
  let first = true;
  while (run.status().state === "waiting-for-trigger") {
    await run.trigger();
    await hub.jobs.settled();
    if (first && afterFirstStep) await afterFirstStep(before);
    first = false;
  }
  await run.whenFinished();
  return run.report();
}

/** Every expectation passed and every step was played: actual = expected for 100% of the report (SC-009). */
function expectAllMatched(name: string, report: RunReport): void {
  const mismatches = report.expectations.filter((expectation) => expectation.outcome !== "pass")
    .map((expectation) => `${expectation.expected} -> ${expectation.actual ?? expectation.reason ?? expectation.outcome}`);
  const notPlayed = report.events.filter((event) => event.outcome !== "played").map((event) => `${event.stepIndex} ${event.outcome} ${event.reason ?? ""}`);
  expect({ mismatches, notPlayed }, name).toEqual({ mismatches: [], notPlayed: [] });
  expect(report.expectations.length, name).toBeGreaterThan(0);
  expect(report.result, name).toBe("pass");
}

/**
 * The roster the privileged access mock needs for an elevation file: its requester and the cast's approver, by the
 * cast's person id (the id the engine sends the mock; the mock's contract refuses an address).
 */
function rosterFor(name: ElevationFile): PamRoster {
  const people = landscape!.cast.people;
  const requesterAddress = parsed(name).steps.find((step) => step.event === "pam.request" && step.action === undefined)!.user!;
  const requester = people.find((person) => person.address === requesterAddress)!.personId;
  const approver = people.find((person) => person.role === "pam-approver")!.personId;
  return { approverGroupId: "sim-elevation-approvers", approverMembers: [approver], supportGroupId: "sim-ust-support", supportMembers: [requester] };
}

describe("TS-F009-SIM/02 every change kind through the engine (SC-009)", () => {
  it("every-change-kind.yaml: 100% actual = expected; the identity run ends with each played record's after-state", async () => {
    const report = await playToEnd("every-change-kind");
    expectAllMatched("every-change-kind", report);

    // What the steps did in the directory: each account's last played record is the state the identity run holds.
    const run = landscape!.identityRun()!;
    const last = new Map(changeRecords().filter((record) => record.playedAtRunTime).map((record) => [record.directoryObjectId, record]));
    for (const [id, record] of last) {
      const user = run.findUserById(id)!;
      expect({ id, accountEnabled: user.accountEnabled, groupIds: [...run.groupIdsOf(id)].sort() }).toEqual({ id, ...record.after, groupIds: [...record.after.groupIds].sort() });
    }
  }, 120_000);

  it.each(Object.keys(ELEVATION_FILES) as ElevationFile[])("%s.yaml: 100% actual = expected", async (name) => {
    expect(existsSync(`${FOLDER}/${name}.yaml`), `${name}.yaml is missing`).toBe(true);
    const faultMode = name === "elevation-removal-fails" ? "removal_fails" as const : undefined;
    const report = await playToEnd(name, (before) => landscape!.prepareNewPamRun(before, rosterFor(name), faultMode));
    expectAllMatched(name, report);
    const itemId = parsed(name).trace.find((id) => id.startsWith("ELV-SIM-"))!;
    expect(answerKeyEntry(itemId).change).toBe(ELEVATION_FILES[name]);
  }, 60_000);
});

describe("TS-F009-SIM/02 the runs together cover every change kind of FR-019", () => {
  it("items 1 to 9 by change record and item 10 by elevation file; the folder holds every elevation file", () => {
    const files = readdirSync(FOLDER).map((file) => file.replace(/\.yaml$/, ""));
    for (const name of Object.keys(ELEVATION_FILES)) expect(files, `${name}.yaml is missing`).toContain(name);

    const everyKind = parsed("every-change-kind");
    const played = new Set(everyKind.steps.filter((step) => step.event === "identity.change").map((step) => step.change));
    const traced = new Set(everyKind.trace);
    // Played at run time: a step each. History (item 1) is already in the identity seed at T: traced, never replayed.
    for (const record of changeRecords()) {
      if (record.playedAtRunTime) expect(played.has(record.changeId), record.changeId).toBe(true);
      else expect([traced.has(record.changeId), played.has(record.changeId)], record.changeId).toEqual([true, false]);
    }
    const kinds = new Set(changeRecords().map((record) => record.changeKind));
    for (const kind of ["history_leave", "history_join", "joiner", "mover", "leaver_removed", "leaver_disabled", "acting_role_start",
      "acting_role_end", "scope_removal", "clearance_gain", "clearance_loss", "joiner_reenabled"]) expect(kinds.has(kind), kind).toBe(true);
    const elevationKinds = Object.keys(ELEVATION_FILES).map((name) => answerKeyEntry(parsed(name).trace.find((id) => id.startsWith("ELV-SIM-"))!).change);
    expect(elevationKinds.sort()).toEqual(Object.values(ELEVATION_FILES).sort());
  });
});

describe("TS-F009-SIM/02 the same files for a sandbox profile (dry-run parse)", () => {
  it("each file parses unchanged and names nothing of this landscape (no address, run id or environment mode)", () => {
    for (const name of ["every-change-kind", ...Object.keys(ELEVATION_FILES)]) {
      const text = readFileSync(`${FOLDER}/${name}.yaml`, "utf8");
      expect(() => parsed(name), name).not.toThrow();
      expect(text, name).not.toMatch(/127\.0\.0\.1|localhost|https?:\/\/|run-[0-9a-f]{8}|environment:|simulated/i);
    }
  });

  it("asked to play in sandbox mode, the engine refuses before any step plays (only a person runs sandbox)", async () => {
    await expect(playScenarioById(landscape!.env, "f009/every-change-kind", { environmentMode: "sandbox", timingMode: "step", targetProfile: "local" }))
      .rejects.toBeInstanceOf(EnvironmentGuardError);
    expect(landscape!.identityRun()).toBeUndefined();
  });
});
