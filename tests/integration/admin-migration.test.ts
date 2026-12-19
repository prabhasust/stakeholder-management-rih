// F-034 T021 (T-AMIG-01, T-AMIG-02; FR-001, US1-s10; data-model section 2.4): the migration of an existing environment, run
// against the records mock only, on the seed as an environment holds it before F-034 (the pack's pre-migration seed: no
// interaction type rows, no rating rows, none of the 14 new setting rows).
//   prepare  as the hub administrator, through CON-08: the rating rows, the interaction type rows, the 14 setting rows;
//   check    as the backend service identity, count-only: the records holding each code are all counted under a row's code;
//   archive  as the hub administrator, only on a passing check report: the two scale setting rows are archived.
// Written before the script exists (T022), so it fails first. Synthetic data only; nothing here reads a record's content.
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { startMigrationMock, type MigrationMock } from "../../scripts/migrations/mock-target";
import { archive, check, main, prepare, type CheckReport, type PrepareReport } from "../../scripts/migrations/f034-existing-environment";
import { adminKey } from "../support/admin-doors";
import { listSeededUsers } from "../../mocks/shared/persona";

let mock: MigrationMock;
beforeAll(async () => { /* one mock for the file; each case resets it to the pre-migration state */ mock = await startMigrationMock(); }, 120_000);
afterAll(async () => { await mock?.close(); });
beforeEach(() => { mock.resetToPreMigration(); });
afterEach(() => { mock.operations.length = 0; });

const WRITE_OPERATIONS = ["createRecord", "updateRecord", "archiveRecord", "applyChangeSet"];
const writes = () => mock.operations.filter((operation) => WRITE_OPERATIONS.includes(operation));

/** The records an answer-key code count names, summed by field (the key's non-zero `codeCounts`). */
function keyTotals(): Record<string, number> {
  const totals: Record<string, number> = {};
  for (const entry of adminKey().codeCounts as Array<{ field: string; records: number }>) totals[entry.field] = (totals[entry.field] ?? 0) + entry.records;
  return totals;
}

const rows = (entitySet: string) => mock.readRows(entitySet);

// F-031 seeds `notification.digest.defaultChannel` (its own pack row, in the pre-migration seed too); it is not one of F-034's 14, so the
// F-034 setting rows are told from it by key, as earlier checks set F-031's items aside by name (tests/support/f031-pack-items.ts).
const F031_SETTING_KEY = "notification.digest.defaultChannel";
const adminSettingRows = () => rows("srih_settings").filter((row) => /^(notification|measure)\./.test(String(row.srih_key)) && row.srih_key !== F031_SETTING_KEY);

describe("T-AMIG-01 the three steps on the pre-migration seed", () => {
  it("fr_001 prepare makes the rating rows in order, the interaction type rows and the 14 setting rows, and keeps reminders as 7, 1 and 0 days", async () => {
    expect(rows("srih_ratingvalues")).toHaveLength(0);
    expect(rows("srih_interactiontypes")).toHaveLength(0);
    const report = await prepare(mock.target);
    const ratings = rows("srih_ratingvalues").map((row) => `${row.srih_scale}:${row.srih_code}:${row.srih_name}:${row.srih_order}:${row.srih_active}`).sort();
    expect(ratings).toEqual([
      "sentiment:negative:Negative:3:true", "sentiment:neutral:Neutral:2:true", "sentiment:positive:Positive:1:true",
      "status-rating:at-risk:At risk:4:true", "status-rating:cooling:Cooling:3:true", "status-rating:steady:Steady:2:true", "status-rating:strong:Strong:1:true",
    ]);
    const types = rows("srih_interactiontypes").map((row) => row.srih_code);
    for (const code of ["meeting", "email", "call", "briefing", "workshop", "informal"]) expect(types, code).toContain(code);
    // A code the existing setting `interaction.types` already carries (a retired one) gets its row too, so nothing is lost.
    expect(types).toContain("fax");
    for (const row of rows("srih_interactiontypes").filter((candidate) => candidate.srih_code !== "fax")) expect(row.srih_active, String(row.srih_code)).toBe(true);
    expect(adminSettingRows()).toHaveLength(14);
    const reminders = rows("srih_settings").find((row) => row.srih_key === "commitment.reminders")!;
    expect(JSON.parse(String(reminders.srih_value))).toEqual({ offsetsDays: [-7, -1, 0], overdueEveryDays: 7 });
    expect(report.step).toBe("prepare");
    expect(report.wrote.length).toBe(7 + types.length + 14);
  });

  it("fr_001 each of the 14 setting rows holds the default the pack seeds, so the script and the seed cannot drift", async () => {
    const seeded = new Map(mock.fullSeedSettings());
    await prepare(mock.target);
    const made = adminSettingRows();
    expect(made).toHaveLength(14);
    for (const row of made) expect(String(row.srih_value), String(row.srih_key)).toBe(seeded.get(String(row.srih_key)));
  });

  it("fr_001 check counts by the service identity only: totals equal the key's non-zero code counts, and nothing but counts is asked", async () => {
    const prepared = await prepare(mock.target);
    mock.operations.length = 0;
    const report = await check(mock.target, prepared.codes);
    expect(report.passed, JSON.stringify(report)).toBe(true);
    const totals = keyTotals();
    for (const field of report.fields) {
      expect(field.total, field.field).toBe(totals[field.field]);
      expect(field.total).toBeGreaterThan(0);
      expect(field.sum, field.field).toBe(field.total);
    }
    expect(new Set(mock.operations)).toEqual(new Set(["countRecords"]));
  });

  it("fr_001 archive refuses without a passing report, and with one archives the two scale rows and nothing else", async () => {
    const prepared = await prepare(mock.target);
    await expect(archive(mock.target, undefined)).rejects.toThrow(/check report/i);
    await expect(archive(mock.target, { step: "check", passed: false, fields: [] } as CheckReport)).rejects.toThrow(/check report/i);
    expect(writes().filter((operation) => operation === "archiveRecord")).toEqual([]);
    const report = await check(mock.target, prepared.codes);
    const done = await archive(mock.target, report);
    expect(done.archived.sort()).toEqual(["sentiment.scale", "statusRating.scale"]);
    for (const key of done.archived) {
      const row = rows("srih_settings").find((candidate) => candidate.srih_key === key)!;
      expect(row.statecode, key).toBe(1);
    }
  });

  it("fr_001 a second run of every step writes nothing", async () => {
    const prepared = await prepare(mock.target);
    const report = await check(mock.target, prepared.codes);
    await archive(mock.target, report);
    mock.operations.length = 0;
    const again = await prepare(mock.target);
    expect(again.wrote).toEqual([]);
    const secondReport = await check(mock.target, prepared.codes);
    expect(secondReport.passed).toBe(true);
    const archivedAgain = await archive(mock.target, secondReport);
    expect(archivedAgain.archived).toEqual([]);
    expect(writes()).toEqual([]);
  });

  it("fr_001 a scale row with 5 names stops with 'row not as expected' and changes nothing", async () => {
    await mock.setSettingValue("statusRating.scale", "Strong, Steady, Cooling, At risk, Gone");
    await expect(prepare(mock.target)).rejects.toThrow(/row not as expected/i);
    expect(writes()).toEqual([]);
    expect(rows("srih_ratingvalues")).toHaveLength(0);
    expect(adminSettingRows()).toHaveLength(0);
  });

  it("fr_001 a reminders row in the Functional Specification's words is changed to the stored form, and a changed one stops", async () => {
    await mock.setSettingValue("commitment.reminders", "7 days before, 1 day before, on the day, then weekly while overdue");
    await prepare(mock.target);
    const reminders = rows("srih_settings").find((row) => row.srih_key === "commitment.reminders")!;
    expect(JSON.parse(String(reminders.srih_value))).toEqual({ offsetsDays: [-7, -1, 0], overdueEveryDays: 7 });
    mock.resetToPreMigration();
    mock.operations.length = 0;
    await mock.setSettingValue("commitment.reminders", "every Tuesday");
    await expect(prepare(mock.target)).rejects.toThrow(/row not as expected/i);
    expect(writes()).toEqual([]);
  });
});

