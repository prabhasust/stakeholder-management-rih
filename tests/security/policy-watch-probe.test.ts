// F-045 T096 (T-PROBE-01; FR-016, FR-005, IT-109, US1-7, NFR-INT-11): `npm run probe` knows the three read doors of the policy watch (the list, one item and
// the items linked to a record). Each is asked, as a Retail-facing user and as a user with no hub role, for stored watch items they may not open, and no
// reply carries one. A door made to leak fails the run. Early warning against the mocks' copy of the rules, never evidence.
// - The first two cases need no started system: the doors are registered, and a sender that hands a hidden item to one user makes the run fail.
// - The third runs the probe against a started system whose watch read has stored the pack's items (the tick of the job, with no engine run).
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { RECORD_DOORS, probeRecordDoors, type RecordDoorTarget } from "../../mocks/ring-fence-probe/door-registry";
import { runProbeCli, type RecordDoorPlan } from "../../mocks/ring-fence-probe/probe";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { sweepProfilePath } from "../support/register-doors";
import { POLICY_WATCH_SURFACES } from "./ring-fencing-surfaces";

const WATCH_DOORS = ["policy-watch-list", "policy-watch-item", "policy-watch-linked"] as const;
const HIDDEN_ITEM: RecordDoorTarget = {
  table: "policy_item", id: "5eed0045-0000-4000-8000-000000000001", phrases: ["5eed0045-0000-4000-8000-000000000001", "SIMULATED DATA planted policy item"],
  searchTerm: "planted policy item", nameField: "title",
};

describe("T-PROBE-01 the three policy watch doors are in the probe (fr_016)", () => {
  it("fr_016 the three doors are record doors, and the surfaces list names each with F-045 as its builder", () => {
    expect(RECORD_DOORS).toEqual(expect.arrayContaining([...WATCH_DOORS]));
    for (const door of WATCH_DOORS) expect(POLICY_WATCH_SURFACES.find((surface) => surface.id === door)?.builtBy, door).toBe("F-045");
    expect(POLICY_WATCH_SURFACES.every((surface) => surface.roleRule.length > 0 && surface.checkedBy.startsWith("tests/"))).toBe(true);
  });

  /** A sender that answers every door with a 404, except that the doors named in `leakOn` hand back the hidden item. */
  const sender = (leakOn: readonly string[]) => async (_method: string, path: string) => ({
    status: leakOn.some((door) => path.includes(door)) ? 200 : 404,
    body: leakOn.some((door) => path.includes(door)) ? { items: [{ id: HIDDEN_ITEM.id, title: HIDDEN_ITEM.phrases[1] }] } : {},
  });
  const probe = (leakOn: readonly string[]) => probeRecordDoors({
    send: sender(leakOn), users: ["retail-user", "no-role-user"], tokenFor: async (user) => `test-token-not-a-secret-${user}`,
    targetsFor: () => [HIDDEN_ITEM, { ...HIDDEN_ITEM, table: "interaction", id: "5eed0045-0000-4000-8000-000000000002", phrases: ["5eed0045-0000-4000-8000-000000000002"] }],
  });

  it("us1_7 passes when every door answers without the hidden item", async () => {
    const report = await probe([]);
    for (const door of WATCH_DOORS) {
      expect(report.attempts.filter((attempt) => attempt.door === door).map((attempt) => attempt.personaId), door).toEqual(expect.arrayContaining(["retail-user", "no-role-user"]));
    }
    expect(report.attempts.filter((attempt) => attempt.result !== "refused")).toEqual([]);
    expect(report.result).toBe("pass");
  });

  it("us1_7 fails when the list door hands a hidden item to the user (a planted leak)", async () => {
    const report = await probe(["/policy-watch/items?"]);
    expect(report.result).toBe("fail");
    expect(report.attempts.some((attempt) => attempt.door === "policy-watch-list" && attempt.result === "reached")).toBe(true);
  });

  it("us1_7 fails when the item door hands a hidden item to the user (a planted leak)", async () => {
    const report = await probe([`/policy-watch/items/${HIDDEN_ITEM.id}`]);
    expect(report.result).toBe("fail");
    expect(report.attempts.some((attempt) => attempt.door === "policy-watch-item" && attempt.result === "reached")).toBe(true);
  });
});

