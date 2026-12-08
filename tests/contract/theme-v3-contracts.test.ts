// F-052 T008 (TS-01; FR-007, FR-018, FR-027; threat T-52-01): the three published contracts of CR-F052-01, checked by a
// structural validator before any code is written against them: token contract 2.2.0, the profile's token overrides and
// contrast report 1.2.0. Each refuses what it does not declare.
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { describe, expect, it } from "vitest";
import { buildTokenDocument } from "../../packages/design-tokens";
import type { Json } from "../helpers/openapi-refs";

const F010 = "specs/010-web-app-shell/contracts";
const readJson = (path: string) => JSON.parse(readFileSync(path, "utf8")) as Json;
const schema = (name: string) => readJson(`${F010}/${name}.schema.json`);

function compile(document: Json) {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, strictRequired: false, allErrors: true });
  addFormats(ajv);
  return ajv.compile(document);
}

/** The five colour roles theme version 3 adds. */
const NEW_COLOURS = ["color.text.heading", "color.sidebar.current.bar", "color.progress.track", "color.band.ink", "color.band.ink.risk"];

describe("the three published schemas (CR-F052-01)", () => {
  it.each([
    ["design-tokens", /2\.2\.0/],
    ["environment-profile", /./],
    ["contrast-report", /1\.2\.0/],
  ])("%s compiles and names its version", (name, version) => {
    expect(() => compile(schema(name))).not.toThrow();
    expect(String(schema(name).title)).toMatch(version);
  });
});

describe("token overrides in a profile (B)", () => {
  const profileWith = (name: string, value: string): Json => {
    const profile = readJson("tests/fixtures/environment-profiles/simulated.json");
    profile.shell = { ...(profile.shell as Json), theme: { light: { [name]: value } } };
    return profile;
  };
  const check = compile(schema("environment-profile"));

  it("refuses a text size: font.size.body, even at the package's own value", () => {
    expect(check(profileWith("font.family", "Segoe UI")), "the profile without the fault is accepted").toBe(true);
    for (const value of ["14px", "12px"]) expect(check(profileWith("font.size.body", value)), value).toBe(false);
  });

  it.each(NEW_COLOURS)("accepts %s as a hex colour and nothing that could carry CSS", (name) => {
    expect(check(profileWith(name, "#123456")), JSON.stringify(check.errors)).toBe(true);
    for (const value of ["url(x)", "#123456;", "#123456}"]) expect(check(profileWith(name, value)), value).toBe(false);
  });
});

describe("contrast report 1.2.0 (C)", () => {
  // Named apart: the secret scan reads a text literal given to a field ending "Token" as a hard-coded secret.
  const primaryColour = "color.brand.primary";
  const report = (): Json => ({
    generatedFrom: { tokenSetVersion: "2.2.0", schemaVersion: "1.2.0", profileId: null },
    rows: [{ set: "contrast", density: "compact", foreground: "color.text", background: "color.surface", kind: "text", ratio: 21, required: 7, passes: true, usedBy: ["UI-07"] }],
    notChecked: [{ foreground: "color.sidebar.current.bar", background: "color.sidebar.background", set: "contrast", reason: "not-drawn", note: "The bar lies on the current item." }],
    buttonBackgroundToken: primaryColour,
    allPass: true,
  });
  const check = compile(schema("contrast-report"));

  it("accepts a 7 to 1 row and a list of pairs not checked", () => {
    expect(check(report()), JSON.stringify(check.errors)).toBe(true);
  });

  it("requires the list of pairs not checked", () => {
    const withoutList = report();
    delete withoutList.notChecked;
    expect(check(withoutList)).toBe(false);
  });

  it("refuses an undeclared property, in the report and in a pair not checked", () => {
    expect(check({ ...report(), extra: 1 })).toBe(false);
    const planted = report();
    (planted.notChecked as Json[])[0].extra = 1;
    expect(check(planted)).toBe(false);
  });
});

describe("design token document 2.2.0 (A)", () => {
  const check = compile(schema("design-tokens"));

  it("validates the document the package writes", () => {
    expect(check(buildTokenDocument()), JSON.stringify(check.errors?.slice(0, 3))).toBe(true);
    expect(buildTokenDocument().tokenSetVersion).toBe("2.2.0");
  });

  it("refuses an undeclared property", () => {
    expect(check({ ...buildTokenDocument(), extra: 1 })).toBe(false);
  });
});
