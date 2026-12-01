// NFR-002, NFR-SEC-D01: the identity mock and mock-control speak TLS 1.2 or higher over HTTPS only.
import { readFileSync } from "node:fs";
import { request as httpRequest } from "node:http";
import type { AddressInfo } from "node:net";
import { connect } from "node:tls";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createMockControlServer } from "../../mocks/shared/mock-control-server";
import { startIdentityMockForTest, type IdentityMockHarness } from "../helpers/identity-mock-harness";

let harness: IdentityMockHarness;
let port: number;
beforeAll(async () => {
  harness = await startIdentityMockForTest();
  port = Number(new URL(harness.baseUrl).port);
});
afterAll(async () => { await harness.close(); });

/** Tries one handshake with exactly one TLS version and says whether it completed. */
function handshake(version: "TLSv1.1" | "TLSv1.2", targetPort: number): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = connect(
      { host: "127.0.0.1", port: targetPort, ca: readFileSync(".local/tls/cert.pem"), minVersion: version, maxVersion: version, servername: "localhost" },
      () => { socket.destroy(); resolve(true); },
    );
    socket.on("error", () => resolve(false));
  });
}

describe("mock-control transport", () => {
  it("serves HTTPS with TLS 1.2 or higher when given a certificate, and refuses TLS 1.1 and plain HTTP", async () => {
    const server = createMockControlServer({ tls: { cert: readFileSync(".local/tls/cert.pem"), key: readFileSync(".local/tls/key.pem") } });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const controlPort = (server.address() as AddressInfo).port;
    try {
      expect(await handshake("TLSv1.1", controlPort)).toBe(false);
      expect(await handshake("TLSv1.2", controlPort)).toBe(true);
      const outcome = await new Promise<string>((resolve) => {
        const outgoing = httpRequest({ host: "127.0.0.1", port: controlPort, path: "/v1/mock-runs", method: "POST", timeout: 2000 }, (reply) => resolve(`status ${reply.statusCode}`));
        outgoing.on("error", () => resolve("refused"));
        outgoing.on("timeout", () => { outgoing.destroy(); resolve("refused"); });
        outgoing.end();
      });
      expect(outcome).toBe("refused");
    } finally {
      server.close();
      server.closeAllConnections();
    }
  });
});

describe("identity mock transport", () => {
  it("refuses a TLS 1.1 handshake", async () => {
    expect(await handshake("TLSv1.1", port)).toBe(false);
  });

  it("accepts a TLS 1.2 handshake", async () => {
    expect(await handshake("TLSv1.2", port)).toBe(true);
  });

  it("refuses plain HTTP", async () => {
    const outcome = await new Promise<string>((resolve) => {
      const outgoing = httpRequest({ host: "127.0.0.1", port, path: "/runs/default/status", timeout: 2000 }, (reply) => resolve(`status ${reply.statusCode}`));
      outgoing.on("error", () => resolve("refused"));
      outgoing.on("timeout", () => { outgoing.destroy(); resolve("refused"); });
      outgoing.end();
    });
    expect(outcome).toBe("refused");
  });
});
