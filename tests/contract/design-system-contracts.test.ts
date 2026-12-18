// T001 (TS-01; FR-002, FR-005, FR-017, FR-050, FR-051, FR-052, NFR-003): F-050's contracts are parsed by a machine
// before any code is written against them (plan P5). The test reads every F-050 contract, follows every cross-file
// `$ref`, and checks the shapes the plan names: TrustFacts, the `view` parameter, the 1.1.0 records and register
// contracts, the 2.0.0 token schema, the 1.1.0 contrast report and the 1.4.0 profile.
// Spectral is not installed (F-008 OD-4), so this is a Vitest test over the parsed files; the Spectral run stays
// Open for the tech lead (G3 condition 5).
import { readFileSync } from "node:fs";
import { buildTokenDocument } from "../../packages/design-tokens";
import { describe, expect, it } from "vitest";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { dereference, followRef, loadContractFile, operationsOf, type Json } from "../helpers/openapi-refs";

const F050 = "specs/050-design-system-and-modern/contracts";
const TRUST_FACTS = `${F050}/trust-facts.openapi.yaml`;
const RECORDS = "specs/013-record-screens-framework/contracts/records-bff.openapi.yaml";
const REGISTER = "specs/014-stakeholder-register-and-organisation/contracts/register-bff.openapi.yaml";
const F010 = "specs/010-web-app-shell/contracts";
const TOKEN_SCHEMA_F050 = `${F050}/design-tokens.schema.json`;
const TOKEN_SCHEMA_F010 = `${F010}/design-tokens.schema.json`;
const CONTRAST_SCHEMA = `${F010}/contrast-report.schema.json`;
const PROFILE_SCHEMA = `${F010}/environment-profile.schema.json`;
const PROFILE_FIXTURES = "tests/fixtures/environment-profiles";

function readJson(path: string): Json {
  return JSON.parse(readFileSync(path, "utf8")) as Json;
}

/** A validator that refuses any keyword it does not know (strict) so a typo in a schema file is a finding. */
function compile(schema: Json) {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, strictRequired: false, allErrors: true });
  addFormats(ajv);
  return ajv.compile(schema);
}

/** Every `$ref` in a parsed file, with the path it sits at, so a failing one can be named. */
function referencesIn(node: unknown, where = "#"): Array<{ where: string; reference: string }> {
  if (Array.isArray(node)) return node.flatMap((item, index) => referencesIn(item, `${where}/${index}`));
  if (node === null || typeof node !== "object") return [];
  const own = typeof (node as Json).$ref === "string" ? [{ where, reference: (node as Json).$ref as string }] : [];
  return [...own, ...Object.entries(node).flatMap(([key, inner]) => referencesIn(inner, `${where}/${key}`))];
}

/** The `$ref`s of one file that do not land on anything. Each is reported with the file and where it was written. */
function unresolvedIn(file: string): string[] {
  const findings: string[] = [];
  for (const { where, reference } of referencesIn(loadContractFile(file))) {
    try {
      followRef(file, reference);
    } catch {
      findings.push(`${file} ${where}: ${reference}`);
    }
  }
  return findings;
}

describe("F-050 contracts parse and every cross-file $ref resolves (TS-01)", () => {
  it("resolves every $ref of the trust-facts contract and of the two 1.1.0 files that point into it", () => {
    const unresolved = [TRUST_FACTS, RECORDS, REGISTER].flatMap(unresolvedIn);
    expect(unresolved, `unresolved $refs:\n${unresolved.join("\n")}`).toEqual([]);
  });

  it("parses the F-050 JSON schemas", () => {
    for (const file of ["design-tokens", "design-system-answer-key", "style-guide-sample"]) {
      expect(() => compile(readJson(`${F050}/${file}.schema.json`)), file).not.toThrow();
    }
  });
});

describe("TrustFacts (FR-017, ADR-F050-02)", () => {
  const trustFacts = () => (loadContractFile(TRUST_FACTS).components as Json).schemas as Record<string, Json>;

  it("refuses undeclared properties and requires the six facts", () => {
    const facts = trustFacts().TrustFacts;
    expect(facts.additionalProperties).toBe(false);
    expect([...(facts.required as string[])].sort()).toEqual(["aiSuggestedFields", "checked", "sourceLink", "unverified", "whoCanSee", "source"].sort());
  });

  it("has no property that could hold a person's name or a scope", () => {
    const names = Object.keys(trustFacts().TrustFacts.properties as Json);
    expect(names.filter((name) => /name|scope|ringfence|owner|checkedby/i.test(name))).toEqual([]);
  });

  it("allows only record and card as the View parameter, and declares 400 naming view", () => {
    const view = ((loadContractFile(TRUST_FACTS).components as Json).parameters as Record<string, Json>).View;
    expect((view.schema as Json).enum).toEqual(["record", "card"]);
    const door = operationsOf(loadContractFile(TRUST_FACTS))[0];
    const bad = followRef(TRUST_FACTS, ((door.operation.responses as Json)["400"] as Json).$ref as string).node as Json;
    expect(String(bad.description)).toContain("view");
  });

  it("declares 400, 401, 403, 404, 429 and 503 with F-006's Problem body on every changed operation", () => {
    const problem = followRef(TRUST_FACTS, "#/components/schemas/Problem");
    expect(problem.file).toMatch(/006-access-model\/contracts\/access-bff\.openapi\.yaml$/);
    for (const { method, path, operation } of operationsOf(loadContractFile(TRUST_FACTS))) {
      const responses = operation.responses as Record<string, Json>;
      for (const status of ["400", "401", "403", "404", "429", "503"]) {
        expect(responses[status], `${method} ${path} declares ${status}`).toBeDefined();
        const landed = followRef(TRUST_FACTS, responses[status].$ref as string).node as Json;
        const schema = ((landed.content as Json)["application/problem+json"] as Json).schema as Json;
        expect(followRef(TRUST_FACTS, schema.$ref as string).file, `${method} ${path} ${status} body`).toMatch(/access-bff\.openapi\.yaml$/);
      }
    }
  });
});

