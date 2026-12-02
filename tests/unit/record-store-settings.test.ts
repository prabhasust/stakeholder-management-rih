// The one place CON-08 reads its mode: which address it targets, what it refuses, and the TLS minimum
// (T-MODE-01, T-MODE-02, T-LOC-01, T-TLS-02; FR-010, FR-011, NFR-INT-05, NFR-INT-08, NFR-ARC-02, NFR-SEC-D01, SC-010).
import { createServer, type Server } from "node:https";
import { afterEach, describe, expect, it } from "vitest";
import { createRequestContext } from "../../connectors/shared/request-context";
import { createRecordStoreConnector, readRecordStoreOptions } from "../../connectors/record-store";
import { DEFAULT_CONNECTOR_SETTINGS } from "../../connectors/record-store/settings";
import { makeThrowAwayCertificate } from "../../mocks/record-store/tls";
import type { ConnectorEnvironment } from "../../connectors/shared/types";

const SIMULATED = "https://127.0.0.1:3443";
const SANDBOX = "https://sandbox-records.example.test";
const BASE_ENVIRONMENT = { CON08_MODE: "simulated", CON08_SIMULATED_URL: SIMULATED, CON08_SANDBOX_URL: SANDBOX };

function build(environment: ConnectorEnvironment, variables: Record<string, string>) {
  return createRecordStoreConnector(readRecordStoreOptions({ ...BASE_ENVIRONMENT, ...variables }, environment));
}

describe("T-MODE-01 CON08_MODE chooses the address in the same module", () => {
  it("targets the simulated address, then the sandbox one, with the same class", () => {
    const simulated = build("developer", { CON08_MODE: "simulated" });
    const sandbox = build("sandbox", { CON08_MODE: "sandbox", CON08_REQUEST_LIMIT_PER_SECOND: "100" });
    expect(simulated.target).toEqual({ mode: "simulated", baseUrl: SIMULATED });
    expect(sandbox.target).toEqual({ mode: "sandbox", baseUrl: SANDBOX });
    expect(sandbox.constructor).toBe(simulated.constructor);
  });

  it("refuses sandbox mode with no configured request limit, because the limit is F-036's to supply", () => {
    expect(() => build("sandbox", { CON08_MODE: "sandbox" })).toThrow(/request limit/i);
  });
});

describe("T-MODE-02 live mode is refused", () => {
  it.each(["developer", "simulation", "sandbox"] as const)("refuses CON08_MODE=live in the %s environment", (environment) => {
    expect(() => build(environment, { CON08_MODE: "live" })).toThrow(/live mode is refused/i);
  });

  it("refuses a mode it does not know", () => {
    expect(() => build("developer", { CON08_MODE: "staging" })).toThrow(/CON08_MODE/);
  });
});

describe("T-LOC-01 a processing location outside Australia stops the factory", () => {
  it("creates nothing for any location but Australia", () => {
    for (const location of ["United States", "", "australia-east-but-not-quite"]) {
      expect(() => build("developer", { CON08_PROCESSING_LOCATION: location })).toThrow(/processing location/i);
    }
    expect(() => build("developer", { CON08_PROCESSING_LOCATION: "Australia" })).not.toThrow();
  });
});

describe("NFR-002 plain http is refused", () => {
  it("refuses an http address in either mode", () => {
    expect(() => build("developer", { CON08_SIMULATED_URL: "http://127.0.0.1:3443" })).toThrow(/https/);
    expect(() => build("sandbox", { CON08_MODE: "sandbox", CON08_SANDBOX_URL: "http://records.example.test", CON08_REQUEST_LIMIT_PER_SECOND: "100" })).toThrow(/https/);
  });
});

describe("the defaults hold the approved limits and classes (FR-010, FR-011)", () => {
  it("records the seven approved data classes and the specification's limits", () => {
    expect([...DEFAULT_CONNECTOR_SETTINGS.approvedDataClasses].sort()).toEqual(
      ["general", "general-personal", "opinion", "public", "restricted", "security", "sensitive"],
    );
    expect(DEFAULT_CONNECTOR_SETTINGS).toMatchObject({
      attemptTimeoutMilliseconds: 8000, callBudgetMilliseconds: 30000, retryLimit: 2, breakerFailureThreshold: 5, breakerOpenMilliseconds: 30000,
      minTlsVersion: "TLSv1.2",
    });
  });
});

describe("T-TLS-02 the connector refuses a store that offers only TLS 1.1", () => {
  let server: Server | undefined;
  afterEach(async () => { await new Promise<void>((resolve) => (server ? server.close(() => resolve()) : resolve())); server = undefined; });

  it("never completes a handshake, so no request is sent", async () => {
    const { keyPem, certificatePem } = makeThrowAwayCertificate();
    let handshakes = 0;
    server = createServer({ key: keyPem, cert: certificatePem, minVersion: "TLSv1", maxVersion: "TLSv1.1", ciphers: "DEFAULT@SECLEVEL=0" }, (_request, response) => { response.end("{}"); });
    server.on("secureConnection", () => { handshakes += 1; });
    await new Promise<void>((resolve) => server?.listen(0, "127.0.0.1", resolve));
    const port = (server.address() as { port: number }).port;

    const connector = createRecordStoreConnector({
      ...readRecordStoreOptions({ ...BASE_ENVIRONMENT, CON08_SIMULATED_URL: `https://127.0.0.1:${port}` }, "developer"),
      caCertificatePem: certificatePem,
    });
    const result = await connector.health({
      identity: { kind: "signed-in", reference: "SEED-USER-004" }, userToken: "test-only-token-unused", requestContext: createRequestContext(),
    });
    // health reports the store unavailable rather than failing the call; either way nothing was served.
    expect(result.status === "success" ? result.value.status : result.error.category).toMatch(/unavailable/);
    expect(handshakes).toBe(0);
  });
});
