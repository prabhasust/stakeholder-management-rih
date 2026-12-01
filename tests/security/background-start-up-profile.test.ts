// T055: start-up refuses a client environment that would run on the mock-token verifier or the simulation rule
// (FR-002, D-Q2, D-A09, SC-008, T-21, TS-39). Nothing may listen after a refusal.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { createConnection } from "node:net";
import { describe, expect, it } from "vitest";
import type { CallerVerifier } from "../../services/background/src/domain/ports/caller-verifier";
import { startBackgroundService, type BackgroundServiceOptions } from "../../services/background/src/main";
import { loadSettings } from "../../services/background/src/settings";
import { createAuditLogDouble, createCon13Double } from "../stand-ins/con-13-and-audit-log-double";
import { createMockTokenCallerVerifier } from "../stand-ins/mock-token-caller-verifier";
import { createTestElevation } from "../stand-ins/test-elevation";
import { createTestHubUserList } from "../stand-ins/test-hub-user-list";

function optionsWith(verifier: CallerVerifier, env: Record<string, string | undefined>, port: number): BackgroundServiceOptions {
  return {
    verifier,
    auditLog: createAuditLogDouble(),
    alertDelivery: createCon13Double({ systemAcceptsGeneral: true }),
    hubUsers: createTestHubUserList([]),
    elevation: createTestElevation(),
    env,
    port,
    schedulerIntervalMilliseconds: false,
    flowRunner: undefined,
    con09: undefined,
  };
}

/** True when something accepts a connection on the port. */
function isListening(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = createConnection({ port, host: "127.0.0.1" });
    socket.once("connect", () => { socket.destroy(); resolve(true); });
    socket.once("error", () => resolve(false));
  });
}

async function expectRefused(options: BackgroundServiceOptions, message: RegExp): Promise<void> {
  await expect(startBackgroundService(options)).rejects.toThrow(message);
  expect(await isListening(options.port as number)).toBe(false);
}

const realKindVerifier: CallerVerifier = { kind: "real", verify: async () => ({ callerKind: "unauthenticated" }) };

// A port nothing else in the run uses, so "nothing listens" can be checked.
const REFUSAL_PORT = 39173;

describe("start-up profile check", () => {
  it("(1) reads rule client when no profile is set", () => {
    expect(loadSettings({}).triggerRule).toBe("client");
  });

  it("(1a) refuses to start with no profile and the mock-token verifier, and with no profile and rule simulation", async () => {
    await expectRefused(optionsWith(createMockTokenCallerVerifier(), {}, REFUSAL_PORT), /mock-token|client environment/i);
    await expectRefused(optionsWith(realKindVerifier, { JOB_TRIGGER_RULE: "simulation" }, REFUSAL_PORT), /simulation/i);
  });

  it("(2) refuses a client profile with the mock-token verifier", async () => {
    await expectRefused(optionsWith(createMockTokenCallerVerifier(), { ENVIRONMENT_PROFILE: "client", JOB_TRIGGER_RULE: "client" }, REFUSAL_PORT), /mock-token/i);
  });

  it("(3) refuses a client profile with rule simulation", async () => {
    await expectRefused(optionsWith(realKindVerifier, { ENVIRONMENT_PROFILE: "client", JOB_TRIGGER_RULE: "simulation" }, REFUSAL_PORT), /simulation/i);
  });

  it("(3a) follows the verifier's kind field: mock-token is refused, real starts under a client profile with rule client", async () => {
    await expectRefused(optionsWith(createMockTokenCallerVerifier(), { ENVIRONMENT_PROFILE: "client", JOB_TRIGGER_RULE: "client" }, REFUSAL_PORT), /mock-token/i);
    const service = await startBackgroundService(optionsWith(realKindVerifier, { ENVIRONMENT_PROFILE: "client", JOB_TRIGGER_RULE: "client" }, 0));
    try {
      expect(await isListening(service.port)).toBe(true);
    } finally {
      await service.stop();
    }
  });

  it("(4) starts under the simulation profile and the UST pilot profile with the stand-in verifier and rule simulation", async () => {
    for (const profile of ["simulation", "ust-pilot"]) {
      const service = await startBackgroundService(optionsWith(createMockTokenCallerVerifier(), { ENVIRONMENT_PROFILE: profile, JOB_TRIGGER_RULE: "simulation" }, 0));
      try {
        expect(await isListening(service.port), profile).toBe(true);
      } finally {
        await service.stop();
      }
    }
  });

  it("refuses CON09_MODE=live on the service's own start path, in every profile, and nothing listens", async () => {
    const limits = JSON.parse(readFileSync("tests/fixtures/con-09-test-limits.json", "utf8"));
    for (const profile of ["simulation", "ust-pilot"]) {
      const options: BackgroundServiceOptions = {
        ...optionsWith(createMockTokenCallerVerifier(), { ENVIRONMENT_PROFILE: profile, JOB_TRIGGER_RULE: "simulation", CON09_MODE: "live" }, REFUSAL_PORT),
        con09: { limits, credentialSource: { getCredential: async () => "unused" } },
      };
      await expectRefused(options, /Live mode is refused/);
    }
  });

  it("(5) refuses at run time when no verifier is passed", async () => {
    const withoutVerifier = optionsWith(realKindVerifier, { ENVIRONMENT_PROFILE: "simulation", JOB_TRIGGER_RULE: "simulation" }, REFUSAL_PORT);
    // @ts-expect-error the verifier is a required argument: leaving it out does not type check
    delete withoutVerifier.verifier;
    await expectRefused(withoutVerifier, /verifier/i);
  });

  it("(6) has no mock-token verifier under services/ and no product import of the stand-ins", () => {
    const files: string[] = [];
    const walk = (directory: string): void => {
      for (const name of readdirSync(directory)) {
        const path = `${directory}/${name}`;
        if (statSync(path).isDirectory()) walk(path);
        else if (path.endsWith(".ts")) files.push(path);
      }
    };
    walk("services");
    expect(files.length).toBeGreaterThan(5);
    for (const file of files) {
      const text = readFileSync(file, "utf8");
      expect(text, `${file} must not import the stand-ins`).not.toMatch(/stand-ins/);
      expect(text, `${file} must not hold the mock-token check`).not.toMatch(/startsWith\(["']MOCK-TOKEN-/);
      expect(text, `${file} must not name the mock-token verifier`).not.toContain("createMockTokenCallerVerifier");
    }
  });
});
