// F-024 T037 (TS-16 unit part; FR-011, FR-013, FR-022): the pure rules of a Documents tab. Order, title-only search, the
// 500 cap with "more than 500" (DOC-CAP-501), and the role filter asking person links 100 documents at a time.
import { describe, expect, it } from "vitest";
import {
  cappedAt500, documentsWithRole, filteredBy, inTabOrder, ROLE_BATCH_SIZE, titleMatches, type LinkBatch, type ListedDocument,
} from "../../services/bff/src/documents/record-documents";

const documentOf = (id: string, overrides: Partial<ListedDocument> = {}): ListedDocument => ({
  id, driveId: "drive-x", itemId: `item-${id}`, title: `Title ${id}`, documentType: "briefing-note", documentDate: "2026-01-01",
  sensitivity: "general", labelState: "applied", removal: null, isParent: true, topics: [], ...overrides,
});

describe("TS-16 order and search (FR-011, FR-013)", () => {
  it("fr_011 newest document date first, then title, then id", () => {
    const rows = [
      documentOf("c", { documentDate: "2026-01-01", title: "B" }), documentOf("b", { documentDate: "2026-03-01", title: "Z" }),
      documentOf("a", { documentDate: "2026-01-01", title: "B" }), documentOf("d", { documentDate: "2026-01-01", title: "A" }),
    ];
    expect(inTabOrder(rows).map((row) => row.id)).toEqual(["b", "d", "a", "c"]);
  });

  it("fr_013 the search matches every word in the title, ignoring case, and nothing else", () => {
    expect(titleMatches("Paper on Network Roles", "network PAPER")).toBe(true);
    expect(titleMatches("Paper on Network Roles", "retail")).toBe(false);
    const row = documentOf("a", { title: "Plain title" });
    expect(filteredBy([row], { includeRemoved: false, q: "item-a" })).toEqual([]);
  });

  it("fr_013 removed documents show only when asked, and type, topic and dates narrow the list", () => {
    const kept = documentOf("kept", { documentDate: "2026-02-01", topics: [{ id: "t1", name: "Topic", retired: false }] });
    const gone = documentOf("gone", { removal: "soft-deleted" });
    const other = documentOf("other", { documentType: "letter" });
    const rows = [kept, gone, other];
    expect(filteredBy(rows, { includeRemoved: false }).map((row) => row.id)).toEqual(["kept", "other"]);
    expect(filteredBy(rows, { includeRemoved: true }).map((row) => row.id)).toEqual(["kept", "gone", "other"]);
    expect(filteredBy(rows, { includeRemoved: false, type: "letter" }).map((row) => row.id)).toEqual(["other"]);
    expect(filteredBy(rows, { includeRemoved: false, topic: "t1" }).map((row) => row.id)).toEqual(["kept"]);
    expect(filteredBy(rows, { includeRemoved: false, from: "2026-02-01", to: "2026-02-28" }).map((row) => row.id)).toEqual(["kept"]);
  });
});

describe("TS-16 the 500 cap (FR-022, DOC-CAP-501)", () => {
  const many = (count: number) => Array.from({ length: count }, (_, index) => documentOf(`d${index}`));

  // The contract caps `total` at 500, and plan.md counts totals over returned rows only. So a count above the cap is
  // told by `complete: false`, never by a total of 501 (decision taken by default, implementation-notes.md).
  it("fr_022 501 documents give 500 rows, a total of 500 and complete false", () => {
    const capped = cappedAt500(many(501));
    expect(capped.rows).toHaveLength(500);
    expect(capped.total).toBe(500);
    expect(capped.complete).toBe(false);
  });

  it("fr_022 500 documents or fewer are complete, with the true total", () => {
    expect(cappedAt500(many(500))).toMatchObject({ total: 500, complete: true });
    expect(cappedAt500(many(3))).toMatchObject({ total: 3, complete: true });
  });
});

describe("TS-16 the role filter asks in batches of 100 (R-12)", () => {
  const ids = Array.from({ length: 250 }, (_, index) => `d${index}`);

  it("fr_013 250 documents make 3 batches of at most 100, and keep those with the role", async () => {
    const sizes: number[] = [];
    const result = await documentsWithRole(async (batch) => {
      sizes.push(batch.length);
      const value: LinkBatch = { links: batch.map((id) => ({ artefact: id, role: id === "d5" || id === "d205" ? "role-a" : "role-b" })), complete: true };
      return { ok: true, value };
    }, ids, "role-a");
    expect(ROLE_BATCH_SIZE).toBe(100);
    expect(sizes).toEqual([100, 100, 50]);
    expect(result.ok && [...result.value.ids].sort()).toEqual(["d205", "d5"]);
    expect(result.ok && result.value.complete).toBe(true);
  });

  it("fr_022 a batch the store cut short makes the answer incomplete", async () => {
    const result = await documentsWithRole(async (batch) => ({ ok: true, value: { links: [], complete: batch[0] !== "d100" } }), ids, "role-a");
    expect(result.ok && result.value.complete).toBe(false);
  });
});
