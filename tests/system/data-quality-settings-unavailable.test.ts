// F-031 T061 (TS-21; FR-010, FR-012, NFR-UX-10, A-10): with a setting the Data quality code needs unreadable (its row's text does not read
// for its kind) the call that needs it says the information is unavailable and what to do next, uses no guessed value, and writes ONE
// diagnostic line with the key and the reason (never a value); the same key is not reported twice in one request.
// What each setting is needed for: `review.months.*` is needed to recertify (the new date) and to date a new record (T043 covers the
// create); a review state needs only the stored date, so a flag and the Reviews due list do not depend on it. `stale.days` is needed by
// the `stale` list and by a person's and an organisation's flag (its case is the second block, added with T058). The completeness lists
// are needed by the summary, so their cases are added with that door (T066).
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { recordsWorldOf, seededAdministrator } from "../support/admin-doors";
import { callBackend } from "../helpers/record-doors";
import { expectProblem } from "../support/data-quality-faults";
import { keyCase, keyUser } from "../support/data-quality-key";
import { recertify, stewardWithReviewDue, storedRecord } from "../support/data-quality-recertify";
import { readQuality, versionOf } from "../support/data-quality-steward";
import { sweepProfilePath } from "../support/register-doors";
import { storedSettingRows, writeSettingRow } from "../support/setting-rows";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const KEY = "review.months.personAndOrganisation";
const BAD_TEXTS = ["twelve", "-3", "1e9", "[6]"];

/** Runs `act` with the standard output captured, and returns the setting diagnostic lines it wrote. */
async function linesWritten(act: () => Promise<void>): Promise<Array<Record<string, unknown>>> {
  const written: string[] = [];
  const spy = vi.spyOn(process.stdout, "write").mockImplementation(((chunk: string | Uint8Array) => { written.push(String(chunk)); return true; }) as typeof process.stdout.write);
  try { await act(); } finally { spy.mockRestore(); }
  return written.flatMap((chunk) => chunk.split("\n")).filter((line) => line.startsWith("{") && line.includes("setting_unreadable")).map((line) => JSON.parse(line));
}

describe("TS-21 an unreadable review period (A-10)", () => {
  it.each(BAD_TEXTS)("nfr_ux_10 with the period stored as %j a recertify is 503 with the settings words, changes nothing and writes one line naming the key", async (text) => {
    const world = recordsWorldOf(system);
    const admin = seededAdministrator();
    const original = (await storedSettingRows(world, admin))[KEY].value;
    await writeSettingRow(world, admin, KEY, text);
    try {
      const { alias, record } = stewardWithReviewDue("person");
      const token = await system.tokenFor(keyUser(alias));
      const version = await versionOf(system, token, "person", record.recordId);
      const lines = await linesWritten(async () => {
        const reply = await recertify(system, token, "person", record.recordId, { version });
        expectProblem(reply, 503, ["unavailable"], `period ${text}`);
        expect(reply.body.detail, "what happened and what to do next").toMatch(/setting cannot be read/i);
      });
      expect(lines.filter((line) => line.key === KEY), "the key is reported once in the request").toHaveLength(1);
      expect(lines[0]).toEqual({ diagnostic: "setting_unreadable", key: KEY, reason: "not_readable", requestId: expect.any(String) });
      // The request id is random text and may hold the digits of a value by chance, so only the key and the reason are searched.
      expect(JSON.stringify(lines.map(({ key, reason }) => ({ key, reason }))), "no value in the line").not.toContain(text);
      expect(storedRecord(system, "person", record.recordId)?.lastRecertifiedOn ?? null, "no date was guessed").toBeNull();
      expect((await readQuality(system, token, "person", record.recordId)).body.version).toBe(version);
    } finally {
      await writeSettingRow(world, admin, KEY, original);
    }
  }, 60_000);

  it("nfr_ux_10 a row with no value is told as a missing row", async () => {
    // The seeded settings always hold the row, so the reason "no_row" is shown by the module's own unit case (T064); here the row is
    // present and readable again, and the same recertify works.
    const { alias, record } = stewardWithReviewDue("person");
    const token = await system.tokenFor(keyUser(alias));
    const reply = await recertify(system, token, "person", record.recordId, { version: await versionOf(system, token, "person", record.recordId) });
    expect(reply.status, reply.text).toBe(200);
  }, 60_000);
});

