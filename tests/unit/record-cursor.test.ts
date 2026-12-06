// T016, T017 (TS-36, TS-22 limits; FR-012, research R-09, threat T-04): the read doors' cursor, against
// services/bff/src/api/record-cursor.ts with a fixed test key. The cursor is opaque, carries no query text, is bound to
// the query it came from, and search never reaches past the 10,000th match (F-005's cursor limit), which no seeded
// table is large enough to reach through the started system.
import { describe, expect, it } from "vitest";
import {
  createCursorKey, issueCursor, nextSearchCursor, readCursor, readSearchCursor, SEARCH_MATCH_LIMIT,
} from "../../services/bff/src/api/record-cursor";

const TEST_KEY = createCursorKey(Buffer.alloc(32, 7));
const query = { table: "issue", fields: ["title"], filter: { status: "open-item" }, sort: "title", order: "asc", includeArchived: false, pageSize: 25 };

describe("TS-36 the cursor carries no query text and is bound to its query", () => {
  it("fr_012 a cursor read with the same query gives back the store cursor", () => {
    const cursor = issueCursor(TEST_KEY, "store-token-1", query);
    expect(cursor).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(cursor.length).toBeLessThanOrEqual(2048);
    expect(readCursor(TEST_KEY, cursor, query)).toBe("store-token-1");
  });

  it("fr_012 the decoded cursor holds no filter value, keyword or field name", () => {
    const searchQuery = { table: "issue", fields: ["title"], keyword: "secret keyword", pageSize: 25 };
    const decoded = Buffer.from(issueCursor(TEST_KEY, "50", searchQuery), "base64url").toString("utf8");
    expect(decoded).not.toContain("secret keyword");
    expect(decoded).not.toContain("open-item");
    expect(Buffer.from(issueCursor(TEST_KEY, "x", query), "base64url").toString("utf8")).not.toContain("open-item");
  });

  it("fr_012 a cursor used with another query, another key or after tampering is refused", () => {
    const cursor = issueCursor(TEST_KEY, "store-token-1", query);
    expect(readCursor(TEST_KEY, cursor, { ...query, filter: { status: "closed" } })).toBeUndefined();
    expect(readCursor(TEST_KEY, cursor, { ...query, order: "desc" })).toBeUndefined();
    expect(readCursor(createCursorKey(Buffer.alloc(32, 8)), cursor, query)).toBeUndefined();
    const decoded = JSON.parse(Buffer.from(cursor, "base64url").toString("utf8")) as { s: string };
    const tampered = Buffer.from(JSON.stringify({ ...decoded, s: "store-token-2" })).toString("base64url");
    expect(readCursor(TEST_KEY, tampered, query)).toBeUndefined();
    expect(readCursor(TEST_KEY, "not-a-cursor", query)).toBeUndefined();
  });

  it("fr_012 the same query in another key order binds the same way", () => {
    const cursor = issueCursor(TEST_KEY, "t", query);
    const reordered = { pageSize: 25, includeArchived: false, order: "asc", sort: "title", filter: { status: "open-item" }, fields: ["title"], table: "issue" };
    expect(readCursor(TEST_KEY, cursor, reordered)).toBe("t");
  });

  it("fr_012 two keys made at two starts differ, so a restart makes old cursors invalid", () => {
    const first = createCursorKey();
    const second = createCursorKey();
    expect(readCursor(second, issueCursor(first, "t", query), query)).toBeUndefined();
  });
});

describe("FR-012 search reaches at most the first 10,000 matches", () => {
  const searchQuery = { table: "issue", fields: ["title"], keyword: "bulk", pageSize: 100 };

  it("fr_012 a page whose matches reach the 10,000th gives no nextCursor", () => {
    expect(SEARCH_MATCH_LIMIT).toBe(10_000);
    expect(nextSearchCursor(TEST_KEY, "9900", searchQuery)).toBeDefined();
    expect(nextSearchCursor(TEST_KEY, "10000", searchQuery)).toBeUndefined();
    expect(nextSearchCursor(TEST_KEY, undefined, searchQuery)).toBeUndefined();
  });

  it("fr_012 a cursor past the 10,000th match is refused", () => {
    const past = issueCursor(TEST_KEY, "10001", searchQuery);
    expect(readSearchCursor(TEST_KEY, past, searchQuery)).toBeUndefined();
    const notNumber = issueCursor(TEST_KEY, "abc", searchQuery);
    expect(readSearchCursor(TEST_KEY, notNumber, searchQuery)).toBeUndefined();
    expect(readSearchCursor(TEST_KEY, issueCursor(TEST_KEY, "9900", searchQuery), searchQuery)).toBe("9900");
  });
});
