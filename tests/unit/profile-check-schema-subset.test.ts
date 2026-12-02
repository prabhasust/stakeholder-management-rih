// TS-08 FR-004 and TS-46 (version part): the schema-subset validator, one case for every ADR-004 keyword.
import { describe, expect, it } from "vitest";
import { checkProfile } from "../../scripts/profile-check/check-profile";
import { validateAgainstSchema } from "../../scripts/profile-check/schema-subset";
import { loadFixture, removeAt, setAt } from "../fixtures/f011/build-profile";

const reasonsFor = (profile: object) => checkProfile(profile, "p.json").reasons;
const issues = (schema: object, value: unknown) => validateAgainstSchema(schema, value, { skipField: () => false });

describe("TS-08 FR-004 a profile against the published schema", () => {
  it("an unknown field gives field-unknown naming it", () => {
    const hit = reasonsFor(setAt(loadFixture("ust-internal"), "/environments/0/extra", "x")).find((r) => r.code === "field-unknown");
    expect(hit?.field).toBe("/environments/0/extra");
  });

  it("a missing required field gives field-missing naming it", () => {
    const hit = reasonsFor(removeAt(loadFixture("ust-internal"), "/environments/1/addressSpace")).find((r) => r.code === "field-missing");
    expect(hit?.field).toBe("/environments/1/addressSpace");
  });

  it("a value outside an enum or a pattern gives value-not-allowed", () => {
    const profile = setAt(setAt(loadFixture("ust-internal"), "/environments/0/type", "Staging"), "/environments/0/name", "lower");
    const fields = reasonsFor(profile).filter((r) => r.code === "value-not-allowed").map((r) => r.field);
    expect(fields).toEqual(expect.arrayContaining(["/environments/0/type", "/environments/0/name"]));
  });

  it("schemaVersion 1.1.0 gives value-not-allowed", () => {
    const hit = reasonsFor(setAt(loadFixture("ust-internal"), "/schemaVersion", "1.1.0"));
    expect(hit.some((r) => r.code === "value-not-allowed" && r.field === "/schemaVersion")).toBe(true);
  });

  it("retentionDays 29 and 731 are refused, 30 and 730 accepted", () => {
    const at = (days: number) => setAt(loadFixture("ust-internal"), "/environments/0/resourceSizes/logStoreRetentionDays", days);
    expect(reasonsFor(at(29)).some((r) => r.code === "value-not-allowed")).toBe(true);
    expect(reasonsFor(at(731)).some((r) => r.code === "value-not-allowed")).toBe(true);
    expect(checkProfile(at(30), "p.json").result).toBe("accepted");
    expect(checkProfile(at(730), "p.json").result).toBe("accepted");
  });

  it("a client profile with no retention gives field-missing", () => {
    const profile = removeAt(loadFixture("client"), "/environments/0/resourceSizes/logStoreRetentionDays");
    expect(reasonsFor(profile).some((r) => r.code === "field-missing" && r.field.endsWith("/logStoreRetentionDays"))).toBe(true);
  });

  it("reports nothing for a region field: the region rule alone speaks", () => {
    const profile = setAt(loadFixture("ust-internal"), "/environments/0/primaryRegion", "somewhere");
    const codes = reasonsFor(profile).filter((r) => r.field === "/environments/0/primaryRegion").map((r) => r.code);
    expect(codes).toEqual(["region-not-australian"]);
  });
});

