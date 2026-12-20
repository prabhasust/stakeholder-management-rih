// T-MCK-01 (F-039 FR-026, NFR-INT-09, SIM-TEN-08, SC-005): the one start command serves the Dynamics 365 mock, the portal
// site mock and the app client mock with every other mock, offline, within five minutes; each replaces the generic
// readiness part of its seed; a mock that cannot start makes the command fail. `startSystem()` starts the same list as
// `npm run start:local`.
import "../support/offline-setup";
import { mkdtempSync } from "node:fs";
import net from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { sendRequest } from "../helpers/identity-mock-harness";
import { startSystem, SystemStartFailed, type StartedSystem } from "../helpers/started-system";
import { ACCOUNTS_PATH } from "../helpers/f039-mock-harness";
import { LIST_SUBMISSIONS } from "../helpers/f039-mock-harness";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 300_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const bearer = (token: string) => ({ authorization: `Bearer ${token}`, "x-ms-client-request-id": "6f1c2c2e-0c53-4d0b-9a60-1d0e9b1f2a77", "odata-version": "4.0" });

describe("T-MCK-01 the three mocks in the started system", () => {
  it("are three ready parts that replace mock-SYS-015, mock-SYS-019 and mock-SYS-024, within five minutes", () => {
    for (const part of ["dynamics-365-mock", "portal-site-mock", "app-client-mock"]) {
      expect(system.partNames).toContain(part);
      expect(system.addresses[part]).toMatch(/^https:\/\/127\.0\.0\.1:/);
    }
    for (const generic of ["mock-SYS-015", "mock-SYS-019", "mock-SYS-024"]) expect(system.partNames).not.toContain(generic);
    expect(system.addresses["dynamics-365-mock"]).toBe(system.dynamics.url);
    expect(system.readySeconds).toBeLessThan(300);
  });

  it("serves the Dynamics 365 mock's seed to a user token from the identity mock and refuses a token for another audience", async () => {
    const view = system.dynamics.mock.statusView(system.dynamics.runId);
    expect([view.accountCount, view.contactCount]).toEqual([10, 40]);
    const allowed = await sendRequest(system.certificate, `${system.dynamics.url}${ACCOUNTS_PATH}`, { headers: bearer(await system.dynamics.tokenFor("SEED-USER-004")) });
    expect(allowed.status).toBe(200);
    const wrongAudience = await sendRequest(system.certificate, `${system.dynamics.url}${ACCOUNTS_PATH}`, { headers: bearer(await system.tokenFor("SEED-USER-004")) });
    expect(wrongAudience.status).toBe(401);
  });

  it("serves the portal site mock's seed to CON-21's own application token and to no user's", async () => {
    expect(system.portalSite.mock.statusView(system.portalSite.runId).submissionCount).toBe(30);
    const allowed = await sendRequest(system.certificate, `${system.portalSite.url}${LIST_SUBMISSIONS}`, { headers: bearer(await system.portalSite.readerToken()) });
    expect(allowed.status).toBe(200);
    expect(allowed.json().value.length).toBeGreaterThan(0);
    const user = await sendRequest(system.certificate, `${system.portalSite.url}${LIST_SUBMISSIONS}`, { headers: bearer(await system.tokenFor("SEED-USER-004")) });
    expect(user.status).toBe(401);
  });

  it("starts the app client mock with its 20 scripted calls and its control routes behind the run's credential", async () => {
    expect(system.appClient.mock.statusView(system.appClient.runId)).toMatchObject({ scriptRuns: 0, callsSent: 0 });
    const noCredential = await sendRequest(system.certificate, `${system.appClient.url}/_srih/status`);
    expect(noCredential.status).toBe(401);
    const withCredential = await sendRequest(system.certificate, `${system.appClient.url}/_srih/status`, { headers: { "x-srih-mock-run": system.appClient.credential() } });
    expect(withCredential.status).toBe(200);
  });

  it("goes back to the seeds on the same reset as every mock", async () => {
    await sendRequest(system.certificate, `${system.dynamics.url}${ACCOUNTS_PATH}`, { headers: bearer(await system.dynamics.tokenFor("SEED-USER-004")) });
    expect(system.dynamics.mock.statusView(system.dynamics.runId).callsReceived).toBeGreaterThan(0);
    await system.resetMocks();
    expect(system.dynamics.mock.statusView(system.dynamics.runId).callsReceived).toBe(0);
  });
});

describe("T-MCK-01 a mock that cannot start makes the command fail", () => {
  it.each([["dynamics", "dynamics-365-mock"], ["portalSite", "portal-site-mock"], ["appClient", "app-client-mock"]] as const)("%s port taken: %s prints failure and the exit code is 1", async (port, part) => {
    const blocker = net.createServer();
    await new Promise<void>((resolve) => blocker.listen(0, "127.0.0.1", resolve));
    const lines: string[] = [];
    try {
      const failure = await startSystem({
        write: (line) => lines.push(line), outputFolder: mkdtempSync(join(tmpdir(), "f039-start-")),
        portOverrides: { [port]: (blocker.address() as net.AddressInfo).port },
      }).then(() => { throw new Error("The start succeeded with a taken port."); }, (error: unknown) => error as SystemStartFailed);
      expect(failure).toBeInstanceOf(SystemStartFailed);
      expect(failure.exitCode).toBe(1);
      expect(lines.some((line) => line.startsWith(`local-start: part=${part} result=failure`))).toBe(true);
    } finally {
      await new Promise<void>((resolve) => blocker.close(() => resolve()));
    }
  }, 300_000);
});
