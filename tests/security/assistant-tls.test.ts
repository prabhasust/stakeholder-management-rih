// T033 (US7; FR-017; connector specification §6 "TLS"; NFR-SEC-D01): T-TLS-01, the connector part. CON-11 speaks
// TLS 1.2 or higher and https only. A server that offers only TLS 1.1 never receives a request, and a plain-http
// address is refused before any connection is made. The mock part of T-TLS-01 is in assistant-mock-security.test.ts.
import { readFileSync } from "node:fs";
import { createServer as createHttpServer, type Server as HttpServer } from "node:http";
import { createServer, type Server } from "node:https";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createAssistantConnector } from "../../connectors/assistant/index";
import { createRequestContext } from "../../connectors/shared/request-context";
import { createLocalCertificate } from "../../scripts/create-local-certificate";

const question = { questionText: "Which synthetic working group met last week?", requestIdentifier: "6f1d2c3b-4a5e-4f60-8a7b-9c0d1e2f3a4b" };
const asUser = () => ({
  identity: { kind: "signed-in" as const, reference: "0e5a1000-0000-5000-8000-ac15e6d010c5" }, userToken: "test-only-user-token", requestContext: createRequestContext(),
});

describe("T-TLS-01 connector part: TLS 1.2 or higher, https only", () => {
  let oldTls: Server;
  let plain: HttpServer;
  let reached = 0;
  let certificatePem: string;

  beforeAll(async () => {
    const files = createLocalCertificate();
    certificatePem = readFileSync(files.certificatePath, "utf8");
    // A server that offers TLS 1.0 and 1.1 only (older ciphers allowed, so the refusal is the connector's own).
    oldTls = createServer({ key: readFileSync(files.keyPath), cert: certificatePem, minVersion: "TLSv1", maxVersion: "TLSv1.1", ciphers: "DEFAULT@SECLEVEL=0" }, (request, response) => {
      reached += 1;
      response.end();
    });
    plain = createHttpServer((request, response) => { reached += 1; response.end(); });
    await new Promise<void>((resolve) => oldTls.listen(0, "127.0.0.1", resolve));
    await new Promise<void>((resolve) => plain.listen(0, "127.0.0.1", resolve));
  });
  afterAll(async () => {
    await new Promise((resolve) => oldTls.close(resolve));
    await new Promise((resolve) => plain.close(resolve));
  });

  it("a server offering only TLS 1.1 gets no request: the question is unavailable and health() says unavailable", async () => {
    const connector = createAssistantConnector({
      variables: { CON11_MODE: "simulated", CON11_SIMULATED_URL: `https://127.0.0.1:${(oldTls.address() as AddressInfo).port}` },
      trustedCertificatePem: certificatePem,
    });
    const asked = await connector.askQuestion(question, asUser());
    expect(asked.status === "failure" ? asked.error.category : "success").toBe("unavailable");
    const health = await connector.health({ requestContext: createRequestContext() });
    expect(health.status === "success" ? health.value.status : "failure").toBe("unavailable");
    expect(reached).toBe(0);
  });

  it("a plain-http address is refused when the connector is made, so nothing is sent", () => {
    const address = `http://127.0.0.1:${(plain.address() as AddressInfo).port}`;
    expect(() => createAssistantConnector({ variables: { CON11_MODE: "simulated", CON11_SIMULATED_URL: address } })).toThrow(/https/);
    expect(reached).toBe(0);
  });
});
