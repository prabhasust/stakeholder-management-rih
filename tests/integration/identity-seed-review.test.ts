// T112 (FR-033, FR-026; threat T-30): a seed under data/synthetic/seeds/ is used only when a person has recorded an approved
// review of exactly that seed. The folder and the log are temporary copies here, so the real approvals are never touched.
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { canonicalJson } from "../../data/synthetic/canonical-json";
import { seedFileText } from "../../data/synthetic/directory/generate-directory";
import { createIdentityMockServer } from "../../mocks/identity/identity-mock-server";
import { loadMockSeed } from "../../mocks/shared/seed-loader";
import { LocalVaultStandIn } from "../../connectors/shared/secret-store";
import { MockRunManager } from "../../mocks/shared/run-manager";
import { createLocalCertificate } from "../../scripts/create-local-certificate";
import { BACKEND_AUDIENCE, BACKEND_SCOPE, CONNECTOR_CLIENT_ID, CONNECTOR_CREDENTIAL_NAME, POST_LOGOUT_URI, REDIRECT_URI, WEB_CLIENT_ID } from "../helpers/identity-mock-harness";
import { buildWithLog, identitySeedOf, temporaryFolder } from "../helpers/directory-build";

const sha256 = (text: string | Buffer) => createHash("sha256").update(text).digest("hex");

/** A temporary seeds folder holding the real identity seed, with its log, as the generator would leave them. */
function workspace() {
  const folder = temporaryFolder();
  const seedsFolder = join(folder, "seeds");
  const reviewFolder = join(folder, "approvals");
  mkdirSync(seedsFolder);
  mkdirSync(reviewFolder);
  const logPath = join(folder, "generation-log.json");
  const seedPath = join(seedsFolder, "sys-001.json");
  const options = { logPath, reviewFolder };

  const first = buildWithLog(options);
  writeFileSync(seedPath, seedFileText(identitySeedOf(first)));
  const recordPath = join(reviewFolder, "directory-review-GEN-001.yaml");
  const seedSha256 = sha256(readFileSync(seedPath));

  /** Writes the record, then lets the generator read it into the log, as `npm run generate` does. */
  const record = (text: string) => {
    writeFileSync(recordPath, text);
    writeFileSync(logPath, `${canonicalJson(buildWithLog(options).directory.log)}\n`);
  };
  writeFileSync(logPath, `${canonicalJson(first.directory.log)}\n`);
  const checks = { seedsFolder, logPath };
  return { checks, seedPath, recordPath, seedSha256, record, logPath };
}

const startMock = (seedPath: string, checks: { seedsFolder: string; logPath: string }) => {
  const { certificatePath, keyPath } = createLocalCertificate();
  return createIdentityMockServer({
    manager: new MockRunManager(),
    tls: { cert: readFileSync(certificatePath), key: readFileSync(keyPath) },
    seedPath, seedChecks: checks,
    webClientId: WEB_CLIENT_ID, backendAudience: BACKEND_AUDIENCE, backendScope: BACKEND_SCOPE,
    redirectUris: [REDIRECT_URI], postLogoutRedirectUris: [POST_LOGOUT_URI], sessionTimeoutMinutes: 30,
    connectorClientId: CONNECTOR_CLIENT_ID, connectorCredentialName: CONNECTOR_CREDENTIAL_NAME,
    secrets: new LocalVaultStandIn({ [CONNECTOR_CREDENTIAL_NAME]: "test-only-value" }),
  });
};

describe("identity seed review record", () => {
  it("refuses a seed with no review record, with a plain message", () => {
    const space = workspace();
    expect(() => startMock(space.seedPath, space.checks)).toThrow(/review/);
    expect(() => loadMockSeed("sys-001", space.checks)).toThrow(/review/);
  });

  it("refuses a seed whose record is pending or rejected", () => {
    const space = workspace();
    space.record(`generationId: GEN-001\noutcome: pending\nseedSha256: ${space.seedSha256}\n`);
    expect(() => startMock(space.seedPath, space.checks)).toThrow(/not approved/);
    space.record(`generationId: GEN-001\noutcome: rejected\nseedSha256: ${space.seedSha256}\n`);
    expect(() => startMock(space.seedPath, space.checks)).toThrow(/not approved/);
    expect(() => loadMockSeed("sys-001", space.checks)).toThrow(/not approved/);
    // Each workspace builds the pack again, and F-024's 700 items made the default five seconds too tight.
  }, 60_000);

  it("refuses a seed when the record has changed since the log was written", () => {
    const space = workspace();
    const approved = `generationId: GEN-001\noutcome: approved\nseedSha256: ${space.seedSha256}\n`;
    space.record(approved);
    writeFileSync(space.recordPath, `${approved}outcome: approved\n`);
    expect(() => startMock(space.seedPath, space.checks)).toThrow(/changed/);
  });

  it("refuses a seed that is not the one the record reviewed", () => {
    const space = workspace();
    space.record(`generationId: GEN-001\noutcome: approved\nseedSha256: ${"0".repeat(64)}\n`);
    expect(() => startMock(space.seedPath, space.checks)).toThrow(/not the seed/);
    // And a seed edited after its review is refused for the same reason.
    const other = workspace();
    other.record(`generationId: GEN-001\noutcome: approved\nseedSha256: ${other.seedSha256}\n`);
    writeFileSync(other.seedPath, `${readFileSync(other.seedPath, "utf8").trimEnd()}\n\n`);
    expect(() => startMock(other.seedPath, other.checks)).toThrow(/not the seed/);
  }, 60_000);

  it("loads a seed with an approved record and matching hashes", () => {
    const space = workspace();
    space.record(`generationId: GEN-001\noutcome: approved\nseedSha256: ${space.seedSha256}\n`);
    expect(() => startMock(space.seedPath, space.checks)).not.toThrow();
    expect(loadMockSeed("sys-001", space.checks).seedName).toBe("sys-001");
  });

  it("is turned off by no caller other than the generator's own tests", () => {
    const callers: string[] = [];
    const walk = (folder: string) => {
      for (const name of readdirSync(folder)) {
        if ([".git", ".sdd", ".local", "node_modules", "dist"].includes(name)) continue;
        const path = join(folder, name);
        if (statSync(path).isDirectory()) walk(path);
        else if (/\.(ts|tsx|js|mjs|cjs|json|yaml|yml)$/.test(name) && /reviewCheck\s*:\s*["']off["']/.test(readFileSync(path, "utf8"))) callers.push(path);
      }
    };
    walk(".");
    expect(callers.filter((path) => path !== "tests/integration/identity-seed-review.test.ts")).toEqual(["tests/unit/directory-generator-load.test.ts"]);
  });
});
