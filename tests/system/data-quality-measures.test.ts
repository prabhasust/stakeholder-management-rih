// F-031 T060 (TS-18; FR-012, FR-014, NFR-DAT-07, FS-ADM-01, BI-001, BI-002): the four measures on the summary equal the answer key for each
// user and view: count, total and percent (a whole number, half up, none when the total is 0). Archived records and internal people are not
// counted. When the administrator changes a completeness list through F-034's doors the measure follows at the next view, with no release.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { recordsWorldOf, seededAdministrator } from "../support/admin-doors";
import { contractErrorsOf } from "../support/data-quality-contract";
import { DATA_QUALITY_CONTRACT } from "../support/data-quality-doors";
import { dataQualityKey, keyUser, type KeyPage } from "../support/data-quality-key";
import { sweepProfilePath } from "../support/register-doors";
import { storedSettingRows, writeSettingRow } from "../support/setting-rows";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const summaryOf = (token: string, view: "mine" | "all") => callBackend(system, token, "GET", `/api/v1/data-quality?view=${view}`);
const pages = (): KeyPage[] => dataQualityKey().dataQualityPage.filter((page) => !page.refused);

describe("TS-18 the four measures equal the key (FR-012, FR-014)", () => {
  it.each(["mine", "all"] as const)("bi_001 every user's measures on %s equal the key, in count, total and percent", async (view) => {
    const shown = pages().filter((page) => page.view === view);
    expect(shown.length, "the key holds pages to compare").toBeGreaterThan(0);
    for (const page of shown) {
      const reply = await summaryOf(await system.tokenFor(keyUser(page.user)), view);
      expect(reply.status, `${page.user} ${view}: ${reply.text}`).toBe(200);
      expect(contractErrorsOf(DATA_QUALITY_CONTRACT, "DataQualitySummary", reply.body), page.user).toEqual([]);
      expect(reply.body.measures, `${page.user} ${view}`).toEqual(page.measures);
      expect(reply.body.settingsState).toBe("readable");
    }
  }, 300_000);

  it("dat_07 percent is a whole number, half up, and none when the total is 0", () => {
    for (const page of pages()) {
      for (const [name, one] of Object.entries(page.measures)) {
        expect(one.percent, `${page.user} ${name}`).toBe(one.total === 0 ? null : Math.round((one.count * 100) / one.total));
      }
    }
  });
});

describe("TS-18 a completeness list changed by the administrator is used at the next view (FS-ADM-01)", () => {
  it("fs_adm_01 shortening the organisation list changes completeness, and restoring it restores the key", async () => {
    const world = recordsWorldOf(system);
    const admin = seededAdministrator();
    const key = "dataQuality.completeness.organisation";
    const original = (await storedSettingRows(world, admin))[key].value;
    const page = pages().find((one) => one.view === "all" && one.measures.completeness.total > 0)!;
    const token = await system.tokenFor(keyUser(page.user));
    await writeSettingRow(world, admin, key, JSON.stringify(["steward"]));
    try {
      const changed = await summaryOf(token, "all");
      expect(changed.status, changed.text).toBe(200);
      expect(changed.body.measures.completeness.total, "the total does not depend on the list").toBe(page.measures.completeness.total);
      expect(changed.body.measures.completeness.count, "a shorter list can only count more records").toBeGreaterThanOrEqual(page.measures.completeness.count);
    } finally {
      await writeSettingRow(world, admin, key, original);
    }
    const restored = await summaryOf(token, "all");
    expect(restored.body.measures).toEqual(page.measures);
  }, 300_000);
});
