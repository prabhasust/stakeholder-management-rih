// F-031 T054 (TS-12; FR-009, FR-029): the directory tells the hub who has left and who has come back, with no person acting. The pack's
// leaver (CHG-SIM-015) is played into the identity mock: after the next pick-up the internal person shows Left, the "Stale" list and the
// record flag say "left", and the person's links, history and records are unchanged. The pack's rejoin (CHG-SIM-017) makes the person
// Active again. The pick-up's listener is given the run `{ previous, next, changes }` and the listeners that were there still run.
// (Part of FR-009, the mover rule, is not built: see data-quality-directory-status-no-mover.test.ts.)
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { contractErrorsOf } from "../support/data-quality-contract";
import { eventually, internalPersonRowOf, plannedChange, playChange, withoutVersion } from "../support/data-quality-directory";
import { DATA_QUALITY_CONTRACT } from "../support/data-quality-doors";
import { keyCase, keyDirectoryChange, keyUser } from "../support/data-quality-key";
import { readQuality } from "../support/data-quality-steward";
import { changeRecord, startChangeWorld } from "../support/f009-change-world";
import { sweepProfilePath } from "../support/register-doors";
import { auditedHistoryOf } from "../support/register-owners";

// The pack's leaver and rejoiner: the key names them (DQ-DIR-LEAVER, DQ-DIR-REJOINER) and the last test of the first block checks it.
const LEAVER = plannedChange("CHG-SIM-015");
const REJOINER = plannedChange("CHG-SIM-017");
/** The id the history names as the writer of a directory sync change (mocks/record-store/directory-sync.ts). */
const DIRECTORY_SYNC_WRITER_ID = "00000000-0000-4000-8000-00000000f014";

let system: StartedSystem;
beforeAll(async () => {
  system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined });
  // Every read of the directory in this file is a pick-up this test starts.
  system.stopScheduledPickup();
  expect((await system.runInternalPeopleSync()).kind, "the sync made the internal people").toBe("succeeded");
}, 180_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const statusOf = (): unknown => internalPersonRowOf(system, LEAVER.directoryObjectId)?.columns.srih_personstatus;
const leaderToken = () => system.tokenFor(keyUser("leadA"));

/** What the leaver's rows hold that the status change must not touch: links to them, records they steward, their own row. */
function whatMustStay() {
  const person = internalPersonRowOf(system, LEAVER.directoryObjectId)!;
  const stewarded = ["contacts", "accounts", "srih_issues", "srih_positions"].flatMap((entitySet) =>
    system.records.readRows(entitySet).filter((row) => row._srih_steward_value === LEAVER.directoryObjectId).map((row) => `${entitySet}:${String(row.contactid ?? row.accountid ?? row.srih_issueid ?? row.srih_positionid)}`));
  const links = system.records.readRows("srih_links").filter((row) => row._srih_person_value === person.id).map((row) => String(row.srih_linkid));
  return { person: withoutVersion(person.columns), stewarded: stewarded.sort(), links: links.sort() };
}

