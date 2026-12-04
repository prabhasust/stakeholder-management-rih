// T012 (TS-F009-MCK-04; FR-017, SIM-RT-01, SIM-RT-06, threat T-17): the identity mock's SYS-001 intake for the engine's
// `identity.change` steps. It applies a planned change record and nothing else: a step with no planned record, or a
// mover to another scope, is refused 422 with a reason the run report shows, and changes nothing. Uses the small test
// seed and a test change-records file outside the seeds folder, so it needs no reviewed pack file.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { ChangeRecordsFile } from "../../data/synthetic/directory/generate-directory-changes";
import { outcomeOfReply } from "../../mocks/scenario-engine/event-player";
import type { EngineEvent } from "../../mocks/shared/engine-event";
import { handleEngineEvent } from "../../mocks/shared/engine-intake-registry";
import { temporaryFolder } from "../helpers/directory-build";
import { startIdentityMockForTest, type IdentityMockHarness } from "../helpers/identity-mock-harness";
import { HUB_GROUP_ID, NON_HUB_GROUP_ID, OTHER_HUB_GROUP_ID, miniAccountObjectId } from "../helpers/mini-identity-seed";

const PERSONA = "MOCK-TEST-PERSONA";
const HUB_USER = miniAccountObjectId(1);
const NO_HUB_GROUP_USER = miniAccountObjectId(2);
const address = (number: number) => `test.user${String(number).padStart(2, "0")}@evo-sim.example`;

const state = (enabled: boolean, groupIds: string[]) => ({ accountEnabled: enabled, groupIds: [...groupIds].sort() });

/** Three planned changes on the test seed: a joiner, a mover to Network and a leaver. */
function testChangeRecords(): ChangeRecordsFile {
  return {
    packId: "test-pack", packVersion: "2.5.0", seedName: "sys-001-changes", simulated: true,
    generation: { generatorVersion: "1.0.0", configVersion: "1.0.0", fixedSeed: "2026-12-01", reviewRecordId: "GEN-009-R1" },
    changes: [
      {
        changeId: "CHG-SIM-901", directoryObjectId: NO_HUB_GROUP_USER, changeKind: "joiner", engineAction: "joiner", offsetDays: 0,
        playedAtRunTime: true, simulated: true,
        steps: [{ directoryObjectId: NO_HUB_GROUP_USER, change: "add_membership", groupId: HUB_GROUP_ID }],
        before: state(true, [NON_HUB_GROUP_ID]), after: state(true, [NON_HUB_GROUP_ID, HUB_GROUP_ID]),
      },
      {
        changeId: "CHG-SIM-902", directoryObjectId: HUB_USER, changeKind: "mover", engineAction: "mover", offsetDays: 0,
        playedAtRunTime: true, simulated: true, targetScope: "Network",
        steps: [
          { directoryObjectId: HUB_USER, change: "remove_membership", groupId: HUB_GROUP_ID },
          { directoryObjectId: HUB_USER, change: "add_membership", groupId: OTHER_HUB_GROUP_ID },
        ],
        before: state(true, [HUB_GROUP_ID]), after: state(true, [OTHER_HUB_GROUP_ID]),
      },
      {
        changeId: "CHG-SIM-903", directoryObjectId: HUB_USER, changeKind: "leaver_disabled", engineAction: "leaver", offsetDays: 0,
        playedAtRunTime: true, simulated: true,
        steps: [
          { directoryObjectId: HUB_USER, change: "disable_account" },
          { directoryObjectId: HUB_USER, change: "remove_membership", groupId: HUB_GROUP_ID },
        ],
        before: state(true, [HUB_GROUP_ID]), after: state(false, []),
      },
      {
        // History: already in the seed, never played at run time (FR-019 item 1).
        changeId: "CHG-SIM-904", directoryObjectId: NO_HUB_GROUP_USER, changeKind: "history_join", engineAction: "none", offsetDays: -30,
        playedAtRunTime: false, simulated: true,
        steps: [{ directoryObjectId: NO_HUB_GROUP_USER, change: "add_membership", groupId: HUB_GROUP_ID }],
        before: state(true, [NON_HUB_GROUP_ID]), after: state(true, [NON_HUB_GROUP_ID, HUB_GROUP_ID]),
      },
    ],
  };
}

