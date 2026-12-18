// DEC-F031-PACK-01 guard (F-030): an earlier feature's answer key may gain F-030's records and nothing else.
// Each regenerated key is compared with the copy of the base key in tests/fixtures/base-keys/. No earlier record is removed, edited or
// reordered, and no earlier record changes. The only differences allowed are:
//   - an F-030 record added (an element or a key that IS an F-030 id, or whose own `id` is one);
//   - a number in a named count field (COUNT_FIELDS), a sha256 in a named seed-hash field (SEED_HASH_FIELDS), the `packVersion` string.
// A capped list (a board column of 25) gets no allowance: an F-030 record that would push an earlier row off the end is changed instead.
import { readFileSync, readdirSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };

/** F-030's records are numbered from 30001 (`PACK-RSK-30001`, `…-000000030001`); no earlier feature numbers a row that high. */
const BRIEFING_ID_PATTERNS = [/^(PACK|RPT)-[A-Z]+-3\d{4}$/, /-0{7}3\d{4}$/, /^BRF-/, /(^|\/)config\/briefing-plan\.json$/];

/** Whole-value test: an id merely mentioned inside other text is not an F-030 id. The seeded users F-030's records belong to are earlier users, not F-030 ids. */
const isBriefingId = (text: string): boolean => BRIEFING_ID_PATTERNS.some((pattern) => pattern.test(text));

const isObject = (value: Json | undefined): value is { [key: string]: Json } => typeof value === "object" && value !== null && !Array.isArray(value);

/** The field that names an element of a list in the earlier keys (`id`; the main key says `itemId`, the board and filter keys `viewId` and `filterCaseId`). */
const IDENTITY_FIELDS = ["id", "itemId", "viewId", "filterCaseId", "recordId", "seedItemId"];

/** A key such as `org:<id>:commitments` is F-030's when the id in it is (the whole segment between the colons, not a mention in text). */
const isBriefingKey = (key: string): boolean => isBriefingId(key) || key.split(":").some(isBriefingId);

/** An element is F-030's when it is an F-030 id, or an object whose own identity field is one (not one merely mentioned in its text). */
const isBriefingElement = (value: Json): boolean =>
  typeof value === "string" ? isBriefingId(value) : isObject(value) && IDENTITY_FIELDS.some((field) => typeof value[field] === "string" && isBriefingId(value[field] as string));

/** Paths (array positions written `[]`) where a number may change because it counts rows. */
const COUNT_FIELDS: RegExp[] = [
  /^\/accessExpectations\/expectedLogEntries\[\]\/recordCount$/,
  /^\/views\[\]\/expected\/(columns\[\]\/)?total$/,
  /^\/codeCounts\[\]\/records$/,
  /^\/measures\[\]\/value\/(complete|counted)$/,
  /^\/figures\[\]\/figures\/[a-z-]+\/[^/]+$/,
  /^\/figures\[\]\/leftOut$/,
  /^\/entries\[\]\/matrix\[\]\/counts\[\]$/,
  /^\/entries\[\]\/register\[\]\/total$/,
];
/** Paths where a sha256 may change because the seed it names gained F-030's rows. */
const SEED_HASH_FIELDS: RegExp[] = [/^\/generatedFrom\/[A-Za-z]+Seed\/sha256$/, /^\/generatedFrom\/[A-Za-z]+SeedSha256$/];
/** The pack version moves with the merge renumbering. */
const PACK_VERSION_FIELDS: RegExp[] = [/\/packVersion$/];

const shapeOf = (path: string): string => path.replace(/\[\d+\]/g, "[]");
const matches = (patterns: RegExp[], path: string): boolean => patterns.some((pattern) => pattern.test(shapeOf(path)));

/** Every difference between the base key and the regenerated key that DEC-F031-PACK-01 does not allow, as a path and a reason. */
export function disallowedDifferences(base: Json, now: Json, path = ""): string[] {
  if (JSON.stringify(base) === JSON.stringify(now)) return [];
  if (typeof base === "number" && typeof now === "number") return matches(COUNT_FIELDS, path) ? [] : [`${path}: number changed outside a named count field`];
  if (typeof base === "string" && typeof now === "string") {
    if (matches(SEED_HASH_FIELDS, path) || matches(PACK_VERSION_FIELDS, path)) return [];
    return [`${path}: changed`];
  }
  if (Array.isArray(base) && Array.isArray(now)) return arrayDifferences(base, now, path);
  if (isObject(base) && isObject(now)) {
    const found: string[] = [];
    for (const key of Object.keys(base)) {
      if (!(key in now)) found.push(`${path}/${key}: removed`);
      else for (const difference of disallowedDifferences(base[key], now[key], `${path}/${key}`)) found.push(difference);
    }
    for (const key of Object.keys(now)) if (!(key in base) && !isBriefingKey(key) && !isBriefingElement(now[key])) found.push(`${path}/${key}: added key that is not an F-030 id`);
    return found;
  }
  return [`${path}: changed`];
}

/** A framework list shows 25 rows to a page. */
const FRAMEWORK_PAGE_SIZE = 25;

/**
 * The one derived number: a row of a framework list's `visible` array says which page it is on (`{ id, page }`). When F-030's rows are added
 * ahead of it, an earlier row may land on the next page. That is allowed only when `page` equals the page its new place implies, and nothing else
 * in the row changed. ASSUMPTION (OI-F030-PAGE-FIELD): DEC-F031-PACK-01 reads "a number may change only in a named count field"; this field is named
 * here because it is the position the row already has, not a new fact about the earlier record. The coordinator confirms or refuses it.
 */