describe("TS-12 the leaver shows Left after the next pick-up (FR-009)", () => {
  let before: ReturnType<typeof whatMustStay>;
  let historyBefore: Awaited<ReturnType<typeof auditedHistoryOf>>;

  it("fr_009 before the leaver goes, the person has an internal person that is not Left, and no hub user has acted", async () => {
    const person = internalPersonRowOf(system, LEAVER.directoryObjectId);
    expect(person, "the leaver has an internal person").toBeDefined();
    expect(statusOf()).not.toBe("left");
    before = whatMustStay();
    historyBefore = await auditedHistoryOf(system, "person", person!.id);
    expect(before.stewarded.length + before.links.length, "the leaver holds something to keep").toBeGreaterThan(0);
  });

  it("fr_009 the leaver played and the pick-up run: the internal person shows Left", async () => {
    await playChange(system, LEAVER);
    await system.runDirectoryPickup();
    await eventually(() => (statusOf() === "left" ? true : undefined), "the leaver's internal person shows Left");
    expect(statusOf()).toBe("left");
  }, 60_000);

  it("fr_009 the stale flag says left, and the Stale list shows the person with that one reason", async () => {
    const person = internalPersonRowOf(system, LEAVER.directoryObjectId)!;
    const flag = await readQuality(system, await leaderToken(), "person", person.id);
    expect(flag.status, flag.text).toBe(200);
    expect(contractErrorsOf(DATA_QUALITY_CONTRACT, "RecordDataQuality", flag.body)).toEqual([]);
    expect(flag.body.staleReasons).toEqual(["left"]);
    const list = await callBackend(system, await leaderToken(), "GET", "/api/v1/data-quality/lists/stale?view=all&pageSize=100");
    expect(list.status, list.text).toBe(200);
    const shown = (list.body.items as Array<Record<string, unknown>>).find((item) => item.id === person.id);
    expect(shown, "the leaver is on the Stale list").toMatchObject({ personType: "internal", reasons: ["left"], steward: null });
  }, 120_000);

  it("fr_009 the person's links, the records they steward and their own row are unchanged apart from the status", async () => {
    const after = whatMustStay();
    expect(after.links).toEqual(before.links);
    expect(after.stewarded).toEqual(before.stewarded);
    const { srih_personstatus: statusAfter, ...rowAfter } = after.person;
    const { srih_personstatus: statusBefore, ...rowBefore } = before.person;
    expect(rowAfter, "every other column is as it was").toEqual(rowBefore);
    expect(statusAfter).toBe("left");
    expect(statusBefore).not.toBe("left");
  });

  it("fr_009 the history keeps what it held and adds one entry that changes the status only, written by the directory sync", async () => {
    const person = internalPersonRowOf(system, LEAVER.directoryObjectId)!;
    const after = await auditedHistoryOf(system, "person", person.id);
    expect(after.length, "one entry was added").toBe(historyBefore.length + 1);
    const added = after.filter((entry) => !historyBefore.some((old) => JSON.stringify(old) === JSON.stringify(entry)));
    expect(added).toHaveLength(1);
    expect((added[0].changes ?? []).map((change) => change.field)).toEqual(["personStatus"]);
    expect(JSON.stringify(added[0]), "written by the directory sync, not by a person").toContain(DIRECTORY_SYNC_WRITER_ID);
  });

  it("fr_009 the key expects the leaver to show Left and the rejoiner Active, and names the changes this file plays", () => {
    expect(keyDirectoryChange("DQ-DIR-LEAVER").expectedStatus).toBe("left");
    expect(keyDirectoryChange("DQ-DIR-REJOINER").expectedStatus).toBe("active");
    expect([keyCase("DQ-DIR-LEAVER").recordId, keyCase("DQ-DIR-REJOINER").recordId]).toEqual([LEAVER.changeId, REJOINER.changeId]);
  });
});

describe("TS-12 the rejoin makes the person Active again with no person acting (FR-009)", () => {
  it("fr_009 the rejoin played and the pick-up run: the internal person is Active, and the flag no longer says left", async () => {
    await playChange(system, REJOINER);
    await system.runDirectoryPickup();
    await eventually(() => (statusOf() === "active" ? true : undefined), "the rejoiner's internal person is Active again");
    const person = internalPersonRowOf(system, LEAVER.directoryObjectId)!;
    const flag = await readQuality(system, await leaderToken(), "person", person.id);
    expect(flag.body.staleReasons).toEqual([]);
    const history = await auditedHistoryOf(system, "person", person.id);
    const statusChanges = history.flatMap((entry) => entry.changes ?? []).filter((change) => change.field === "personStatus");
    expect(statusChanges.map((change) => change.new)).toEqual(expect.arrayContaining(["left", "active"]));
  }, 60_000);
});

describe("TS-12 the pick-up's listener is given the run (CR-F031-05)", () => {
  it("fr_009 a listener receives { previous, next, changes } of the run that just succeeded, and a listener made without the argument still runs", async () => {
    const leaver = changeRecord(LEAVER.changeId);
    const world = await startChangeWorld({ changes: [leaver] });
    try {
      world.at(0);
      expect((await world.pickup.runNow()).kind).toBe("succeeded");
      const given: unknown[] = [];
      let oldListenerRuns = 0;
      world.pickup.afterSuccessfulPickup(() => { oldListenerRuns += 1; });
      world.pickup.afterSuccessfulPickup((run) => { given.push(run); });
      world.at(5);
      await world.playThenRead(leaver);
      await eventually(() => (given.length > 0 && oldListenerRuns > 0 ? true : undefined), "both listeners ran", 5_000);
      expect(oldListenerRuns).toBe(1);
      expect(given).toHaveLength(1);
      const run = given[0] as { previous: { entries: Map<string, { accountEnabled: boolean; groupIds: Set<string> }> }; next: { entries: Map<string, { accountEnabled: boolean; groupIds: Set<string> }> }; changes: unknown[] };
      expect(Object.keys(run).sort()).toEqual(["changes", "next", "previous"]);
      expect(run.previous.entries.get(LEAVER.directoryObjectId)).toMatchObject({ accountEnabled: true });
      expect(run.previous.entries.get(LEAVER.directoryObjectId)!.groupIds.size).toBeGreaterThan(0);
      const after = run.next.entries.get(LEAVER.directoryObjectId);
      expect(after === undefined || !after.accountEnabled || after.groupIds.size === 0, "next shows the account gone, disabled or in no hub group").toBe(true);
      expect(run.changes.length, "the pick-up saw changes").toBeGreaterThan(0);
    } finally {
      await world.close();
    }
  }, 120_000);
});