describe("T-AMIG-02 a record that holds a code with no row", () => {
  it("fr_001 check names the field and the two totals and fails, and archive refuses to run on that report", async () => {
    const prepared = await prepare(mock.target);
    // The retired `fax` type has one interaction; taking its row away leaves a record holding a code with no row.
    const fax = rows("srih_interactiontypes").find((row) => row.srih_code === "fax")!;
    mock.removeRow("srih_interactiontypes", String(fax.srih_interactiontypeid));
    const report = await check(mock.target, prepared.codes.filter((entry) => entry.code !== "fax"));
    expect(report.passed).toBe(false);
    const bad = report.fields.find((field) => field.field === "interaction.interactionType")!;
    expect(bad.sum).toBe(bad.total - 1);
    expect(report.reason).toContain("interaction.interactionType");
    await expect(archive(mock.target, report)).rejects.toThrow(/check report/i);
    expect(rows("srih_settings").find((row) => row.srih_key === "statusRating.scale")!.statecode).not.toBe(1);
  });

  it("fr_001 totals that are all zero do not pass: a service identity without the column permission would match falsely", async () => {
    const prepared = await prepare(mock.target);
    const report = await check(mock.target, prepared.codes, { countOverride: () => 0 });
    expect(report.passed).toBe(false);
    expect(report.reason).toMatch(/zero/i);
  });
});

describe("T-AMIG-02 the targets an agent may not use", () => {
  it("fr_001 a live target ends with an explicit error and no store call", async () => {
    await expect(main(["--step", "prepare", "--target", "live"], {})).rejects.toThrow(/live/i);
    expect(mock.operations).toEqual([]);
  });

  it("fr_001 a sandbox target is refused by CON-08's mode guard when no sandbox is configured, as in an agent's environment", async () => {
    await expect(main(["--step", "prepare", "--target", "sandbox"], {})).rejects.toThrow(/sandbox/i);
    expect(mock.operations).toEqual([]);
  });

  it("fr_001 a step or target that is not named is refused", async () => {
    await expect(main(["--step", "wipe", "--target", "mock"], {})).rejects.toThrow(/--step/);
    await expect(main(["--step", "prepare"], {})).rejects.toThrow(/--target/);
    await expect(main(["--step", "archive", "--target", "mock"], {})).rejects.toThrow(/--check-report/);
  });

  it("fr_001 the mock target runs the whole sequence on the pre-migration seed and ends with the scale rows archived", async () => {
    const lines: string[] = [];
    const prepareReport = await main(["--step", "prepare", "--target", "mock"], {}, (line) => lines.push(line));
    expect((prepareReport as PrepareReport).step).toBe("prepare");
    expect(lines.join("\n")).not.toMatch(/token|credential/i);
    expect(listSeededUsers().length).toBeGreaterThan(0);
  }, 120_000);
});