function writeRecords(folder: string, file: ChangeRecordsFile): string {
  const path = join(folder, "sys-001-changes.json");
  writeFileSync(path, `${JSON.stringify(file)}\n`);
  return path;
}

let identity: IdentityMockHarness;
beforeAll(async () => {
  identity = await startIdentityMockForTest({ changeRecordsPath: writeRecords(temporaryFolder(), testChangeRecords()) });
});
afterAll(async () => { await identity.close(); });
beforeEach(() => { expect(identity.manager.reset("default", PERSONA)).toBe(true); });

let stepIndex = 0;
function identityChange(action: "joiner" | "mover" | "leaver", userNumber: number, scope?: string): EngineEvent {
  stepIndex += 1;
  return {
    requestIdentifier: `00000000-0000-4000-8000-${String(stepIndex).padStart(12, "0")}`,
    scenarioRunId: "SCN-RUN-TEST", stepIndex, eventType: "identity.change", action,
    simulatedTime: "2026-12-04T09:00:00.000Z",
    people: [{ role: "user", personId: `P-${userNumber}`, address: address(userNumber) }],
    items: [],
    ...(scope ? { details: { scope } } : {}),
  };
}

const play = (event: EngineEvent) =>
  handleEngineEvent(identity.manager.intakeRegistry, { runId: "default", systemId: "SYS-001", personaId: PERSONA, event });

const groupsOf = (userId: string) => identity.mock.stateFor("default").groupIdsOf(userId).sort();
const enabled = (userId: string) => identity.mock.stateFor("default").findUserById(userId)?.accountEnabled;

describe("TS-F009-MCK-04 the engine plays planned joiner, mover and leaver changes (FR-017, SIM-RT-01)", () => {
  it("TS-F009-MCK-04 FR-017 a joiner step applies its planned record and is reported played", async () => {
    const reply = await play(identityChange("joiner", 2));
    expect(reply.status).toBe(202);
    expect(outcomeOfReply({ status: reply.status, body: reply.body })).toEqual({ outcome: "played" });
    expect(groupsOf(NO_HUB_GROUP_USER)).toEqual([HUB_GROUP_ID, NON_HUB_GROUP_ID].sort());
  });

  it("TS-F009-MCK-04 FR-017 a mover step to the planned scope applies every step of the record", async () => {
    expect((await play(identityChange("mover", 1, "Network"))).status).toBe(202);
    expect(groupsOf(HUB_USER)).toEqual([OTHER_HUB_GROUP_ID]);
  });

  it("TS-F009-MCK-04 FR-017 a leaver step disables the account and removes the group", async () => {
    expect((await play(identityChange("leaver", 1))).status).toBe(202);
    expect(enabled(HUB_USER)).toBe(false);
    expect(groupsOf(HUB_USER)).toEqual([]);
  });

  it("TS-F009-MCK-04 FR-017 each played record is in the run's request log by change id, never by name", async () => {
    await play(identityChange("joiner", 2));
    const lines = identity.mock.stateFor("default").readRequestLog().filter((line) => line.operationId === "identity.change");
    expect(lines.map((line) => line.outcome)).toEqual(["played:CHG-SIM-901"]);
    expect(JSON.stringify(lines)).not.toContain(address(2));
  });
});

describe("TS-F009-MCK-04 a step with no planned change is refused and changes nothing (threat T-17, SIM-RT-06)", () => {
  it("TS-F009-MCK-04 FR-017 refuses 422 a step for a user with no planned record of that action", async () => {
    const reply = await play(identityChange("leaver", 2));
    expect(reply.status).toBe(422);
    expect(reply.body).toMatchObject({ category: "event_refused", reason: "no-planned-change" });
    expect(outcomeOfReply({ status: reply.status, body: reply.body })).toEqual({ outcome: "target-refused", reason: "no-planned-change" });
    expect(enabled(NO_HUB_GROUP_USER)).toBe(true);
    expect(groupsOf(NO_HUB_GROUP_USER)).toEqual([NON_HUB_GROUP_ID]);
  });

  it("TS-F009-MCK-04 FR-017 refuses a mover to a scope the record does not plan", async () => {
    const reply = await play(identityChange("mover", 1, "Retail-facing"));
    expect(reply.status).toBe(422);
    expect(reply.body.reason).toBe("no-planned-change");
    expect(groupsOf(HUB_USER)).toEqual([HUB_GROUP_ID]);
  });

  it("TS-F009-MCK-04 FR-017 refuses a step whose user is not in the directory", async () => {
    const reply = await play({ ...identityChange("joiner", 2), people: [{ role: "user", personId: "P-9", address: "nobody@evo-sim.example" }] });
    expect(reply.status).toBe(422);
    expect(reply.body.reason).toBe("no-planned-change");
  });
});

