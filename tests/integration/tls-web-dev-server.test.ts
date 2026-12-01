// NFR-002, NFR-SEC-D01: the web dev server speaks TLS 1.2 or higher only, and its /api proxy leg reaches the backend over HTTPS.
// Written before the Vite config exists (T044); T070 makes it pass.
import { readFileSync } from "node:fs";
import { createServer, type ViteDevServer } from "vite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startBackendForTest, type BackendHarness } from "../helpers/backend-harness";
import { sendRequest } from "../helpers/identity-mock-harness";
import { handshake, plainHttp } from "../helpers/tls-probe";

let backend: BackendHarness;
let web: ViteDevServer;
let webPort: number;

beforeAll(async () => {
  backend = await startBackendForTest();
  process.env.SRIH_WEB_BACKEND_URL = backend.baseUrl;
  process.env.SRIH_PROFILE = "tests/fixtures/environment-profiles/simulated.json";
  web = await createServer({ configFile: "apps/web/vite.config.ts", server: { port: 0 }, logLevel: "silent" });
  await web.listen();
  webPort = (web.httpServer!.address() as { port: number }).port;
});
afterAll(async () => {
  await web?.close();
  await backend?.close();
});

describe("web dev server transport", () => {
  it("refuses a TLS 1.1 handshake", async () => {
    expect(await handshake("TLSv1.1", webPort)).toBe(false);
  });

  it("accepts a TLS 1.2 handshake", async () => {
    expect(await handshake("TLSv1.2", webPort)).toBe(true);
  });

  it("refuses plain HTTP", async () => {
    expect(await plainHttp(webPort, "/")).toBe("refused");
  });

  it("passes /api to the backend over HTTPS: a call with no token gets the backend's 401", async () => {
    const reply = await sendRequest(readFileSync(".local/tls/cert.pem"), `https://127.0.0.1:${webPort}/api/me`);
    expect(reply.status).toBe(401);
  });
});
