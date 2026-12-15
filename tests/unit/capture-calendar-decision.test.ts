// Calendar matching's switch and its one decision function (TS-14 unit part; FR-006, FR-007, NFR-PRV-03;
// data-model §3, §3.1 and §4). The records mock and CON-08 are real; the access settings are the seeded ones.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { ChangeSetWrite } from "../../connectors/record-store/port";
import { seededUsers, type SeededUser } from "../../data/synthetic/seeded-users";
import type { TableName } from "../../packages/canonical-model/types";
import { createSimulatedAccessServices } from "../../scripts/simulated-access-services";
import { createAccessSettingsReader } from "../../services/bff/src/access/access-settings-reader";
import { currentDecision, decidedUnderAccessOf, setDecision } from "../../services/bff/src/capture/calendar-matching";
import { CALENDAR_MATCHING_SWITCHED_ON, isMatchingSwitchedOn } from "../../services/bff/src/capture/calendar-matching-switch";
import { createAccessDiagnostics } from "../../services/bff/src/logging/access-diagnostics";
import { createRegisterReader, type RegisterReader } from "../../services/bff/src/register/register-reads";
import { captureSample } from "../support/capture-samples";
import { ok } from "../support/records-model-fixtures";
import { seedRowsOf, startRegisterStoreHarness, type RegisterStoreHarness } from "../support/register-store-harness";

const NOW = new Date("2026-12-08T01:00:00.000Z");

/** Whether the pack seeds an opt-in decision for the user (F-018 T020); these tests start from none. */
const hasSeededDecision = (hubUserId: string) => seedRowsOf("srih_calendaroptins")
  .some((record) => record.mockSeedForm._srih_user_value === hubUserId);

/** A seeded engager of the network team only, at this clearance, with no seeded decision. */
function networkEngager(level: string): SeededUser {
  const found = seededUsers().find((user) => user.roles.includes("engager") && user.scopes.length === 1
    && user.scopes[0] === "network" && user.clearance.network === level && !hasSeededDecision(user.hubUserId));
  if (!found) throw new Error(`No seeded network engager is cleared to ${level}.`);
  return found;
}

const OWNER = networkEngager("sensitive");
/** The owner's token groups after a change of clearance: another seeded engager's groups. */
const RAISED_GROUPS = networkEngager("restricted").groupIds;
const ACCESS_NOW = "network:sensitive";

let harness: RegisterStoreHarness;
beforeAll(async () => { harness = await startRegisterStoreHarness(); });
afterAll(async () => { await harness.close(); });
beforeEach(() => { harness.running.mock.resetRun(harness.running.run.runId); });

/** One request's reader as the owner, with every change set it sends noted. */
function readerFor(user: SeededUser = OWNER, groupIds: string[] = user.groupIds): { reader: RegisterReader; changeSets: ChangeSetWrite[][] } {
  const access = createSimulatedAccessServices("simulated", harness.running)!;
  const services = { access, settingsReader: createAccessSettingsReader(), diagnostics: createAccessDiagnostics(() => undefined) };
  const reader = createRegisterReader(services, { oid: user.hubUserId, groups: groupIds } as never, "capture-decision-test", access.registerStore)!;
  const changeSets: ChangeSetWrite[][] = [];
  const send = reader.applyChangeSet.bind(reader);
  reader.applyChangeSet = (writes) => { changeSets.push(writes); return send(writes); };
  return { reader, changeSets };
}

const context = (reader: RegisterReader, switchedOn = true) => ({ reader, switchedOn, now: NOW });

const stored = (entitySet: string) => harness.running.mock.readRows(harness.running.run.runId, entitySet)
  .filter((row) => String(row.srih_user ?? row["_srih_user_value"]) === OWNER.hubUserId);
const optIns = () => stored("srih_calendaroptins");
const liveOptIns = () => optIns().filter((row) => row.statecode !== 1);
const readPoints = () => stored("srih_calendarreadpoints");
/** The owner's live rows in the hub's own words (the stored columns hold option codes). */
const ownerList = async (table: string, fields: string[]) =>
  ok(await harness.connector.listRecords(harness.as(OWNER.hubUserId), table as TableName, { fields })).records;

async function plant(table: TableName, fields: Record<string, unknown>): Promise<string> {
  return ok(await harness.connector.createRecord(harness.as(OWNER.hubUserId), table, fields)).id;
}
const plantOptIn = (decision: "on" | "off", decidedAt: string, decidedUnderAccess = ACCESS_NOW) =>
  plant("calendar-opt-in" as TableName, { ...captureSample["calendar-opt-in"](OWNER.hubUserId), decision, decidedAt, decidedUnderAccess });

describe("the calendar matching switch (data-model §3.1)", () => {
  it("fr_007 is off in this build, and only the test switch turns it on", () => {
    expect(CALENDAR_MATCHING_SWITCHED_ON).toBe(false);
    expect(isMatchingSwitchedOn(undefined)).toBe(false);
    expect(isMatchingSwitchedOn(false)).toBe(false);
    expect(isMatchingSwitchedOn(true)).toBe(true);
  });

  it("fr_007 while off, no decision is read or written, even beside an on row", async () => {
    await plantOptIn("on", "2026-12-01T00:00:00.000Z");
    const before = JSON.stringify(optIns());
    const { reader } = readerFor();
    expect(ok(await currentDecision(context(reader, false)))).toEqual({ state: "off" });
    expect(ok(await setDecision(context(reader, false), "on"))).toEqual({ state: "off" });
    expect(JSON.stringify(optIns())).toBe(before);
    expect(readPoints()).toEqual([]);
  });
});