/** CR-F009-05: an `identity.change` step with action `planned` names the change record to play by its change id. */
function plannedChange(changeId: string, userNumber: number): EngineEvent {
  return { ...identityChange("joiner", userNumber), action: "planned", details: { change: changeId } };
}

describe("TS-F009-MCK-04 CR-F009-05 a planned step plays one change record by its change id (FR-017, FR-019)", () => {
  it("TS-F009-MCK-04 FR-019 plays the named record for its user and logs its change id", async () => {
    const reply = await play(plannedChange("CHG-SIM-902", 1));
    expect(reply.status).toBe(202);
    expect(groupsOf(HUB_USER)).toEqual([OTHER_HUB_GROUP_ID]);
    const lines = identity.mock.stateFor("default").readRequestLog().filter((line) => line.operationId === "identity.change");
    expect(lines.map((line) => line.outcome)).toEqual(["played:CHG-SIM-902"]);
  });

  it("TS-F009-MCK-04 T-17 refuses a change id planned for another user, and changes nothing", async () => {
    const reply = await play(plannedChange("CHG-SIM-902", 2));
    expect(reply.status).toBe(422);
    expect(reply.body.reason).toBe("no-planned-change");
    expect(groupsOf(HUB_USER)).toEqual([HUB_GROUP_ID]);
    expect(groupsOf(NO_HUB_GROUP_USER)).toEqual([NON_HUB_GROUP_ID]);
  });

  it("TS-F009-MCK-04 T-17 refuses a change id the pack does not hold", async () => {
    const reply = await play(plannedChange("CHG-SIM-999", 1));
    expect(reply.status).toBe(422);
    expect(reply.body.reason).toBe("no-planned-change");
  });

  it("TS-F009-MCK-04 FR-019 item 1 refuses to replay a history record: it is already in the seed", async () => {
    const reply = await play(plannedChange("CHG-SIM-904", 2));
    expect(reply.status).toBe(422);
    expect(reply.body.reason).toBe("history-not-replayed");
    expect(groupsOf(NO_HUB_GROUP_USER)).toEqual([NON_HUB_GROUP_ID]);
  });

  it("TS-F009-MCK-04 a planned step with no change id is refused", async () => {
    const reply = await play({ ...identityChange("joiner", 2), action: "planned" });
    expect(reply.status).toBe(422);
    expect(reply.body.reason).toBe("no-planned-change");
  });
});

describe("TS-F009-MCK-04 the pack's change records need a person's review first (F-004 FR-033)", () => {
  it("TS-F009-MCK-04 FR-023 refuses every step while the records in a seeds folder have no approved review", async () => {
    const seedsFolder = join(temporaryFolder(), "seeds");
    mkdirSync(seedsFolder);
    const unreviewed = await startIdentityMockForTest({
      changeRecordsPath: writeRecords(seedsFolder, testChangeRecords()),
      changeRecordsChecks: { seedsFolder, logPath: join(seedsFolder, "no-such-log.json") },
    });
    try {
      const reply = await handleEngineEvent(unreviewed.manager.intakeRegistry, {
        runId: "default", systemId: "SYS-001", personaId: PERSONA, event: identityChange("joiner", 2),
      });
      expect(reply.status).toBe(422);
      expect(reply.body.reason).toBe("change-records-refused");
      expect(unreviewed.mock.stateFor("default").groupIdsOf(NO_HUB_GROUP_USER)).toEqual([NON_HUB_GROUP_ID]);
    } finally {
      await unreviewed.close();
    }
  });
});
