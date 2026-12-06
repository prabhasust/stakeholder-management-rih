// T003 (f) (T-CTRD-02 on F-019's files; the G3 control is not narrowed): F-028 changes four of F-019's contract files
// in T004. This guard fails on any property in those files without an allowed x-data-class (API-09), naming the file
// and the property. It first runs against an in-memory copy of each file with one property planted without the tag,
// and must fail there; it must then pass on the files themselves, before and after T004.
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";
import { unclassedFields } from "../helpers/data-class-guard";
import type { Json } from "../helpers/openapi-refs";

const CONTRACTS = "specs/019-assistant-connector-and-ai/contracts";

/** Each file with the place where a property is planted (a schema that lists `properties`). */
const FILES: Array<{ path: string; plantIn: (document: Json) => Json }> = [
  { path: `${CONTRACTS}/assistant-bff.openapi.yaml`, plantIn: (d) => schemaProperties(d, "AssistantAnswer") },
  { path: `${CONTRACTS}/assistant-copilot-studio.openapi.yaml`, plantIn: (d) => schemaProperties(d, "Activity") },
  { path: `${CONTRACTS}/assistant-seed.schema.json`, plantIn: (d) => ((d.$defs as Json).question as Json).properties as Json },
  { path: `${CONTRACTS}/assistant-answer-key.schema.json`, plantIn: (d) => d.properties as Json },
];

function schemaProperties(document: Json, name: string): Json {
  return (((document.components as Json).schemas as Record<string, Json>)[name]).properties as Json;
}

function read(path: string): Json {
  const text = readFileSync(path, "utf8");
  return (path.endsWith(".json") ? JSON.parse(text) : parse(text)) as Json;
}

describe("T-CTRD-02 on F-019's four changed files", () => {
  for (const { path, plantIn } of FILES) {
    it(`${path}: a planted property without x-data-class is found, naming the property`, () => {
      const copy = structuredClone(read(path));
      plantIn(copy).plantedWithoutTag = { type: "string" };
      const problems = unclassedFields(path, copy);
      expect(problems.some((line) => line.includes("plantedWithoutTag") && line.includes("no x-data-class"))).toBe(true);
    });

    it(`${path}: every property carries an allowed x-data-class`, () => {
      expect(unclassedFields(path, read(path))).toEqual([]);
    });
  }
});