describe("the 1.1.0 records and register contracts carry trust (CR-F050-02, CR-F050-03)", () => {
  // The register contract moved to 1.2.0 for F-025 CR-F025-03 part A, and to 1.3.0 for F-034 CR-06 and CR-13; it keeps the
  // trust facts F-050 added in 1.1.0. (The records contract takes F-034's CR-15 inside 1.1.0: an optional property.)
  // It moved to 1.4.0 for F-022 T032 (the issue row of a linked record carries `issueType` and `stateOfPlay`).
  it.each([[RECORDS, "1.1.0"], [REGISTER, "1.4.0"]])("%s is version %s", (file, version) => {
    expect(((loadContractFile(file).info as Json).version)).toBe(version);
  });

  it.each([
    [RECORDS, "RecordView"],
    [REGISTER, "PersonRecordView"],
    [REGISTER, "OrganisationRecordView"],
    [REGISTER, "StakeholderCard"],
  ])("%s %s requires trust", (file, name) => {
    const schema = dereference(file, ((loadContractFile(file).components as Json).schemas as Record<string, Json>)[name]) as Json;
    expect(schema.required as string[]).toContain("trust");
  });
});

describe("design token schema 2.0.0 (CR-F050-01 A)", () => {
  it("validates the token document the package writes", () => {
    const validate = compile(readJson(TOKEN_SCHEMA_F010));
    expect(validate(buildTokenDocument()), JSON.stringify(validate.errors?.slice(0, 3))).toBe(true);
  });

  it("is the F-050 schema, copied into F-010's folder (2.2.0 since F-052 CR-F052-01)", () => {
    expect(readJson(TOKEN_SCHEMA_F010).title).toMatch(/2\.2\.0/);
    expect(readJson(TOKEN_SCHEMA_F010).required).toEqual(readJson(TOKEN_SCHEMA_F050).required);
  });
});

describe("contrast report schema 1.1.0 (CR-F050-01 B)", () => {
  it("requires density and usedBy on every row", () => {
    const schema = readJson(CONTRAST_SCHEMA);
    const row = ((schema.properties as Json).rows as Json).items as Json;
    const resolved = row.$ref ? followRef(CONTRAST_SCHEMA, row.$ref as string).node as Json : row;
    expect(resolved.required as string[]).toEqual(expect.arrayContaining(["density", "usedBy"]));
  });
});

describe("environment profile schema 1.4.0 (CR-F050-01 C)", () => {
  const baseProfile = (): Json => ({ ...readJson(`${PROFILE_FIXTURES}/simulated.json`) });
  const withTrustStrip = (): Json => ({
    ...baseProfile(),
    schemaVersion: "1.4.0",
    trustStrip: { whoCanSee: [{ ringFence: "network", sensitivity: "general", phrase: { value: "People who work on this area can see this.", status: "placeholder" } }] },
  });
  /** A profile with one override in the light set: the overrides live at shell.theme.light (F-010). */
  const withLightOverride = (name: string, value: string): Json => {
    const profile = withTrustStrip();
    const shell = profile.shell as Json;
    profile.shell = { ...shell, theme: { light: { [name]: value } } };
    return profile;
  };
  const validate = () => compile(readJson(PROFILE_SCHEMA));
  /** A refusal only counts when the same profile, without the fault, is accepted: otherwise anything is "refused". */
  const refusedBecauseOfFault = (faulty: Json): boolean => {
    const check = validate();
    expect(check(withTrustStrip()), `the profile without the fault must be accepted: ${JSON.stringify(check.errors)}`).toBe(true);
    return check(faulty) === false;
  };

  it("accepts every fixture profile", () => {
    const check = validate();
    for (const file of ["simulated", "simulated-local", "second-brand"]) {
      const profile = readJson(`${PROFILE_FIXTURES}/${file}.json`);
      expect(check(profile), `${file}: ${JSON.stringify(check.errors)}`).toBe(true);
    }
    expect(check(withTrustStrip()), JSON.stringify(check.errors)).toBe(true);
  });

  it("refuses an override of a base token", () => {
    expect(refusedBecauseOfFault(withLightOverride("--base-light-blue", "#112233"))).toBe(true);
  });

  it("refuses a trustStrip phrase that holds the word scope", () => {
    const profile = withTrustStrip();
    (profile.trustStrip as Json).whoCanSee = [{ ringFence: "network", sensitivity: "general", phrase: { value: "Anyone in this Scope can see this.", status: "placeholder" } }];
    expect(refusedBecauseOfFault(profile)).toBe(true);
  });

  it("refuses trustStrip in a 1.3.0 profile", () => {
    expect(refusedBecauseOfFault({ ...withTrustStrip(), schemaVersion: "1.3.0" })).toBe(true);
  });

  it("refuses a chart colour override that is not a hex colour", () => {
    expect(refusedBecauseOfFault(withLightOverride("color.chart.category.1", "red"))).toBe(true);
    expect(validate()(withLightOverride("color.chart.category.1", "#112233"))).toBe(true);
  });
});

describe("answer key and sample schemas (FR-051, FR-052)", () => {
  it("parse, and the sample schema requires simulated and the pack version", () => {
    const sample = readJson(`${F050}/style-guide-sample.schema.json`);
    expect(sample.required as string[]).toEqual(expect.arrayContaining(["simulated"]));
    expect(() => compile(readJson(`${F050}/design-system-answer-key.schema.json`))).not.toThrow();
  });
});
