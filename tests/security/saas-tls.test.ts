// F-041 T028, T043: T-TLS-01: the webhook route, the SaaS mock and the connector's client refuse TLS 1.1 and plain
// HTTP (NFR-SEC-S03). SECLEVEL=0 lets a client or server really offer TLS 1.1; without it a handshake fails for
// another reason and the test shows nothing.
import { readFileSync } from "node:fs";
import { request as httpRequest } from "node:http";
import { createServer, request as httpsRequest, type ServerOptions } from "node:https";
import type { AddressInfo } from "node:net";
import { connect } from "node:tls";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { sendSaasRequest } from "../../connectors/saas-product/saas-client";
import { simulatedSaasSettings } from "../../connectors/saas-product/settings";
import { LocalVaultStandIn } from "../../connectors/shared/secret-store";
import { createLocalCertificate } from "../../scripts/create-local-certificate";
import { startSaasMock, type SaasMockHarness } from "../helpers/saas-mock-harness";
import { startWebhookBackend } from "../helpers/saas-webhook";

const OLD_TLS = { ciphers: "DEFAULT@SECLEVEL=0" };
const TLS_1_1_ONLY: ServerOptions = { minVersion: "TLSv1.1", maxVersion: "TLSv1.1", ...OLD_TLS };

/** What a handshake offering only this version ends with. */
function handshake(url: string, certificate: Buffer, version: "TLSv1.1" | "TLSv1.2"): Promise<string> {
  const { port } = new URL(url);
  return new Promise((resolve) => {
    const socket = connect({ host: "127.0.0.1", port: Number(port), ca: certificate, minVersion: version, maxVersion: version, ...OLD_TLS });
    socket.once("secureConnect", () => { socket.destroy(); resolve("connected"); });
    socket.once("error", () => resolve("refused"));
  });
}

/** A throwaway server with the TLS settings a mutation needs; it answers every request with an empty object. */
async function startTlsServer(options: ServerOptions) {
  const files = createLocalCertificate();
  const certificate = readFileSync(files.certificatePath);
  const server = createServer({ ...options, key: readFileSync(files.keyPath), cert: certificate }, (_request, response) => response.end("{}"));
  server.on("tlsClientError", () => undefined);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  return {
    url: `https://127.0.0.1:${(server.address() as AddressInfo).port}`,
    certificate,
    close: () => new Promise<void>((resolve) => { server.closeAllConnections(); server.close(() => resolve()); }),
  };
}

describe("T-TLS-01 the webhook route", () => {
  let backend: Awaited<ReturnType<typeof startWebhookBackend>>;

  beforeAll(async () => {
    backend = await startWebhookBackend({ secrets: new LocalVaultStandIn({ "saas-webhook-secret": "test-only-secret" }) });
  });

  afterAll(async () => {
    await backend?.close();
  });

  it("refuses TLS 1.1 and accepts TLS 1.2", async () => {
    expect(await handshake(backend.address, backend.certificate, "TLSv1.1")).toBe("refused");
    expect(await handshake(backend.address, backend.certificate, "TLSv1.2")).toBe("connected");
  });

  it("gives plain HTTP no answer", async () => {
    const { port } = new URL(backend.address);
    const outcome = await new Promise<string>((resolve) => {
      const request = httpRequest({ host: "127.0.0.1", port: Number(port), path: "/webhooks/saas", method: "POST" }, () => resolve("answered"));
      request.once("error", () => resolve("refused"));
      request.end("{}");
    });

    expect(outcome).toBe("refused");
  });
});

describe("T-TLS-01 the SaaS mock", () => {
  let mock: SaasMockHarness;

  beforeAll(async () => {
    mock = await startSaasMock();
  });

  afterAll(async () => {
    await mock?.close();
  });

  it("refuses TLS 1.1 and accepts TLS 1.2", async () => {
    expect(await handshake(mock.url, mock.certificate, "TLSv1.1")).toBe("refused");
    expect(await handshake(mock.url, mock.certificate, "TLSv1.2")).toBe("connected");
  });

  it("would be caught if it allowed TLS 1.1 (the mutation)", async () => {
    const weak = await startTlsServer({ minVersion: "TLSv1.1", ...OLD_TLS });

    expect(await handshake(weak.url, weak.certificate, "TLSv1.1")).toBe("connected");
    await weak.close();
  });
});

describe("T-TLS-01 the connector's client", () => {
  const secrets = new LocalVaultStandIn({ "saas-service-key": "test-only-key" });
  const request = { method: "GET" as const, requestIdentifier: "tls-check" };

  it("refuses a server that offers TLS 1.1 only", async () => {
    const old = await startTlsServer(TLS_1_1_ONLY);
    const settings = simulatedSaasSettings({ baseUrl: old.url, trustedCertificatePem: old.certificate.toString() });

    await expect(sendSaasRequest(settings, secrets, request)).rejects.toMatchObject({ category: "unavailable" });
    await old.close();
  });

  it("would be caught if its minimum were lowered to TLS 1.1 (the mutation)", async () => {
    const old = await startTlsServer(TLS_1_1_ONLY);

    const outcome = await new Promise<string>((resolve) => {
      const outgoing = httpsRequest(old.url, { ca: old.certificate, minVersion: "TLSv1.1", ...OLD_TLS }, (response) => {
        response.resume();
        resolve("answered");
      });
      outgoing.once("error", () => resolve("refused"));
      outgoing.end();
    });

    expect(outcome).toBe("answered");
    await old.close();
  });

  it("refuses a plain http address before anything is sent", () => {
    const settings = simulatedSaasSettings({ baseUrl: "http://127.0.0.1:1" });

    expect(() => sendSaasRequest(settings, secrets, request)).toThrow("https");
  });
});
