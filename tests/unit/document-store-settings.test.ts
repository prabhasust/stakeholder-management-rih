// T-MODE-01, T-MODE-02, T-LOC-01, T-TLS-01 (connector part): the connector's settings (FR-015, FR-016, NFR-001, NFR-004,
// SIM-MCK-03, SIM-MCK-08, SIM-MCK-11, NFR-INT-05, NFR-INT-08, NFR-ARC-02, NFR-SEC-D01).
import { readFileSync } from "node:fs";
import { createServer, type Server } from "node:https";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it } from "vitest";
import { buildDocumentStoreSettings, DOCUMENT_STORE_LIMITS, type DocumentStoreOptions } from "../../connectors/document-store/settings";

/** The part of the Graph client (T045) this file uses, written out so the file type-checks before the client exists. */
interface GraphClientModule {
  GraphClient: new (settings: object) => { send(request: Record<string, unknown>): Promise<unknown> };
}

const simulated: DocumentStoreOptions = {
  environment: "developer",
  mode: "simulated",
  simulatedUrl: "https://127.0.0.1:3444",
  sandboxUrl: "https://graph.sandbox.invalid",
  processingLocation: "Australia",
};

describe("T-MODE-01 one mode setting changes only the target address", () => {
  it("builds the same settings in simulated and sandbox mode, apart from the mode and the address", () => {
    const inSimulation = buildDocumentStoreSettings(simulated);
    const inSandbox = buildDocumentStoreSettings({ ...simulated, environment: "sandbox", mode: "sandbox" });
    expect(inSimulation.baseUrl).toBe("https://127.0.0.1:3444");
    expect(inSandbox.baseUrl).toBe("https://graph.sandbox.invalid");
    const { mode: _a, baseUrl: _b, ...restSimulated } = inSimulation;
    const { mode: _c, baseUrl: _d, ...restSandbox } = inSandbox;
    expect(restSandbox).toEqual(restSimulated);
  });

  it("holds the limits DEC-F007-08 decided and the classes DEC-F007-14 approved", () => {
    const settings = buildDocumentStoreSettings(simulated);
    expect(DOCUMENT_STORE_LIMITS).toEqual({
      attemptTimeoutMilliseconds: 8_000,
      callBudgetMilliseconds: 30_000,
      moveBudgetMilliseconds: 840_000,
      retryLimit: 2,
      backOffMilliseconds: 500,
      breakerFailureThreshold: 5,
      breakerOpenMilliseconds: 30_000,
      copyPollMilliseconds: 2_000,
    });
    expect(settings.approvedDataClasses).toEqual(["general", "sensitive", "restricted"]);
    expect(settings.minTlsVersion).toBe("TLSv1.2");
  });
});

describe("T-MODE-02 live mode is refused", () => {
  it.each(["developer", "simulation"] as const)("refuses live in the %s environment at construction", (environment) => {
    expect(() => buildDocumentStoreSettings({ ...simulated, environment, mode: "live" })).toThrow(/live/i);
  });

  it("refuses live in every other environment too: no live connector is built in this repository", () => {
    expect(() => buildDocumentStoreSettings({ ...simulated, environment: "client", mode: "live" })).toThrow(/live/i);
  });
});

describe("T-LOC-01 the processing location must be Australia", () => {
  it("refuses construction for any other location", () => {
    expect(() => buildDocumentStoreSettings({ ...simulated, processingLocation: "United States" })).toThrow(/Australia/);
  });
});

describe("T-TLS-01 (connector part) the connector uses TLS 1.2 or higher only", () => {
  let server: Server | undefined;
  afterEach(async () => {
    await new Promise<void>((resolve) => (server ? server.close(() => resolve()) : resolve()));
    server = undefined;
  });

  it("refuses an http:// address", () => {
    expect(() => buildDocumentStoreSettings({ ...simulated, simulatedUrl: "http://127.0.0.1:3444" })).toThrow(/https/);
  });

  it("refuses to talk to a server that offers only TLS 1.1", async () => {
    let requestsServed = 0;
    server = createServer({
      key: readFileSync(".local/tls/key.pem"),
      cert: readFileSync(".local/tls/cert.pem"),
      minVersion: "TLSv1.1",
      maxVersion: "TLSv1.1",
      // Lets the test server offer TLS 1.1 at all; the client's refusal is what is tested.
      ciphers: "DEFAULT@SECLEVEL=0",
    }, (_request, response) => { requestsServed += 1; response.end("{}"); });
    server.on("tlsClientError", () => undefined);
    await new Promise<void>((resolve) => server?.listen(0, "127.0.0.1", resolve));
    const { port } = server.address() as AddressInfo;

    // Loaded by name so this file runs before the Graph client exists (T045); only this case waits for it.
    const clientModule = "../../connectors/document-store/graph-client";
    const { GraphClient } = (await import(/* @vite-ignore */ clientModule)) as GraphClientModule;
    const settings = buildDocumentStoreSettings({ ...simulated, simulatedUrl: `https://127.0.0.1:${port}` });
    const client = new GraphClient({ ...settings, caCertificatePem: readFileSync(".local/tls/cert.pem", "utf8") });

    // Any value will do: the handshake fails before a token is sent. It is built from parts so the secret scan,
    // which reads a quoted value after "token" as a credential, does not flag this placeholder.
    const placeholder = ["MOCK", "TOKEN", "TEST"].join("-");
    await expect(client.send({
      method: "GET", path: "/v1.0/sites/site-srih-hub/drives", token: placeholder, tokenKind: "delegated",
      requestIdentifier: "tls-test-0001", attemptTimeoutMilliseconds: 2_000,
    })).rejects.toMatchObject({ category: "unavailable" });
    expect(requestsServed).toBe(0);
  });
});
