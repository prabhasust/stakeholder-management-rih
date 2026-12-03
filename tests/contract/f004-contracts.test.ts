// FR-005, FR-020, FR-021, FR-024, FR-031, FR-033, SIM-MCK-01, SIM-MCK-13, SIM-CON-03: the six F-004 contract files.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  compileJsonSchema,
  compileOpenApiSchema,
  F010_CONTRACT_FOLDER,
  listOperations,
  loadOpenApi,
  resolveRef,
  type OpenApiDocument,
} from "../helpers/contract-validator";
import { buildMiniIdentitySeed } from "../helpers/mini-identity-seed";

const readFixture = (name: string) =>
  JSON.parse(readFileSync(`tests/fixtures/environment-profiles/${name}.json`, "utf8")) as Record<string, unknown>;

/** Letters only, because the name pattern allows no digits: aa, ab, ac ... as capitalised words. */
function inventedName(index: number): string {
  const letters = "abcdefghijklmnopqrstuvwxyz";
  return `Zq${letters[Math.floor(index / 26)]}${letters[index % 26]}`;
}

const names = (count: number) => Array.from({ length: count }, (_, index) => inventedName(index));

describe("F-004 JSON Schema contracts", () => {
  it("F-004 contracts: every JSON Schema file compiles in strict mode", () => {
    for (const file of [
      "environment-profile.schema.json",
      "identity-seed.schema.json",
      "identity-answer-key.schema.json",
      "invented-names.schema.json",
    ]) {
      expect(() => compileJsonSchema(file), file).not.toThrow();
    }
  });

  it("F-004 contracts: the environment profile accepts both fixtures and refuses an undeclared property", () => {
    // F-010 raised the profile to 1.1.0 (ADR-F010-02), so the fixtures are checked against the 1.1.0 schema.
    const validate = compileJsonSchema("environment-profile.schema.json", F010_CONTRACT_FOLDER);
    expect(validate(readFixture("simulated"))).toBe(true);
    expect(validate(readFixture("sandbox"))).toBe(true);
    expect(validate({ ...readFixture("simulated"), extra: true })).toBe(false);
  });

  it("F-004 contracts: the identity seed accepts the mini seed and refuses an undeclared property", () => {
    const validate = compileJsonSchema("identity-seed.schema.json");
    const seed = buildMiniIdentitySeed();
    expect(validate(seed)).toBe(true);
    expect(validate({ ...seed, extra: true })).toBe(false);
    expect(validate({ ...seed, records: [{ ...seed.records[0], extra: true }] })).toBe(false);
  });

  it("F-004 contracts: the answer key accepts a sample and refuses an undeclared property", () => {
    const validate = compileJsonSchema("identity-answer-key.schema.json");
    const key = {
      packId: "srih-f003-synthetic-pack",
      packVersion: "1.1.0",
      seedName: "sys-001",
      entries: [
        {
          itemId: "DIR-USER-001",
          accountKind: "hub_user_active",
          expectedOutcome: "signed_in",
          seededBackends: ["SYS-001"],
          connectorTests: [{ testId: "IT-102-sign-in", expectedResult: "Signs in and sees own groups" }],
        },
      ],
    };
    expect(validate(key)).toBe(true);
    expect(validate({ ...key, extra: true })).toBe(false);
    // Schema 1.1.0 (G02 decision, F-010 convergence feedback 1): a hub user whose groups grant no sign-in role (the
    // board reader) is "not_allowed". A hub user expected "not_signed_in" still contradicts its kind.
    expect(validate({ ...key, entries: [{ ...key.entries[0], expectedOutcome: "not_allowed" }] })).toBe(true);
    expect(validate({ ...key, entries: [{ ...key.entries[0], expectedOutcome: "not_signed_in" }] })).toBe(false);
  });

  it("F-004 contracts: the invented-names list accepts 70 of each kind and refuses 69", () => {
    const validate = compileJsonSchema("invented-names.schema.json");
    const list = {
      listVersion: "1.0.0",
      suppliedByRole: "synthetic-data-maintainer",
      suppliedOn: "2026-12-01",
      givenNames: names(70),
      familyNames: names(70).map((name) => `${name}x`),
    };
    expect(validate(list)).toBe(true);
    expect(validate({ ...list, extra: true })).toBe(false);
    expect(validate({ ...list, givenNames: names(69) })).toBe(false);
  });
});

