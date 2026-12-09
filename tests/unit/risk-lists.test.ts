// F-023 T046 (TS-20 unit part; FR-017, FR-020, NFR-DAT-10): the register's order, keyword rule, cap and role filter.
import { describe, expect, it } from "vitest";
import type { ListQuery, StoredRecord } from "../../connectors/record-store/port";
import { inRegisterOrder, matchingRisks, titleHasWords, type RiskListReader } from "../../services/bff/src/risks/risk-lists";

const risk = (id: string, changes: Record<string, unknown> = {}): StoredRecord =>
  ({ id, version: "1", title: `Risk ${id}`, likelihood: 2, consequence: 3, rating: 6, escalated: false, ...changes }) as StoredRecord;

/** A reader that serves these risks, and for the link table whatever `links` answers for the ids asked about. */
function readerOf(risks: StoredRecord[], options: { risksComplete?: boolean; links?: (ids: string[]) => { rows: StoredRecord[]; complete: boolean } } = {}) {
  const calls: Array<{ table: string; query: ListQuery }> = [];
  const reader: RiskListReader = {
    async listAll(table, query) {
      calls.push({ table, query });
      if (table === "risk") return { ok: true, value: { rows: risks, complete: options.risksComplete ?? true } };
      return { ok: true, value: options.links?.(query.whereIn!.values) ?? { rows: [], complete: true } };
    },
  };
  return { reader, calls };
}

const filters = { status: "open" as const, includeArchived: false };

describe("T046 the register's order (FR-020)", () => {
  it("fr_020 escalated risks come first, newest first, then rating high to low, then title, then id", () => {
    const rows = [
      risk("d", { rating: 25, title: "Zebra" }),
      risk("c", { rating: 25, title: "Apple" }),
      risk("old", { escalated: true, escalatedOn: "2026-11-01T00:00:00Z", rating: 25 }),
      risk("new", { escalated: true, escalatedOn: "2026-11-20T00:00:00Z", rating: 1 }),
      risk("b", { rating: 4, title: "Same" }),
      risk("a", { rating: 4, title: "Same" }),
    ];
    expect(inRegisterOrder(rows).map((row) => row.id)).toEqual(["new", "old", "c", "d", "a", "b"]);
  });
});

describe("T046 the keyword (FR-017)", () => {
  it("fr_017 every word given appears in the title, ignoring case", () => {
    expect(titleHasWords("Briefing dates may MOVE", "move briefing")).toBe(true);
    expect(titleHasWords("Briefing dates may move", "briefing budget")).toBe(false);
  });

  it("fr_017 the keyword matches the title only", async () => {
    const { reader } = readerOf([risk("a", { title: "Funding", description: "budget" }), risk("b", { title: "Budget" })]);
    const found = await matchingRisks(reader, { ...filters, q: "budget" }, null);
    expect(found.ok && found.value.rows.map((row) => row.id)).toEqual(["b"]);
  });
});

describe("T046 the limits (NFR-DAT-10)", () => {
  it("nfr_dat_10 a read cut off at the cap says the result is not complete", async () => {
    const { reader } = readerOf([risk("a")], { risksComplete: false });
    const found = await matchingRisks(reader, filters, null);
    expect(found.ok && found.value.complete).toBe(false);
  });

  it("fr_017 150 risks are asked about in two role-link batches, and a cut batch says the result is not complete", async () => {
    const risks = Array.from({ length: 150 }, (_unused, index) => risk(`r${index}`));
    const { reader, calls } = readerOf(risks, {
      links: (ids) => ({ rows: [{ id: `link-${ids[0]}`, version: "1", artefact: ids[0] } as StoredRecord], complete: ids.length === 100 }),
    });
    const found = await matchingRisks(reader, { ...filters, role: "role-1" }, null);
    const linkCalls = calls.filter((call) => call.table === "link");
    expect(linkCalls.map((call) => call.query.whereIn!.values.length)).toEqual([100, 50]);
    expect(linkCalls[0].query.where).toEqual({ role: "role-1" });
    expect(found.ok && found.value.rows.map((row) => row.id).sort()).toEqual(["r0", "r100"]);
    expect(found.ok && found.value.complete).toBe(false);
  });

  it("fr_017 a level with escalated=false can match nothing, so the store is not asked", async () => {
    const { reader, calls } = readerOf([risk("a")]);
    const found = await matchingRisks(reader, { ...filters, escalated: false, level: "elt" }, null);
    expect(found.ok && found.value.rows).toEqual([]);
    expect(calls).toEqual([]);
  });
});
