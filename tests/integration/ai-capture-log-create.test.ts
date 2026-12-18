// F-020 T032 (TS T-LOG-01; FR-015, FS-AIC-03, IT-11, NFR-AI-13): once a proposal is shown, the AI Suggestion log holds one row
// per value (per field, per person and role, per topic, per deadline), and that is the count the answer key gives in
// `expectedLogRows`. Each row names its target (`capture-item:<id>`), field, value, request, user and time, has no outcome yet
// (`action: null`), and carries the scope and sensitivity of the item. The rows are read from the records mock's store,
// bypassing access rules, so what is checked is what was written. The outcomes are written at close (T047).
// Written before the log writer's create set (T035) and the door (T087): it fails until they are built.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  aiUsers, expectedFor, itemOwnedBy, itemRow, keyCasesStartingWith, logRowsOf, openAndRequest, prepareAiCapture, proposalStateOf,
  startAiCaptureSystem, START_LIMIT, valuesOf,
} from "../helpers/ai-capture-door";
import type { StartedSystem } from "../helpers/started-system";

let system: StartedSystem;
beforeAll(async () => { system = await startAiCaptureSystem(); }, START_LIMIT);
afterAll(async () => { await system?.stop(); }, 60_000);

const { U1, U2 } = aiUsers();
beforeEach(async () => { await prepareAiCapture(system, [U2]); }, 120_000);

/** Keys in a fixed order, so the two JSON texts of one value compare equal. */
function sortedKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortedKeys);
  if (value !== null && typeof value === "object") return Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)).map(([key, inner]) => [key, sortedKeys(inner)]));
  return value;
}
/** A stored value in the form the key holds: plain text for most fields, JSON for roles and deadlines. */
const formOf = (field: unknown, value: unknown): string => (field === "roles" || field === "deadlines" ? JSON.stringify(sortedKeys(JSON.parse(String(value)))) : String(value));

describe("T-LOG-01 FR-015, IT-11 one row per shown value, as the answer key counts them", () => {
  const cases: Array<readonly [string, string]> = [
    ["CAP-C37", U1],
    ...keyCasesStartingWith("CAP-C35").map((entry): readonly [string, string] => [entry.caseId, U2]),
  ];
  it.each(cases)("fr_015 %s: the rows are the key's expectedLogRows, each with its target, field, value, source, user, time, no outcome and the item's scope and level", async (caseId, owner) => {
    const itemId = itemOwnedBy(caseId, owner);
    const expected = expectedFor(caseId, owner).expectedLogRows;
    expect(expected.length, "the key expects rows").toBeGreaterThan(0);
    const reply = await openAndRequest(system, owner, itemId);
    expect(reply.status, reply.text).toBe(200);

    const rows = logRowsOf(system, itemId);
    expect(rows, "one row per value").toHaveLength(expected.length);
    expect(valuesOf(reply)).toHaveLength(expected.length);
    expect(rows.map((row) => `${String(row.srih_field)}|${formOf(row.srih_field, row.srih_suggestedvalue)}`).sort())
      .toEqual(expected.map((row) => `${row.field}|${formOf(row.field, row.suggestedValue)}`).sort());

    const item = itemRow(system, itemId);
    const requestId = reply.body.requestId as string;
    for (const row of rows) {
      expect(row.srih_targetrecord).toBe(`capture-item:${itemId}`);
      expect(JSON.parse(String(row.srih_sources)), String(row.srih_field)).toMatchObject({ requestId });
      expect(row._srih_user_value).toBe(owner);
      expect(Date.now() - Date.parse(String(row.srih_time)), "stored when the proposal was").toBeLessThan(5 * 60_000);
      expect(row.srih_action ?? null, "no outcome yet").toBeNull();
      expect([row.srih_scope, row.srih_sensitivity]).toEqual([item.srih_scope, item.srih_sensitivity]);
    }
    expect(new Set(rows.map((row) => row.srih_aisuggestionid)).size, "every row has its own id").toBe(rows.length);
    expect(proposalStateOf(system, itemId)).toMatchObject({ state: "stored", requestId, rowCount: rows.length });
  });
});
