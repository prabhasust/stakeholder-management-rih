// F-034 T018 (T-AACC-03; FR-016, FR-020, FR-028, SC-003, US4-s3): every reply to the hub administrator on the
// administration doors is swept for anything that belongs to a business record: a canary phrase of the pack or the id
// of a record the records store holds. None may appear. The administrator manages lists, settings and measures, never
// records. Synthetic data only.
// The sweep runs twice: as the administrator alone, and with the administrator also holding the engager role (spec edge
// case, Reviewer note 1), the role added for that run only.
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { kindClassOf } from "../../packages/access-model/kind-classes";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { adminDoors, usersWithRole, withAdministratorAlsoEngager } from "../support/admin-doors";

interface SeedRecord { itemId: string; mockSeedForm: Record<string, unknown> }
const seed = JSON.parse(readFileSync("data/synthetic/seeds/sys-006.json", "utf8")) as { records: SeedRecord[] };
const plants = JSON.parse(readFileSync("data/synthetic/generated/plants.json", "utf8")) as { canaries: Array<{ phrase: string }> };

/**
 * Whether an id column belongs to a row the administrator manages: a reference value, a setting or a measure result (class
 * `configuration` or `totals`). Those ids are the lists' own and appear in the replies by design (T034); a business record's
 * id, or a row of a table with no class, never may.
 */
const isManagedColumn = (column: string): boolean => {
  const kindClass = kindClassOf(column.replace(/id$/, ""));
  return kindClass === "configuration" || kindClass === "totals";
};

/** The text that must never appear: canary phrases, and each business record's own id (its `srih_<table>id` column). */
const forbidden = [
  ...plants.canaries.map((canary) => canary.phrase),
  ...seed.records.flatMap((record) => Object.entries(record.mockSeedForm).filter(([column]) => /^srih_\w+id$/.test(column) && !isManagedColumn(column)).map(([, value]) => String(value))),
].filter((text) => text.length >= 8);

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

describe("T-AACC-03 the administrator's replies carry no business record", () => {
  it("us4_s3 the sweep has something to look for", () => {
    expect(plants.canaries.length).toBeGreaterThan(0);
    expect(forbidden.length).toBeGreaterThan(plants.canaries.length);
  });

  /** Every reply of every read door as the hub administrator; returns what was found that must not be there. */
  async function sweepReplies(): Promise<string[]> {
    const token = await system.tokenFor(usersWithRole("hub_administrator")[0]);
    const replies = [
      await adminDoors.listAdminSettings(system, token),
      await adminDoors.readUsageReport(system, token),
      await adminDoors.readSuccessMeasures(system, token),
      ...(await Promise.all(["role", "topic", "sentiment", "status-rating", "interaction-type"].map((list) => adminDoors.listReferenceValues(system, token, list, "includeRetired=true&pageSize=100")))),
    ];
    for (const reply of replies) expect(reply.status, reply.text.slice(0, 200)).toBe(200);
    return replies.flatMap((reply) => forbidden.filter((text) => reply.text.includes(text)));
  }

  it("us4_s3 no reply of any read door holds a canary or a record id", async () => {
    expect(await sweepReplies()).toEqual([]);
  });

  it("us4_s3 the same holds when the administrator also holds the engager role", async () => {
    await withAdministratorAlsoEngager(system, async () => { expect(await sweepReplies()).toEqual([]); });
  });
});
