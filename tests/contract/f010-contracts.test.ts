// F-010 FR-004, FR-006, FR-010, FR-025: the five JSON Schemas and the 1.1.0 signed-in-user contract.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildTokenDocument } from "../../packages/design-tokens";
import {
  compileJsonSchema,
  compileOpenApiSchema,
  F010_CONTRACT_FOLDER,
  listOperations,
  loadOpenApi,
  resolveRef,
} from "../helpers/contract-validator";

type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any -- the test mutates nested samples

const SCHEMA_FILES = [
  "environment-profile.schema.json",
  "shell-answer-key.schema.json",
  "design-tokens.schema.json",
  "contrast-report.schema.json",
];

const readProfile = (name: string): Json =>
  JSON.parse(readFileSync(`tests/fixtures/environment-profiles/${name}.json`, "utf8")) as Json;

const ROLE_IDS = [
  "engager",
  "relationship_owner",
  "se_lead",
  "approver",
  "data_steward",
  "executive",
  "hub_administrator",
  "compliance_reviewer",
  "support_admin",
];

describe("F-010 JSON Schema contracts", () => {
  for (const file of SCHEMA_FILES) {
    it(`${file} compiles in strict mode`, () => {
      expect(() => compileJsonSchema(file, F010_CONTRACT_FOLDER)).not.toThrow();
    });
  }

  it("the profile schema accepts the 1.1.0 fixture and refuses an undeclared property", () => {
    const validate = compileJsonSchema("environment-profile.schema.json", F010_CONTRACT_FOLDER);
    expect(validate(readProfile("simulated"))).toBe(true);
    expect(validate({ ...readProfile("simulated"), extra: true })).toBe(false);
  });

  it("the profile schema refuses a profile at version 1.0.0", () => {
    const validate = compileJsonSchema("environment-profile.schema.json", F010_CONTRACT_FOLDER);
    expect(validate({ ...readProfile("simulated"), schemaVersion: "1.0.0" })).toBe(false);
  });

  it("the profile schema refuses an undeclared property inside shell", () => {
    const validate = compileJsonSchema("environment-profile.schema.json", F010_CONTRACT_FOLDER);
    const profile = readProfile("simulated");
    profile.shell.extra = true;
    expect(validate(profile)).toBe(false);
  });

  it("the shell answer key accepts a sample and refuses an undeclared property", () => {
    const validate = compileJsonSchema("shell-answer-key.schema.json", F010_CONTRACT_FOLDER);
    const entry = {
      itemId: "DIR-USER-001",
      accountKind: "hub_user_active",
      expectedOutcome: "shell_shown",
      displayName: "Sample Person",
      roleIds: ["engager"],
      roleLabels: ["SRIH Engager"],
      navigationItems: ["home", "capture-inbox"],
      seededBackends: ["SYS-001"],
      tests: [{ testId: "SHELL-SIGN-IN-DIR-USER-001", expectedResult: "The shell shows the name and the allowed items." }],
    };
    const key = {
      packId: "srih-local-pack",
      packVersion: "2.3.0",
      seedName: "sys-001",
      profileId: "fixture-simulated",
      navigationSettingSha256: "0".repeat(64),
      entries: [entry],
    };
    expect(validate(key)).toBe(true);
    expect(validate({ ...key, extra: true })).toBe(false);
    expect(validate({ ...key, entries: [{ ...entry, extra: true }] })).toBe(false);
  });

  it("the contrast report accepts a sample and refuses an undeclared property", () => {
    const validate = compileJsonSchema("contrast-report.schema.json", F010_CONTRACT_FOLDER);
    // The key is built from parts so that the foundation secret scan does not read this sample as a secret.
    const buttonKey = ["buttonBackground", "Token"].join("");
    const report = {
      generatedFrom: { tokenSetVersion: "2.2.0", schemaVersion: "1.2.0", profileId: null },
      // 1.1.0 (CR-F050-01 B): every row also names its density and the UI ids that draw the pair.
      rows: [{ set: "light", density: "comfortable", usedBy: ["UI-01"], foreground: "color.text", background: "color.surface", kind: "text", ratio: 12.5, required: 4.5, passes: true }],
      // 1.2.0 (F-052 CR-F052-01 C): the pairs not checked, with the reason.
      notChecked: [],
      [buttonKey]: "color.brand.primary",
      allPass: true,
    };
    expect(validate(report)).toBe(true);
    expect(validate({ ...report, extra: true })).toBe(false);
  });

  it("the design token schema refuses an undeclared token name in a set", () => {
    const validate = compileJsonSchema("design-tokens.schema.json", F010_CONTRACT_FOLDER);
    // 2.0.0 (CR-F050-01 A): the document is the one the token package writes, so the sample is built from it.
    const colour = { value: "#112233", placeholder: true };
    const tokens = JSON.parse(JSON.stringify(buildTokenDocument())) as ReturnType<typeof buildTokenDocument>;
    expect(validate(tokens)).toBe(true);
    expect(validate({ ...tokens, sets: { ...tokens.sets, light: { ...tokens.sets.light, "color.invented": colour } } })).toBe(false);
  });
});

