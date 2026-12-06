// The records mock refuses what it must (T-MCK-04, T-TLS-01; FR-033, NFR-002, NFR-SEC-D01, SIM-M365-04, SIM-MCK-18).
import { request as httpRequest } from "node:http";
import { request as httpsRequest } from "node:https";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { MockRunManager } from "../../mocks/shared/run-manager";
import { API, startRecordsMock, type RunningRecordsMock } from "../support/records-mock-client";

let running: RunningRecordsMock;
beforeAll(async () => { running = await startRecordsMock(); });
afterAll(async () => { await running.close(); });

const JWT_SHAPED = "eyJhbGciOiJSUzI1NiJ9.eyJzdWIiOiJzeW50aGV0aWMifQ.c2lnbmF0dXJl";
const listRoles = `${API}/srih_roles?$select=srih_name`;

describe("T-MCK-04 only run-bound mock tokens are accepted", () => {
  it("refuses a JWT-shaped token with 401 and changes nothing", async () => {
    const before = running.mock.rowCount(running.run.runId, "srih_roles");
    const reply = await running.call(undefined, "GET", listRoles, { credential: JWT_SHAPED });
    expect(reply.status).toBe(401);
    expect(reply.body.error.message).toBeTruthy();
    expect(running.mock.rowCount(running.run.runId, "srih_roles")).toBe(before);
  });

  it("refuses a call with no token", async () => {
    expect((await running.call(undefined, "GET", listRoles)).status).toBe(401);
  });

  it("refuses a token issued for another run, and a write with it saves nothing", async () => {
    const otherManager = new MockRunManager();
    const otherRun = otherManager.create("MOCK-TEST-PERSONA", "fixed-synthetic-seed");
    const foreign = otherManager.issueCredential(otherRun.runId, "SEED-USER-004")!.credential;
    const before = running.mock.rowCount(running.run.runId, "srih_roles");

    const read = await running.call(undefined, "GET", listRoles, { credential: foreign });
    const write = await running.call(undefined, "PATCH", `${API}/srih_roles(6f1c1c2e-8f43-4d57-9a1e-0a6a6a2f9b11)`, {
      credential: foreign, body: { srih_name: "Foreign", srih_side: "client" }, headers: { "if-none-match": "*" },
    });
    expect(read.status).toBe(401);
    expect(write.status).toBe(401);
    expect(running.mock.rowCount(running.run.runId, "srih_roles")).toBe(before);
  });

  it("refuses a mock-prefixed token the mock never issued", async () => {
    expect((await running.call(undefined, "GET", listRoles, { credential: "MOCK-TOKEN-not-issued" })).status).toBe(401);
  });
});

describe("T-TLS-01 transport", () => {
  it("refuses a client that offers only TLS 1.1", async () => {
    const outcome = await new Promise<string>((resolve) => {
      const req = httpsRequest(`${running.baseUrl}${listRoles}`, { maxVersion: "TLSv1.1", minVersion: "TLSv1", rejectUnauthorized: false }, () => resolve("connected"));
      req.on("error", () => resolve("refused"));
      req.end();
    });
    expect(outcome).toBe("refused");
  });

  it("refuses plain HTTP on the same port", async () => {
    const port = new URL(running.baseUrl).port;
    const outcome = await new Promise<string>((resolve) => {
      const req = httpRequest({ host: "127.0.0.1", port, path: listRoles, method: "GET", timeout: 2000 }, (response) => {
        resolve(response.statusCode === 200 ? "served" : "refused");
      });
      req.on("error", () => resolve("refused"));
      req.on("timeout", () => { req.destroy(); resolve("refused"); });
      req.end();
    });
    expect(outcome).toBe("refused");
  });

  it("serves a TLS 1.2 client", async () => {
    const reply = await running.call("SEED-USER-004", "GET", listRoles);
    expect(reply.status).toBe(200);
  });

  it("listens on loopback only", () => {
    expect(new URL(running.baseUrl).hostname).toBe("127.0.0.1");
  });
});