function withoutPage(row: Json, newPlace: number, path: string): { stripped: Json; pageOk: boolean } {
  if (!path.endsWith("/visible") || !isObject(row) || typeof row.page !== "number") return { stripped: row, pageOk: true };
  const { page, ...rest } = row;
  return { stripped: rest, pageOk: page === Math.floor(newPlace / FRAMEWORK_PAGE_SIZE) + 1 };
}

/** Every earlier element must still be there, in order and unchanged; only F-030 elements may sit between them or after them. */
function arrayDifferences(base: Json[], now: Json[], path: string): string[] {
  const found: string[] = [];
  let at = 0;
  base.forEach((earlier, index) => {
    while (at < now.length && isBriefingElement(now[at])) at += 1; // an added F-030 element: step over it
    if (at >= now.length) { found.push(`${path}[${index}]: earlier element removed`); return; }
    const before = withoutPage(earlier, index, path);
    const after = withoutPage(now[at], at, path);
    if (!after.pageOk) found.push(`${path}[${index}]: page is not the page of its new place`);
    for (const difference of disallowedDifferences(before.stripped, after.stripped, `${path}[${index}]`)) found.push(difference);
    at += 1;
  });
  for (const extra of now.slice(at)) if (!isBriefingElement(extra)) found.push(`${path}: added element that is not an F-030 record`);
  return found;
}

describe("DEC-F031-PACK-01: an earlier key gains only F-030's ids and the counts that follow", () => {
  // One gzipped copy of each answer key as the base (before F-030) wrote it, and of the reports seed, whose rows follow the records.
  const FOLDER = "tests/fixtures/base-keys";
  const keys = readdirSync(FOLDER).filter((name) => name.endsWith(".gz")).map((name) => {
    const file = name.replace(/\.gz$/, "");
    return { file, now: file === "sys-008.json" ? "data/synthetic/seeds/sys-008.json" : `data/synthetic/answer-key/${file}` };
  });

  it("has a base copy of every earlier answer key", () => {
    expect(keys.length).toBeGreaterThanOrEqual(26);
  });

  for (const key of keys) {
    it(`${key.file} differs from the base only by F-030's ids and counts`, () => {
      const base = JSON.parse(gunzipSync(readFileSync(`${FOLDER}/${key.file}.gz`)).toString("utf8")) as Json;
      const now = JSON.parse(readFileSync(key.now, "utf8")) as Json;
      expect(disallowedDifferences(base, now).slice(0, 20)).toEqual([]);
    }, 60000);
  }

  describe("the guard itself", () => {
    const base: Json = { items: [{ id: "A" }, { id: "B" }], count: 2 };
    const added: Json = { id: "PACK-RSK-30001" };

    it("accepts an F-030 record added anywhere in a list, and a changed count only where named", () => {
      expect(disallowedDifferences(base, { items: [{ id: "A" }, added, { id: "B" }], count: 3 })).toEqual(["/count: number changed outside a named count field"]);
      expect(disallowedDifferences({ total: 2, ids: ["A", "B"] }, { total: 3, ids: ["A", "B", "PACK-RSK-30001"] })).toEqual(["/total: number changed outside a named count field"]);
      expect(disallowedDifferences({ views: [{ expected: { total: 2, rows: ["A"] } }] }, { views: [{ expected: { total: 3, rows: ["A", "PACK-RSK-30001"] } }] })).toEqual([]);
    });

    it("fails a dropped earlier row, also when the list stays the same length (a capped list)", () => {
      expect(disallowedDifferences({ rows: ["A", "B"] }, { rows: ["A"] })).not.toEqual([]);
      expect(disallowedDifferences({ rows: ["A", "B"] }, { rows: ["A", "PACK-RSK-30001"] })).not.toEqual([]);
    });

    it("fails a changed earlier value and a reordered earlier row", () => {
      expect(disallowedDifferences({ rows: [{ id: "A", note: "x" }] }, { rows: [{ id: "A", note: "y" }] })).not.toEqual([]);
      expect(disallowedDifferences({ rows: ["A", "B"] }, { rows: ["B", "A"] })).not.toEqual([]);
    });

    it("fails an added element that is not an F-030 record, also one that only mentions an F-030 id in its text", () => {
      expect(disallowedDifferences(base, { items: [{ id: "A" }, { id: "B" }, { id: "Z" }], count: 2 })).not.toEqual([]);
      expect(disallowedDifferences(base, { items: [{ id: "A" }, { id: "B" }, { id: "Z", note: "see PACK-RSK-30001" }], count: 2 })).not.toEqual([]);
      expect(disallowedDifferences({ rows: ["A"] }, { rows: ["A", "see PACK-RSK-30001"] })).not.toEqual([]);
    });

    it("lets an earlier list row move to the next page only to the page its new place implies", () => {
      const rows = (extra: number, wrongPage = false): Json[] => Array.from({ length: 26 + extra }, (_, place) => {
        const ours = extra > 0 && place === 0;
        const id = ours ? "PACK-ISS-30001" : `A${place - extra}`;
        return { id, page: Math.floor(place / 25) + 1 - (wrongPage && place === 25 ? 1 : 0) };
      });
      expect(disallowedDifferences({ visible: rows(0) }, { visible: rows(1) })).toEqual([]);
      expect(disallowedDifferences({ visible: rows(0) }, { visible: rows(1, true) })).not.toEqual([]);
    });

    it("fails a sha256 or a number outside the named fields", () => {
      expect(disallowedDifferences({ other: { sha256: "a" } }, { other: { sha256: "b" } })).not.toEqual([]);
      expect(disallowedDifferences({ generatedFrom: { recordsSeed: { sha256: "a" } } }, { generatedFrom: { recordsSeed: { sha256: "b" } } })).toEqual([]);
    });
  });
});