describe("F-004 OpenAPI contracts", () => {
  const bff = loadOpenApi("bff-auth.openapi.yaml");
  const identityMock = loadOpenApi("identity-mock.openapi.yaml");

  it("F-004 contracts: both OpenAPI files parse as version 3.1", () => {
    expect(bff.openapi).toBe("3.1.0");
    expect(identityMock.openapi).toBe("3.1.0");
  });

  it("F-004 contracts: a valid backend body is accepted and the same body with one extra property is refused", () => {
    const user = {
      objectId: "0e5a1000-0000-5000-8000-000000000101",
      tenantId: "0e5a1000-0000-5000-8000-000000000001",
      displayName: "Test User 01",
      userPrincipalName: "test.user01@evo-sim.example",
      groupIds: ["0e5a1000-0000-5000-8000-0000000000c1"],
      hubGroupIds: ["0e5a1000-0000-5000-8000-0000000000c1"],
      simulated: true,
    };
    const validateUser = compileOpenApiSchema(bff, "SignedInUser");
    expect(validateUser(user)).toBe(true);
    expect(validateUser({ ...user, email: "x@evo-sim.example" })).toBe(false);

    const problem = {
      type: "urn:srih:problem:not_signed_in",
      title: "You are not signed in",
      status: 401,
      requestId: "3f2b8c1e-5d4a-4b6f-9a7c-1e2d3c4b5a69",
    };
    const validateProblem = compileOpenApiSchema(bff, "Problem");
    expect(validateProblem(problem)).toBe(true);
    expect(validateProblem({ ...problem, stack: "at line 1" })).toBe(false);
  });

  it("F-004 contracts: a valid identity-mock body is accepted and the same body with one extra property is refused", () => {
    const page = {
      "@odata.context": "https://127.0.0.1:4011/runs/default/graph/v1.0/$metadata#users",
      value: [{ id: "0e5a1000-0000-5000-8000-000000000101", displayName: "Test User 01" }],
    };
    const validate = compileOpenApiSchema(identityMock, "UserPage");
    expect(validate(page)).toBe(true);
    expect(validate({ ...page, extra: 1 })).toBe(false);
    expect(validate({ ...page, value: [{ id: "0e5a1000-0000-5000-8000-000000000101", nickname: "x" }] })).toBe(false);
  });

  it("F-004 contracts: every /api operation declares 401, 403, 429 and X-Request-Id", () => {
    const apiOperations = listOperations(bff).filter(({ path }) => path.startsWith("/api/"));
    expect(apiOperations.length).toBeGreaterThan(0);
    for (const { path, operation } of apiOperations) {
      for (const status of ["401", "403", "429"]) {
        const response = resolveRef(bff, operation.responses[status]);
        expect(response, `${path} ${status}`).toBeDefined();
        expect(response.headers?.["X-Request-Id"], `${path} ${status} X-Request-Id`).toBeDefined();
      }
    }
  });

  it("F-004 contracts: the /health operations declare security: []", () => {
    const health = listOperations(bff).filter(({ path }) => path.startsWith("/health/"));
    expect(health.map(({ path }) => path).sort()).toEqual(["/health/live", "/health/ready"]);
    for (const { path, operation } of health) {
      expect(operation.security, path).toEqual([]);
    }
  });

  it("F-004 contracts: every identity-mock operation declares an error body", () => {
    for (const { path, method, operation } of listOperations(identityMock)) {
      const errorBodies = Object.entries(operation.responses)
        .filter(([status]) => Number(status) >= 400)
        .map(([, response]) => resolveRef<{ content?: Record<string, unknown> }>(identityMock as OpenApiDocument, response))
        .filter((response) => response.content !== undefined);
      expect(errorBodies.length, `${method} ${path}`).toBeGreaterThan(0);
    }
  });
});