describe("TS-08 each keyword of the ADR-004 subset", () => {
  it("type", () => {
    expect(issues({ type: "string" }, 5)[0].code).toBe("value-not-allowed");
    expect(issues({ type: "integer" }, 1.5)[0].code).toBe("value-not-allowed");
    expect(issues({ type: "integer" }, 2)).toEqual([]);
  });

  it("properties, required and additionalProperties false", () => {
    const schema = { type: "object", additionalProperties: false, required: ["a"], properties: { a: { type: "string" } } };
    expect(issues(schema, { a: "x", b: 1 }).map((i) => [i.code, i.field])).toEqual([["field-unknown", "/b"]]);
    expect(issues(schema, {}).map((i) => [i.code, i.field])).toEqual([["field-missing", "/a"]]);
  });

  it("additionalProperties given as a schema", () => {
    const schema = { type: "object", additionalProperties: { type: "string", maxLength: 3 } };
    expect(issues(schema, { k: "toolong" }).map((i) => [i.code, i.field])).toEqual([["value-not-allowed", "/k"]]);
    expect(issues(schema, { k: "ok" })).toEqual([]);
  });

  it("enum and const", () => {
    expect(issues({ enum: ["a", "b"] }, "c")[0]).toMatchObject({ code: "value-not-allowed", allowed: ["a", "b"] });
    expect(issues({ const: 0.25 }, 0.5)[0].code).toBe("value-not-allowed");
    expect(issues({ const: 0.25 }, 0.25)).toEqual([]);
  });

  it("pattern, minLength and maxLength", () => {
    expect(issues({ type: "string", pattern: "^a+$" }, "b")[0].code).toBe("value-not-allowed");
    expect(issues({ type: "string", minLength: 2 }, "a")[0].code).toBe("value-not-allowed");
    expect(issues({ type: "string", maxLength: 2 }, "abc")[0].code).toBe("value-not-allowed");
  });

  it("minimum and maximum", () => {
    expect(issues({ type: "integer", minimum: 1 }, 0)[0].code).toBe("value-not-allowed");
    expect(issues({ type: "integer", maximum: 5 }, 6)[0].code).toBe("value-not-allowed");
    expect(issues({ type: "integer", minimum: 1, maximum: 5 }, 5)).toEqual([]);
  });

  it("minItems, maxItems and items name the item by index", () => {
    expect(issues({ type: "array", minItems: 1 }, [])[0].code).toBe("value-not-allowed");
    expect(issues({ type: "array", maxItems: 1 }, [1, 2])[0].code).toBe("value-not-allowed");
    expect(issues({ type: "array", items: { type: "string" } }, ["a", 2]).map((i) => i.field)).toEqual(["/1"]);
  });

  it("maxProperties", () => {
    expect(issues({ type: "object", maxProperties: 1 }, { a: 1, b: 2 })[0].code).toBe("value-not-allowed");
  });

  it("propertyNames names the key outside the pattern", () => {
    const schema = { type: "object", propertyNames: { pattern: "^[a-z]+$" } };
    expect(issues(schema, { good: 1, Bad: 2 }).map((i) => i.field)).toEqual(["/Bad"]);
  });

  it("oneOf refuses none or more than one matching branch", () => {
    const schema = { oneOf: [{ type: "string" }, { type: "integer" }] };
    expect(issues(schema, true)[0].code).toBe("value-not-allowed");
    expect(issues({ oneOf: [{ type: "integer" }, { minimum: 0 }] }, 3)[0].code).toBe("value-not-allowed");
    expect(issues(schema, "x")).toEqual([]);
  });

  it("$ref to a local $defs entry is followed; one outside $defs is refused", () => {
    const schema = { $defs: { word: { type: "string", pattern: "^[a-z]+$" } }, properties: { w: { $ref: "#/$defs/word" } } };
    expect(issues(schema, { w: "ABC" }).map((i) => i.field)).toEqual(["/w"]);
    expect(issues(schema, { w: "abc" })).toEqual([]);
    expect(() => issues({ properties: { w: { $ref: "https://elsewhere.invalid/x.json" } } }, { w: "a" })).toThrow(/\$ref/);
  });

  it("escapes a slash or tilde in a field name in the pointer", () => {
    const schema = { type: "object", additionalProperties: false };
    expect(issues(schema, { "a/b": 1 })[0].field).toBe("/a~1b");
  });
});