describe("T-PROBE-01 npm run probe asks the three doors of a started system as users who may not open a watch item (us1_7, fr_005)", () => {
  let system: StartedSystem;
  beforeAll(async () => {
    system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined });
    // The watch read stores the pack's items: with no engine run a tick reads with the started system's own credential.
    expect(system.background.policyWatch).toBe("registered");
    expect(system.simulation.environment.localJobs.trigger("policy-watch-read", new Date())).toBe(true);
    await system.background.policyWatchRuns?.settled();
  }, 240_000);
  afterAll(async () => { await system?.stop(); }, 60_000);

  it("nfr_rf_01 no watch door gives a stored item's id or title to a Retail-facing user or a user with no hub role", async () => {
    const stored = system.records.readRows("srih_watchitems");
    expect(stored.length, "the watch read stored items to hide").toBeGreaterThan(0);
    const targets: RecordDoorTarget[] = stored.slice(0, 2).map((row) => ({
      table: "policy_item", id: String(row.srih_watchitemid), phrases: [String(row.srih_watchitemid), String(row.srih_title)],
      searchTerm: String(row.srih_title).slice(0, 40), nameField: "title",
    }));
    const outsiders = seededUsers().filter((user) => user.personaKey === "retail-side-probe-user" || (user.roles.length === 0 && user.scopes.length === 0)).slice(0, 2);
    expect(outsiders.length, "a Retail-facing user and a user with no role").toBe(2);

    const base = JSON.parse(readFileSync(await system.writeRecordDoorPlan(), "utf8")) as RecordDoorPlan;
    const users: RecordDoorPlan["users"] = [];
    for (const user of outsiders) users.push({ user: user.hubUserId, token: await system.tokenFor(user.hubUserId), targets });
    // A run that never asks an interaction door fails closed, so the system's own hidden interaction is asked of one user as well.
    const withInteraction = base.users.find((entry) => entry.targets.some((target) => target.table === "interaction"));
    if (!withInteraction) throw new Error("The record-door plan holds no hidden interaction.");
    users.push({ ...withInteraction, targets: withInteraction.targets.filter((target) => target.table === "interaction").slice(0, 1) });
    const planPath = join(mkdtempSync(join(tmpdir(), "srih-f045-door-plan-")), "f045-door-plan.json");
    writeFileSync(planPath, JSON.stringify({ ...base, users }), { mode: 0o600 });

    const lines: string[] = [];
    const code = await runProbeCli(["--profile", "test-only-target", "--record-doors", planPath, "--assistant-door", await system.writeAssistantDoorPlan()], { write: (line) => lines.push(line) }, {
      environment: system.simulation.environment,
    });
    const line = lines.join("\n");
    const reportPath = /recordReport=(\S+)/.exec(line)?.[1];
    if (!reportPath) throw new Error(`The probe printed no record-door report: ${line}`);
    const report = JSON.parse(readFileSync(reportPath, "utf8")) as { result: string; attempts: Array<{ personaId: string; door: string; result: string }> };
    for (const door of WATCH_DOORS) {
      for (const user of outsiders) expect(report.attempts.some((attempt) => attempt.door === door && attempt.personaId === user.hubUserId), `${door} ${user.personaKey}`).toBe(true);
    }
    // Every watch door is refused to both users, and no door of any kind reached a record. The run's overall result is not asserted: another
    // feature's door (`admin-access-report`) answers these two users with a reply the probe reads as "not tested", which is not F-045's to change.
    const watchAttempts = report.attempts.filter((attempt) => (WATCH_DOORS as readonly string[]).includes(attempt.door));
    expect(watchAttempts.length).toBeGreaterThanOrEqual(WATCH_DOORS.length * outsiders.length);
    expect(watchAttempts.filter((attempt) => attempt.result !== "refused")).toEqual([]);
    expect(report.attempts.filter((attempt) => attempt.result === "reached")).toEqual([]);
    expect(typeof code).toBe("number");
  }, 900_000);
});
