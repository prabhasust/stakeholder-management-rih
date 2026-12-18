// F-025 T079, log part (TS-23, TS-06; FR-008, FR-016, F-051 FR-041): what Home's "Needs your attention" row writes to the F-006 access
// log. Home asks the needs-attention door for 5 items, once (tests/e2e/relationship-needs-attention.spec.ts counts the calls the
// browser makes), so the row's entry is the door's entry:
// - exactly one entry when the 5 items include a `status` reason: field `status` only, count = items with a `status` reason, no value;
// - none when the 5 items hold only `no-contact` reasons, and none for a caller without the profile (nothing opinion was read).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { STATUS_ONLY_FIELDS } from "../../services/bff/src/relationships/opinion-read-log";
import type { StartedSystem } from "../helpers/started-system";
import { entriesOf, expectedOf, getAs, holders, nonHolders, startRelationshipSystem } from "../support/relationship-key";

let system: StartedSystem;
beforeAll(async () => { system = await startRelationshipSystem(); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const HOME_PATH = "/needs-attention?pageSize=5";
type LogRow = Record<string, unknown>;
interface Item { reasons: Array<{ kind: string }> }

/** What one Home load of the row does: the reply and the access-log rows its request wrote. */
async function homeLoadBy(userId: string) {
  const before = system.records.accessLogRows().length;
  const reply = await getAs(system, userId, HOME_PATH);
  return { reply, rows: system.records.accessLogRows().slice(before) as LogRow[] };
}

const withStatusReason = (items: Item[]) => items.filter((item) => item.reasons.some((reason) => reason.kind === "status")).length;

describe("TS-23 Home's row writes the door's entry and no other (FR-008, FR-016)", () => {
  it("fr_008 a load with a status reason writes one entry: status only, count = items with a status reason, no value", async () => {
    let checked = 0;
    for (const userId of new Set(entriesOf("ASM-VOLUME").filter((entry) => expectedOf(entry).assessmentAccess).map((entry) => entry.seededUser))) {
      const { reply, rows } = await homeLoadBy(userId);
      expect(reply.status, userId).toBe(200);
      const expectedCount = withStatusReason(reply.body.items as Item[]);
      if (expectedCount === 0) continue;
      expect(rows, userId).toHaveLength(1);
      expect(String(rows[0].srih_fieldnames).split(",").sort(), userId).toEqual([...STATUS_ONLY_FIELDS].sort());
      expect(Number(rows[0].srih_recordcount), userId).toBe(expectedCount);
      expect(JSON.stringify(rows[0]), "no value in the entry").not.toMatch(/at-risk|cooling|strong|steady/);
      checked += 1;
    }
    expect(checked, "a holder with a status reason on Home").toBeGreaterThan(0);
  }, 120_000);

  it("fr_008 a load whose items hold only no-contact reasons, or a caller without the profile, writes no entry", async () => {
    const nobody = nonHolders()[0];
    const refused = await homeLoadBy(nobody);
    expect(refused.reply.status).toBe(200);
    expect(refused.rows, "a caller without the profile").toEqual([]);
    for (const item of refused.reply.body.items as Item[]) expect(item.reasons.every((reason) => reason.kind === "no-contact")).toBe(true);

    // A holder whose first 5 are all no-contact may not exist in the key; if one does, it writes nothing either.
    for (const userId of new Set(holders())) {
      const { reply, rows } = await homeLoadBy(userId);
      if (withStatusReason(reply.body.items as Item[]) === 0) expect(rows, userId).toEqual([]);
    }
  }, 120_000);
});
