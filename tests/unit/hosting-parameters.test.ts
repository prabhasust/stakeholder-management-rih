// TS-20 TS-21 TS-22 TS-47 FR-001 FR-002 FR-008 SC-002 D-12 NFR-ARC-10 NFR-INT-10: the parameters file holds only the profile's own values.
import { describe, expect, it } from "vitest";
import { JsonValue, loadArtefacts, loadFixture, loadReferences } from "../fixtures/f011/build-profile";
import { describeCase, fakeToolchain, leafValues, readParameters, wroteNothing } from "../fixtures/f011/describe-helpers";

const FIVE_TAGS = ["owner", "environment", "cost-centre", "feature", "core-or-client"];
// Constants the hosting itself sets: the feature tag, the two kinds' tag values, and the identity kind (D-12).
const HOSTING_CONSTANTS: JsonValue[] = ["F-011", "core", "client", "ServicePrincipal", true, false];

describe("TS-20 FR-001 describing SIM-DEV from the UST fixture", () => {
  const run = describeCase({ target: "SIM-DEV" });
  const parameters = readParameters(run);

  it("succeeds and writes the two files", () => {
    expect(run.outcome.exitCode).toBe(0);
  });

  it("every value equals a profile, references or artefacts value, or one of the hosting's own constants", () => {
    const allowed = new Set<JsonValue>([...HOSTING_CONSTANTS]);
    for (const source of [loadFixture("ust-internal"), loadReferences("ust-internal"), loadArtefacts()]) leafValues(source, allowed);
    const strangers = [...leafValues(parameters as JsonValue)].filter((value) => !allowed.has(value));
    expect(strangers).toEqual([]);
  });

  it("holds the five tags, with the feature and the core-or-client values", () => {
    expect(Object.keys(parameters.tags as object)).toEqual(FIVE_TAGS);
    expect(parameters.tags).toMatchObject({ feature: "F-011", "core-or-client": "core", environment: "SIM-DEV" });
  });

  it("resolves the references: the subscription and the tenant are their values, not ref: names", () => {
    const values = loadReferences("ust-internal").values as Record<string, string>;
    expect(parameters.subscriptionId).toBe(values["sim-dev-subscription"]);
    expect(parameters.tenantId).toBe(values["ust-tenant"]);
    expect(JSON.stringify(parameters)).not.toContain("ref:");
  });
});

describe("TS-21 FR-001 FR-002 SC-002 one template for every profile", () => {
  it("the UST and the client fixture use the same template path and the same parameters, apart from the hub link", () => {
    const ustToolchain = fakeToolchain();
    const clientToolchain = fakeToolchain();
    const ust = describeCase({ target: "SIM-DEV", toolchain: ustToolchain });
    const client = describeCase({ fixture: "client", target: "DEV", toolchain: clientToolchain });
    expect(ustToolchain.compiled).toEqual(clientToolchain.compiled);
    const ustNames = Object.keys(readParameters(ust));
    const clientNames = Object.keys(readParameters(client));
    expect(ustNames.filter((name) => !clientNames.includes(name))).toEqual(["mockHubLink"]);
    expect(clientNames.filter((name) => !ustNames.includes(name))).toEqual([]);
  });
});

describe("TS-22 FR-008 AZ-14 a client description holds no mock hub", () => {
  it("has no mockHubLink", () => {
    expect(Object.keys(readParameters(describeCase({ fixture: "client", target: "DEV" })))).not.toContain("mockHubLink");
  });

  it("a UST description has the hub link from the references file", () => {
    expect(readParameters(describeCase({ target: "SIM-INT" })).mockHubLink).toEqual(loadReferences("ust-internal").mockHubLink);
  });

  it("target mock-hub for the client fixture exits 1 and writes nothing", () => {
    const run = describeCase({ fixture: "client", target: "mock-hub", artefacts: loadArtefacts(true) });
    expect(run.outcome.exitCode).toBe(1);
    expect(wroteNothing(run)).toBe(true);
  });
});

describe("TS-47 FR-018 FR-026 D-12 a deploying identity is a service principal", () => {
  it.each(["SIM-DEV", "SIM-INT", "SIM-DEMO", "mock-hub"])("%s is described with deployingIdentityKind ServicePrincipal", (target) => {
    const parameters = readParameters(describeCase({ target }));
    expect(parameters.deployingIdentityKind).toBe("ServicePrincipal");
  });

  it.each(["DEV", "TEST", "UAT", "PROD"])("client %s is described with deployingIdentityKind ServicePrincipal", (target) => {
    expect(readParameters(describeCase({ fixture: "client", target })).deployingIdentityKind).toBe("ServicePrincipal");
  });
});
