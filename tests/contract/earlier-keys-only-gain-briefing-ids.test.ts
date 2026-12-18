// DEC-F031-PACK-01 guard (F-030): an earlier feature's answer key may gain F-030's records and nothing else.
// Each regenerated key is compared with the copy of the base key in tests/fixtures/base-keys/. The only differences allowed are
// F-030's ids added to a list, and the counts that follow from them. Nothing earlier is removed, edited or reordered.
import { readFileSync, readdirSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };

/** F-030's records are numbered from 30001 (`PACK-RSK-30001`, `…-30001`); no earlier feature numbers a row that high. */
const BRIEFING_ROW_ID = /(PACK|RPT)-[A-Z]+-3\d{4}\b|-0{7}3\d{4}\b|\bBRF-|config\/briefing-plan\.json/;

/** The seeded users F-030's records are owned by: a key that lists record owners gains them when the records are added. */
const briefingUserIds = Object.values((JSON.parse(readFileSync("data/synthetic/config/briefing-plan.json", "utf8")) as { users: Record<string, string> }).users);
const BRIEFING_ID = { test: (text: string): boolean => BRIEFING_ROW_ID.test(text) || briefingUserIds.some((id) => text.includes(id)) };

const readJson = (path: string): Json => JSON.parse(readFileSync(path, "utf8")) as Json;
const isObject = (value: Json | undefined): value is { [key: string]: Json } => typeof value === "object" && value !== null && !Array.isArray(value);
const holdsBriefingId = (value: Json): boolean => BRIEFING_ID.test(JSON.stringify(value));

/**
 * Every difference between the base key and the regenerated key that DEC-F031-PACK-01 does not allow, as a path and a reason.
 * Allowed: an element added to a list, or a key added to an object, that holds an F-030 id; a number that changed (a count that follows from added records);
 * the pack version string, which is renumbered at merge.
 */
export function disallowedDifferences(base: Json, now: Json, path = ""): string[] {
  if (JSON.stringify(base) === JSON.stringify(now)) return [];
  if (typeof base === "number" && typeof now === "number") return [];
  if (path.endsWith("/packVersion") && typeof base === "string" && typeof now === "string") return [];
  // The hash of a seed file the key was built from: the seed gained F-030's rows, so its hash moves with them.
  if (/sha256$/i.test(path) && typeof base === "string" && typeof now === "string") return [];
  if (Array.isArray(base) && Array.isArray(now)) return arrayDifferences(base, now, path);
  if (isObject(base) && isObject(now)) {
    const found: string[] = [];
    for (const key of Object.keys(base)) {
      if (!(key in now)) found.push(`${path}/${key}: removed`);
      else found.push(...disallowedDifferences(base[key], now[key], `${path}/${key}`));
    }
    for (const key of Object.keys(now)) if (!(key in base) && !holdsBriefingId(key) && !holdsBriefingId(now[key])) found.push(`${path}/${key}: added key without an F-030 id`);
    return found;
  }
  return [`${path}: changed`];
}

/** The name a list element goes by, when it has one; `undefined` otherwise, so two nameless elements never count as the same. */
function nameOf(element: Json): string | undefined {
  if (!isObject(element)) return undefined;
  const name = element.itemId ?? element.viewId ?? element.filterCaseId ?? element.column;
  return typeof name === "string" ? name : undefined;
}

/** The earlier elements must all be there, in the same order; the elements between them must hold an F-030 id. */
function arrayDifferences(base: Json[], now: Json[], path: string): string[] {
  const found: string[] = [];
  let at = 0;
  base.forEach((earlier, index) => {
    // Skip the added elements in front of the next earlier one: an element that holds an F-030 id and is not the earlier element
    // (itself, or itself with only counts changed) is an added one. Then compare the earlier element with its place in the new list.
    // An element with the same name (item id, view id) as the earlier one is that element, whatever changed inside it.
    while (at < now.length && holdsBriefingId(now[at]) && !(nameOf(earlier) !== undefined && nameOf(now[at]) === nameOf(earlier)) &&disallowedDifferences(earlier, now[at], path).length > 0) at += 1;
    // A page that holds a fixed number of rows (a board column of 25) keeps that number: F-030's rows added to it push the last
    // earlier rows off the end. The earlier rows that stay are in their old order (checked above), so only the tail may go.
    const pageIsFull = base.length === now.length;
    if (at >= now.length) { if (!pageIsFull) found.push(`${path}[${index}]: earlier element removed`); return; }
    found.push(...disallowedDifferences(earlier, now[at], `${path}[${index}]`));
    at += 1;
  });
  for (const extra of now.slice(at)) if (!holdsBriefingId(extra)) found.push(`${path}: added element without an F-030 id`);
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
      expect(disallowedDifferences(base, readJson(key.now)).slice(0, 20)).toEqual([]);
    }, 60000);
  }

  it("the guard itself refuses an earlier element that was removed, edited or reordered, and an added element without an F-030 id", () => {
    const base: Json = { items: [{ id: "A" }, { id: "B" }], count: 2 };
    expect(disallowedDifferences(base, { items: [{ id: "A" }, { id: "PACK-RSK-30001" }, { id: "B" }], count: 3 })).toEqual([]);
    expect(disallowedDifferences(base, { items: [{ id: "A" }], count: 1 })).not.toEqual([]);
    expect(disallowedDifferences(base, { items: [{ id: "A" }, { id: "C" }], count: 2 })).not.toEqual([]);
    expect(disallowedDifferences(base, { items: [{ id: "B" }, { id: "A" }], count: 2 })).not.toEqual([]);
    expect(disallowedDifferences(base, { items: [{ id: "A" }, { id: "B" }, { id: "Z" }], count: 3 })).not.toEqual([]);
  });
});
