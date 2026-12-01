// TS-18 FR-004: the published schema files are the approved contracts, and use only the ADR-004 keyword subset.
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { findUndescribedProperties, findUnsupportedKeywords } from "../../scripts/profile-check/schema-subset";

const SCHEMA_FILES = [
  "environment-profile.schema.json",
  "profile-check-result.schema.json",
  "deploy-time-references.schema.json",
];
const APPROVED_FOLDER = "specs/011-azure-hosting-as-code/contracts";
const PUBLISHED_FOLDER = "contracts/environment-profile";

const read = (path: string) => JSON.parse(readFileSync(path, "utf8"));

describe("TS-18 FR-004 published profile schemas", () => {
  it.each(SCHEMA_FILES)("%s is published byte for byte as approved", (file) => {
    expect(existsSync(`${PUBLISHED_FOLDER}/${file}`)).toBe(true);
    expect(readFileSync(`${PUBLISHED_FOLDER}/${file}`, "utf8")).toBe(readFileSync(`${APPROVED_FOLDER}/${file}`, "utf8"));
  });

  it.each(SCHEMA_FILES)("%s uses only the ADR-004 keyword subset", (file) => {
    expect(findUnsupportedKeywords(read(`${PUBLISHED_FOLDER}/${file}`))).toEqual([]);
  });

  it("names a keyword outside the subset, with where it is", () => {
    const schema = { type: "object", properties: { name: { type: "string", format: "email" } } };
    expect(findUnsupportedKeywords(schema)).toEqual(["/properties/name: format"]);
  });

  it("names a property that has no description, and accepts one that has", () => {
    const schema = {
      type: "object",
      properties: { described: { description: "x", type: "string" }, bare: { type: "string" } },
    };
    expect(findUndescribedProperties(schema)).toEqual(["/properties/bare"]);
    expect(findUndescribedProperties({ type: "object", properties: { described: { description: "x" } } })).toEqual([]);
  });

  it("describes the profile schema itself and each of its top-level properties", () => {
    const schema = read(`${PUBLISHED_FOLDER}/environment-profile.schema.json`);
    expect(schema.description).toBeTruthy();
    const missing = findUndescribedProperties(schema).filter((pointer) => pointer.split("/").length === 3);
    expect(missing).toEqual([]);
  });
});
