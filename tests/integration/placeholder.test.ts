// F-001 integration placeholder test, now asserting the real backend entry point (T053; FR-005, FR-006, NFR-002).
import { existsSync, readFileSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { afterAll, expect, it } from "vitest";
import * as backendEntry from "../../services/bff";
import { startBackend } from "../../services/bff/src/start-backend";
import { sendRequest } from "../helpers/identity-mock-harness";
import { pickupWithNoDirectory } from "../support/pickup-with-no-directory";

const certificatePath = ".local/tls/cert.pem";
const keyPath = ".local/tls/key.pem";
const servers: Array<{ close: () => void; closeAllConnections: () => void }> = [];
afterAll(() => { for (const server of servers) { server.close(); server.closeAllConnections(); } });

it("the backend entry point exports the real server, not the F-001 placeholder", () => {
  expect(typeof backendEntry.createBackendServer).toBe("function");
  expect("bffPlaceholder" in backendEntry).toBe(false);
});

it("the web entry is the real app, not the F-001 placeholder (T070; FR-002)", () => {
  expect(existsSync("apps/web/index.ts")).toBe(false);
  expect(readFileSync("apps/web/index.html", "utf8")).toContain("/src/main.tsx");
  expect(readFileSync("apps/web/src/main.tsx", "utf8")).toContain("<App");
});

it("startBackend loads the profile, listens with TLS and answers /health/live", async () => {
  const { server } = await startBackend({
    profilePath: "tests/fixtures/environment-profiles/simulated.json",
    port: 0,
    certificatePath,
    keyPath,
    ...pickupWithNoDirectory(),
  });
  servers.push(server);
  const port = (server.address() as AddressInfo).port;
  const reply = await sendRequest(readFileSync(certificatePath), `https://127.0.0.1:${port}/health/live`);
  expect(reply.status).toBe(200);
  expect(reply.json()).toEqual({ status: "ok" });
});

it("startBackend refuses to start when the profile file is missing, with a plain message", async () => {
  await expect(
    startBackend({ profilePath: "tests/fixtures/environment-profiles/no-such-profile.json", port: 0, certificatePath, keyPath, ...pickupWithNoDirectory() }),
  ).rejects.toThrow(/environment profile file could not be read/);
});
