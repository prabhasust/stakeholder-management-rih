// NFR-002, NFR-SEC-D01: the backend speaks TLS 1.2 or higher over HTTPS only.
// The web dev server's own TLS test is written with T070, which makes it pass (tests/integration/tls-web-dev-server.test.ts).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startBackendForTest, type BackendHarness } from "../helpers/backend-harness";
import { handshake, plainHttp } from "../helpers/tls-probe";

let backend: BackendHarness;
let port: number;
beforeAll(async () => {
  backend = await startBackendForTest();
  port = Number(new URL(backend.baseUrl).port);
});
afterAll(async () => { await backend.close(); });

describe("backend transport", () => {
  it("refuses a TLS 1.1 handshake", async () => {
    expect(await handshake("TLSv1.1", port)).toBe(false);
  });

  it("accepts a TLS 1.2 handshake", async () => {
    expect(await handshake("TLSv1.2", port)).toBe(true);
  });

  it("refuses plain HTTP", async () => {
    expect(await plainHttp(port, "/health/live")).toBe("refused");
  });
});
