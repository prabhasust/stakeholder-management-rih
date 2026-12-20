// F-042 T031 (T-TLS-01; NFR-SEC-D01, FR-019, FR-020, SIM-MCK-11): each of the three mocks and each connector's client refuse TLS 1.1 and
// plain HTTP. SECLEVEL=0 lets a client or server really offer TLS 1.1; without it a handshake fails for another reason and the test
// shows nothing. Mutations: a throwaway server that allows TLS 1.1 is shown to be reachable, so the refusals above are not accidents.
import { readFileSync } from "node:fs";
import { request as httpRequest } from "node:http";
import { createServer, type ServerOptions } from "node:https";
import type { AddressInfo } from "node:net";
import { connect } from "node:tls";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createWarehouseConnector } from "../../connectors/data-warehouse";
import { createReferenceDatabaseConnector } from "../../connectors/reference-database";
import { createReportingConnector } from "../../connectors/reporting-tool";
import { createLocalCertificate } from "../../scripts/create-local-certificate";
import { contextFor } from "../helpers/wider-backend-harness";
import { startDatabaseMock, startReportingMock, startWarehouseMock, type WiderTarget } from "../helpers/wider-mock-harness";

const OLD_TLS = { ciphers: "DEFAULT@SECLEVEL=0" };
const TLS_1_1_ONLY: ServerOptions = { minVersion: "TLSv1.1", maxVersion: "TLSv1.1", ...OLD_TLS };
const TEST_CATALOGUE = { approvedDataClasses: ["general"], processingLocation: "Australia" as const };

/** What a handshake offering only this version ends with. */
function handshake(url: string, certificate: Buffer | string, version: "TLSv1.1" | "TLSv1.2"): Promise<string> {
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

const mocks = [
  { name: "warehouse mock", start: startWarehouseMock },
  { name: "reference database mock", start: startDatabaseMock },
  { name: "reporting mock", start: startReportingMock },
] as const;

describe.each(mocks)("T-TLS-01 the $name", (subject) => {
  let started: Awaited<ReturnType<typeof subject.start>>;
  beforeAll(async () => { started = await subject.start(); });
  afterAll(async () => { await started?.close(); });

  it("refuses TLS 1.1 and accepts TLS 1.2", async () => {
    expect(await handshake(started.target.url, started.target.certificatePem, "TLSv1.1")).toBe("refused");
    expect(await handshake(started.target.url, started.target.certificatePem, "TLSv1.2")).toBe("connected");
  });

  it("gives plain HTTP no answer", async () => {
    const { port } = new URL(started.target.url);
    const outcome = await new Promise<string>((resolve) => {
      const request = httpRequest({ host: "127.0.0.1", port: Number(port), path: "/_srih/status", method: "GET" }, () => resolve("answered"));
      request.once("error", () => resolve("refused"));
      request.end();
    });
    expect(outcome).toBe("refused");
  });
});

describe("T-TLS-01 the connectors' clients", () => {
  /** One read as a signed-in person, against a server that offers TLS 1.1 only. */
  const reads: Array<[string, (url: string, certificate: string, target: WiderTarget) => Promise<{ status: string; error?: { category: string } }>]> = [
    ["CON-24", (url, certificate, target) => createWarehouseConnector({ variables: { CON24_ADDRESS: url }, trustedCertificatePem: certificate, catalogueRecordForTest: TEST_CATALOGUE, guard: { lowerLimits: { retryLimit: 0, backOffMilliseconds: 1 } } }).readLoadStatus(contextFor(target), "LOAD-TLS") as never],
    ["CON-25", (url, certificate, target) => createReferenceDatabaseConnector({ variables: { CON25_ADDRESS: url }, trustedCertificatePem: certificate, catalogueRecordForTest: TEST_CATALOGUE, guard: { lowerLimits: { retryLimit: 0, backOffMilliseconds: 1 } } }).readReferencePage(contextFor(target), { table: "sites" }) as never],
    ["CON-26", (url, certificate, target) => createReportingConnector({ variables: { CON26_ADDRESS: url }, trustedCertificatePem: certificate, catalogueRecordForTest: TEST_CATALOGUE, guard: { lowerLimits: { retryLimit: 0, backOffMilliseconds: 1 } } }).readReportStatus(contextFor(target), "RPT-EXEC-001") as never],
  ];

  it.each(reads)("%s refuses a server that offers TLS 1.1 only, as unavailable", async (_name, read) => {
    const old = await startTlsServer(TLS_1_1_ONLY);
    const probe = await startWarehouseMock();
    try {
      const result = await read(old.url, old.certificate.toString(), probe.target);
      expect(result.status).toBe("failure");
      expect(result.error?.category).toBe("unavailable");
    } finally {
      await old.close();
      await probe.close();
    }
  });

  it("would be caught if a server allowed TLS 1.1 (the mutation)", async () => {
    const weak = await startTlsServer({ minVersion: "TLSv1.1", ...OLD_TLS });
    expect(await handshake(weak.url, weak.certificate, "TLSv1.1")).toBe("connected");
    await weak.close();
  });
});
