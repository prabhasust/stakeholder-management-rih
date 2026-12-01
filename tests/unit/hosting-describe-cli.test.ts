// TS-31 TS-44 TS-22 FR-012 FR-017 D-20 PD-10 NFR-AVL-04 NFR-AVL-12: the command contract of the describe step (contracts/commands.md section 2).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { JsonObject, JsonValue, loadArtefacts, loadFixture, loadReferences, removeAt, setAt } from "../fixtures/f011/build-profile";
import { describeCase, fakeToolchain, printed, readParameters, wroteNothing } from "../fixtures/f011/describe-helpers";
import { newTempFolder, runScript, writeTempJson } from "../fixtures/f011/run-cli";

const references = (change: (refs: JsonObject) => JsonObject) => change(loadReferences("ust-internal"));

describe("TS-44 FR-012 the describe step refuses what it cannot describe, and writes nothing", () => {
  it("a profile that is not accepted stops with exit 1 and the check output", () => {
    const run = describeCase({ profile: removeAt(loadFixture("ust-internal"), "/kind"), target: "SIM-DEV" });
    expect(run.outcome.exitCode).toBe(1);
    expect(printed(run)).toContain("PROFILE CHECK: refused");
    expect(wroteNothing(run)).toBe(true);
  });

  it("a profile with a placeholder is not described", () => {
    const run = describeCase({ profile: setAt(loadFixture("ust-internal"), "/mockHub/tags/owner", "<supply: owner role or team>"), target: "SIM-DEV" });
    expect(run.outcome.exitCode).toBe(1);
    expect(printed(run)).toContain("PROFILE CHECK: not-ready-to-deploy");
  });

  it("a reference with no value names the reference, never a value", () => {
    const run = describeCase({ target: "SIM-DEV", references: references((refs) => removeAt(refs, "/values/sim-dev-readers")) });
    expect(run.outcome.exitCode).toBe(1);
    expect(printed(run)).toContain("sim-dev-readers");
    expect(printed(run)).not.toContain("00000000-0000-0000-0000");
    expect(wroteNothing(run)).toBe(true);
  });

  it("a references file that does not match its schema is refused", () => {
    const run = describeCase({ target: "SIM-DEV", references: references((refs) => setAt(refs, "/surprise", "x")) });
    expect(run.outcome.exitCode).toBe(1);
    expect(wroteNothing(run)).toBe(true);
  });

  it("an artefacts file that does not match its schema is refused", () => {
    const run = describeCase({ target: "SIM-DEV", artefacts: { webApp: "x" } });
    expect(run.outcome.exitCode).toBe(1);
    expect(wroteNothing(run)).toBe(true);
  });

  it("an unknown target is refused", () => {
    const run = describeCase({ target: "SIM-NOPE" });
    expect(run.outcome.exitCode).toBe(1);
    expect(wroteNothing(run)).toBe(true);
  });

  it("an importedCertificates entry that names no environment is refused", () => {
    const run = describeCase({ target: "SIM-DEV", references: references((refs) => setAt(refs, "/importedCertificates", ["SIM-NOPE"])) });
    expect(run.outcome.exitCode).toBe(1);
    expect(wroteNothing(run)).toBe(true);
  });

  it("a componentPrincipals key that is no served component identity is refused for the hub", () => {
    const run = describeCase({
      target: "mock-hub",
      references: references((refs) => setAt(refs, "/componentPrincipals/id-stranger", "00000000-0000-0000-0000-000000000999")),
    });
    expect(run.outcome.exitCode).toBe(1);
    expect(wroteNothing(run)).toBe(true);
  });
});

describe("TS-44 PD-10 the entry point comes in a second pass, after the certificate is imported", () => {
  it("without importedCertificates: no entry point, and the pending line", () => {
    const run = describeCase({ target: "SIM-DEV" });
    expect(readParameters(run).entryPointEnabled).toBe(false);
    expect(run.outcome.lines).toContain("CERTIFICATE PENDING: SIM-DEV");
  });

  it("with SIM-DEV listed: the entry point is on, and no pending line for it", () => {
    const run = describeCase({ target: "SIM-DEV", references: references((refs) => setAt(refs, "/importedCertificates", ["SIM-DEV"])) });
    expect(readParameters(run).entryPointEnabled).toBe(true);
    expect(printed(run)).not.toContain("CERTIFICATE PENDING: SIM-DEV");
  });

  it("another environment's listing does not turn it on", () => {
    const run = describeCase({ target: "SIM-DEV", references: references((refs) => setAt(refs, "/importedCertificates", ["SIM-INT"])) });
    expect(readParameters(run).entryPointEnabled).toBe(false);
  });
});