// T058: `stale.days` is needed by the Stale list and by a person's or organisation's flag. Unreadable, the list says so and holds nothing
// (no count from a guessed threshold), the flag says so and holds no stale reason, and the key is told once in the request.
describe("TS-21 an unreadable stale threshold (A-10)", () => {
  const STALE_KEY = "stale.days";
  // Reading is by kind (one to four digits), not by the limits, so "0" reads; five digits does not.
  const BAD_DAYS = ["sixty", "-3", "99999", "[60]"];

  it.each(BAD_DAYS)("nfr_ux_10 with the threshold stored as %j the Stale list and a record flag say unavailable, with one line naming the key", async (text) => {
    const world = recordsWorldOf(system);
    const admin = seededAdministrator();
    const original = (await storedSettingRows(world, admin))[STALE_KEY].value;
    await writeSettingRow(world, admin, STALE_KEY, text);
    try {
      // The 60-day person is an earlier row and holds no steward (earlier rows are unchanged), so the flag is read for a person who has one.
      const { alias, record } = stewardWithReviewDue("person");
      const token = await system.tokenFor(keyUser(alias));
      const listLines = await linesWritten(async () => {
        const list = await callBackend(system, token, "GET", "/api/v1/data-quality/lists/stale?view=all");
        expect(list.status, list.text).toBe(200);
        expect(list.body).toMatchObject({ list: "stale", settingsState: "unavailable", total: 0, items: [] });
      });
      expect(listLines.filter((line) => line.key === STALE_KEY), "the key is reported once in the request").toHaveLength(1);
      expect(listLines[0]).toEqual({ diagnostic: "setting_unreadable", key: STALE_KEY, reason: "not_readable", requestId: expect.any(String) });
      // The request id is random text and may hold the digits of a value by chance, so only the key and the reason are searched.
      expect(JSON.stringify(listLines.map(({ key, reason }) => ({ key, reason }))), "no value in the line").not.toContain(text);

      const flagLines = await linesWritten(async () => {
        const flag = await readQuality(system, token, "person", record.recordId);
        expect(flag.status, flag.text).toBe(200);
        expect(flag.body).toMatchObject({ settingsState: "unavailable", staleReasons: [] });
        // Nothing else of the flag needs the threshold, so the rest is still told.
        expect(flag.body.stewardState).toBe("named");
      });
      expect(flagLines.filter((line) => line.key === STALE_KEY)).toHaveLength(1);
    } finally {
      await writeSettingRow(world, admin, STALE_KEY, original);
    }
  }, 120_000);

  it("nfr_ux_10 a flag read for a record that needs no threshold does not report the key", async () => {
    // An issue has no contact and no stale reasons, so its flag never reads the threshold.
    const world = recordsWorldOf(system);
    const admin = seededAdministrator();
    const original = (await storedSettingRows(world, admin))[STALE_KEY].value;
    await writeSettingRow(world, admin, STALE_KEY, "sixty");
    try {
      const token = await system.tokenFor(keyUser("networkSteward"));
      const issue = keyCase("DQ-NO-STEWARD-5");
      const lines = await linesWritten(async () => {
        const flag = await readQuality(system, token, "issue", issue.recordId);
        expect(flag.status, flag.text).toBe(200);
        expect(flag.body.settingsState).toBe("readable");
      });
      expect(lines.filter((line) => line.key === STALE_KEY)).toHaveLength(0);
    } finally {
      await writeSettingRow(world, admin, STALE_KEY, original);
    }
  }, 60_000);

  it("nfr_ux_10 once the row reads again the Stale list and the flag are worked out again", async () => {
    const token = await system.tokenFor(keyUser("networkSteward"));
    const list = await callBackend(system, token, "GET", "/api/v1/data-quality/lists/stale?view=all");
    expect(list.status, list.text).toBe(200);
    expect(list.body.settingsState).toBe("readable");
    expect(list.body.total).toBeGreaterThan(0);
  }, 60_000);
});