describe("TS-14 the current decision (data-model §3)", () => {
  it("nfr_prv_03 with no row it is off, and the hub records that", async () => {
    const { reader } = readerFor();
    expect(ok(await currentDecision(context(reader)))).toEqual({ state: "off" });
    expect(liveOptIns()).toHaveLength(1);
    expect(liveOptIns()[0]).toMatchObject({
      srih_decision: "off", srih_recordedby: "no_readable_record", srih_decidedunderaccess: ACCESS_NOW,
    });
  });

  it("fr_006 the newest row wins: a newer on is on, since the time it was decided", async () => {
    await plantOptIn("off", "2026-11-01T00:00:00.000Z");
    const on = await plantOptIn("on", "2026-12-01T00:00:00.000Z");
    const { reader } = readerFor();
    const decision = ok(await currentDecision(context(reader)));
    expect(decision).toMatchObject({ state: "on", optInId: on });
    expect(new Date(decision.state === "on" ? decision.since : 0).toISOString()).toBe("2026-12-01T00:00:00.000Z");
  });

  it("fr_006 the newest row wins: a newer off is off", async () => {
    await plantOptIn("on", "2026-11-01T00:00:00.000Z");
    await plantOptIn("off", "2026-12-01T00:00:00.000Z");
    const { reader } = readerFor();
    expect(ok(await currentDecision(context(reader)))).toEqual({ state: "off" });
    expect(optIns()).toHaveLength(2);
  });

  it("fr_007 an on written under other access is off: the hub records why, archives the rest and drops the read point", async () => {
    const on = await plantOptIn("on", "2026-12-01T00:00:00.000Z");
    await plant("calendar-read-point" as TableName, {
      ...captureSample["calendar-read-point"](OWNER.hubUserId), optIn: on, readUpTo: "2026-12-02T00:00:00.000Z",
    });
    const { reader, changeSets } = readerFor(OWNER, RAISED_GROUPS);
    expect(ok(await currentDecision(context(reader)))).toEqual({ state: "off" });
    expect(liveOptIns()).toHaveLength(1);
    expect(liveOptIns()[0]).toMatchObject({
      srih_decision: "off", srih_recordedby: "access_changed", srih_decidedunderaccess: "network:restricted",
    });
    expect(readPoints()[0]).toMatchObject({ statecode: 1 });
    expect(readPoints()[0].srih_readupto ?? null).toBeNull();
    expect(changeSets).toHaveLength(1);
  });

  it("fr_006 the same access gives the same text, whatever order its scopes come in", () => {
    const both = { network: "restricted", "retail-facing": "sensitive" } as const;
    const first = decidedUnderAccessOf({ scopes: ["retail-facing", "network"], clearance: both } as never);
    const second = decidedUnderAccessOf({ scopes: ["network", "retail-facing"], clearance: both } as never);
    expect(first).toBe("network:restricted,retail-facing:sensitive");
    expect(second).toBe(first);
  });
});

describe("a new decision (data-model §3, §4)", () => {
  it("fr_006 on writes a new hub-wide row, archives the older ones and creates the read point in one change set", async () => {
    await plantOptIn("off", "2026-11-01T00:00:00.000Z");
    const { reader, changeSets } = readerFor();
    const decision = ok(await setDecision(context(reader), "on"));
    expect(decision).toMatchObject({ state: "on", since: NOW.toISOString() });
    expect(changeSets).toHaveLength(1);
    expect(changeSets[0].map((write) => `${write.action} ${"table" in write ? write.table : ""}`)).toEqual(
      ["create calendar-opt-in", "update calendar-opt-in", "create calendar-read-point"],
    );
    expect(liveOptIns()).toHaveLength(1);
    expect(liveOptIns()[0]).toMatchObject({ srih_decision: "on", srih_recordedby: "user" });
    expect(await ownerList("calendar-opt-in", ["scope", "sensitivity"])).toEqual(
      [expect.objectContaining({ scope: "hub-wide", sensitivity: "general" })],
    );
    expect(readPoints()).toHaveLength(1);
    expect(await ownerList("calendar-read-point", ["scope", "sensitivity", "failedRuns"])).toEqual(
      [expect.objectContaining({ failedRuns: 0, scope: "network", sensitivity: "sensitive" })],
    );
    expect(String(readPoints()[0].srih_optin)).toBe(decision.state === "on" ? decision.optInId : "");
  });

  it("fr_007 off discards the read point in the same change set", async () => {
    ok(await setDecision(context(readerFor().reader), "on"));
    const { reader, changeSets } = readerFor();
    expect(ok(await setDecision(context(reader), "off"))).toEqual({ state: "off" });
    expect(changeSets).toHaveLength(1);
    expect(liveOptIns()).toHaveLength(1);
    expect(liveOptIns()[0]).toMatchObject({ srih_decision: "off", srih_recordedby: "user" });
    expect(readPoints()[0]).toMatchObject({ statecode: 1 });
  });

  it("fr_040 a user who may not use capture is off, and nothing is written for them", async () => {
    const approver = seededUsers().find((user) => user.roles.length === 1 && user.roles[0] === "approver")!;
    const { reader } = readerFor(approver);
    expect(ok(await currentDecision(context(reader)))).toEqual({ state: "off" });
    expect(ok(await setDecision(context(reader), "on"))).toEqual({ state: "off" });
    const theirs = harness.running.mock.readRows(harness.running.run.runId, "srih_calendaroptins")
      .filter((row) => JSON.stringify(row).includes(approver.hubUserId));
    expect(theirs).toEqual([]);
  });
});