describe("TS-44 the two-pass mock hub", () => {
  it("prints GRANT PENDING and APPROVAL PENDING for what is not there yet, and is not refused", () => {
    let refs = removeAt(loadReferences("ust-internal"), "/componentPrincipals/id-bff-srih-sim-int");
    refs = removeAt(refs, "/mockHubConnections/SIM-DEMO");
    const run = describeCase({ target: "mock-hub", references: refs });
    expect(run.outcome.exitCode).toBe(0);
    expect(run.outcome.lines).toContain("GRANT PENDING: id-bff-srih-sim-int");
    expect(run.outcome.lines).toContain("APPROVAL PENDING: SIM-DEMO");
    const parameters = readParameters(run);
    expect(Object.keys(parameters.componentPrincipals as object)).not.toContain("id-bff-srih-sim-int");
    expect(Object.keys(parameters.mockHubConnections as object)).toEqual(["SIM-DEV", "SIM-INT"]);
  });

  it("with every value there are no pending lines and nine grants", () => {
    const run = describeCase({ target: "mock-hub" });
    expect(run.outcome.lines.filter((line) => line.includes("PENDING"))).toEqual([]);
    expect(Object.keys(readParameters(run).componentPrincipals as object)).toHaveLength(9);
    expect(run.outcome.lines.at(-1)).toMatch(/^HOSTING DESCRIPTION WRITTEN: /);
  });

  it("describes the hub from infra/mock-hub.bicep and an environment from infra/environment.bicep", () => {
    const toolchain = fakeToolchain();
    describeCase({ target: "mock-hub", toolchain });
    describeCase({ target: "SIM-DEV", toolchain });
    expect(toolchain.compiled).toEqual(["infra/mock-hub.bicep", "infra/environment.bicep"]);
  });
});

describe("TS-31 FR-017 D-20 recovery: the same template, only the region and three names change", () => {
  const primary = describeCase({ target: "SIM-DEV", toolchain: fakeToolchain() });
  const recovery = describeCase({ target: "SIM-DEV", recovery: true, toolchain: fakeToolchain() });
  const before = readParameters(primary);
  const after = readParameters(recovery);

  it("uses the same template, byte for byte", () => {
    expect(readFileSync(join(recovery.outFolder, "template.json"), "utf8")).toBe(readFileSync(join(primary.outFolder, "template.json"), "utf8"));
  });

  it("changes the region, the three recovery names and the recovery flag, and nothing else", () => {
    const differences: string[] = [];
    const compare = (left: JsonValue, right: JsonValue, path: string) => {
      if (left !== null && typeof left === "object" && right !== null && typeof right === "object") {
        for (const key of new Set([...Object.keys(left), ...Object.keys(right)])) {
          compare((left as JsonObject)[key], (right as JsonObject)[key], `${path}/${key}`);
        }
      } else if (JSON.stringify(left) !== JSON.stringify(right)) {
        differences.push(path);
      }
    };
    compare(before as JsonValue, after as JsonValue, "");
    expect(differences.sort()).toEqual(
      [
        "/environment/primaryRegion",
        "/environment/resourceNames/resourceGroup",
        "/environment/resourceNames/keyVault",
        "/environment/resourceNames/containerRegistry",
        "/recovery",
      ].sort(),
    );
    expect(after.recovery).toBe(true);
  });

  it("holds the recovery region and recovery names from the profile", () => {
    const environment = after.environment as JsonObject;
    expect(environment.primaryRegion).toBe("australiasoutheast");
    expect(environment.resourceNames).toMatchObject({ resourceGroup: "rg-srih-sim-dev-rec", keyVault: "kv-srih-sim-dev-rec", containerRegistry: "crsrihsimdevrec" });
  });

  it("prints CERTIFICATE PENDING again, even when the primary's certificate was imported", () => {
    const run = describeCase({ target: "SIM-DEV", recovery: true, references: references((refs) => setAt(refs, "/importedCertificates", ["SIM-DEV"])) });
    expect(run.outcome.lines).toContain("CERTIFICATE PENDING: SIM-DEV");
    expect(readParameters(run).entryPointEnabled).toBe(false);
  });

  it("holds no secret and no certificate", () => {
    // Built from parts, so that no file holds a secret-shaped text.
    const secretShapes = new RegExp(["BEGIN", "PRIVATE KEY", "AccountKey", "Pass" + "word="].join("|"), "i");
    expect(JSON.stringify(after)).not.toMatch(secretShapes);
  });
});

describe("FR-023 the Bicep CLI", () => {
  it("exits 3 and names the pinned version when the CLI is missing", () => {
    const run = describeCase({ target: "SIM-DEV", toolchain: fakeToolchain(null) });
    expect(run.outcome.exitCode).toBe(3);
    expect(printed(run)).toContain("0.37.4");
    expect(printed(run)).toContain("infra/tooling.json");
    expect(wroteNothing(run)).toBe(true);
  });

  it("exits 3 when the CLI is not the pinned version", () => {
    expect(describeCase({ target: "SIM-DEV", toolchain: fakeToolchain("0.30.0") }).outcome.exitCode).toBe(3);
  });

  it("the command exits 3 when there is no bicep on the path", () => {
    const folder = newTempFolder("f011-nobicep-");
    const out = runScript("scripts/hosting/describe-hosting.ts", [
      "--profile", writeTempJson(loadFixture("ust-internal")),
      "--target", "SIM-DEV",
      "--references", writeTempJson(loadReferences("ust-internal")),
      "--artefacts", writeTempJson(loadArtefacts()),
      "--out", join(folder, "out"),
    ], { PATH: "" });
    expect(out.status).toBe(3);
  });

  it("the command exits 64 with a usage line when an option is missing", () => {
    const out = runScript("scripts/hosting/describe-hosting.ts", ["--target", "SIM-DEV"]);
    expect(out.status).toBe(64);
    expect(out.stderr).toMatch(/usage/i);
  });

  it("the last line of a successful run is HOSTING DESCRIPTION WRITTEN with the folder", () => {
    const run = describeCase({ target: "SIM-DEV" });
    expect(run.outcome.lines.at(-1)).toBe(`HOSTING DESCRIPTION WRITTEN: ${run.outFolder}`);
  });
});