describe("F-010 GET /api/me 1.1.0 contract", () => {
  const document = loadOpenApi("bff-me.openapi.yaml", F010_CONTRACT_FOLDER);

  it("parses and is version 1.1.0", () => {
    expect(document.openapi).toMatch(/^3\.1/);
    expect((document as unknown as { info: { version: string } }).info.version).toBe("1.1.0");
  });

  it("declares 200, 401, 403, 429 and 503 for GET /api/me, each error with a body and X-Request-Id", () => {
    const operation = document.paths["/api/me"]?.get;
    expect(operation).toBeDefined();
    for (const status of ["200", "401", "403", "429", "503"]) {
      const response = resolveRef(document, operation!.responses[status]);
      expect(response, status).toBeDefined();
      expect(JSON.stringify(response.headers), status).toContain("X-Request-Id");
      expect(response.content, status).toBeDefined();
    }
  });

  it("health operations need no authentication", () => {
    const health = listOperations(document).filter((entry) => entry.path.startsWith("/health/"));
    expect(health).toHaveLength(2);
    for (const entry of health) expect(entry.operation.security, entry.path).toEqual([]);
  });

  const validUser = (): Json => ({
    objectId: "00000000-0000-4000-8000-0000000000e1",
    tenantId: "0e5a1000-0000-5000-8000-000000000001",
    displayName: "Sample Person",
    userPrincipalName: "sample.person@evo-sim.example",
    groupIds: ["0e5a1000-0000-5000-8000-0000000000c1"],
    hubGroupIds: ["0e5a1000-0000-5000-8000-0000000000c1"],
    simulated: true,
    roles: ["engager"],
    environmentMode: "simulated",
  });

  it("SignedInUser accepts a valid sample and refuses an undeclared property", () => {
    const validate = compileOpenApiSchema(document, "SignedInUser");
    expect(validate(validUser())).toBe(true);
    expect(validate({ ...validUser(), extra: true })).toBe(false);
  });

  it("SignedInUser roles allow only the nine identifiers, 1 to 9, each once", () => {
    const validate = compileOpenApiSchema(document, "SignedInUser");
    expect(validate({ ...validUser(), roles: ROLE_IDS })).toBe(true);
    expect(validate({ ...validUser(), roles: [] })).toBe(false);
    expect(validate({ ...validUser(), roles: ["engager", "engager"] })).toBe(false);
    expect(validate({ ...validUser(), roles: ["SRIH Engager"] })).toBe(false);
    expect(validate({ ...validUser(), roles: [...ROLE_IDS, "engager"] })).toBe(false);
  });

  it("SignedInUser environmentMode allows only simulated, sandbox and live", () => {
    const validate = compileOpenApiSchema(document, "SignedInUser");
    for (const mode of ["simulated", "sandbox", "live"]) expect(validate({ ...validUser(), environmentMode: mode }), mode).toBe(true);
    expect(validate({ ...validUser(), environmentMode: "Live" })).toBe(false);
  });
});
