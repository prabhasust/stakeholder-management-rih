// T010 (TS-03, TS-04, TS-08; FR-004, FR-006, FR-007, SIM-MCK-06, SIM-MCK-15, SIM-PRN-06): the shared test helper
// starts what `npm run start:local` starts, on free ports, refuses live mode the same way, and puts every mock back to
// its seed without a restart.
import { randomUUID } from "node:crypto";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import net from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import type { CallContext } from "../../connectors/record-store/port";
import { RecordStoreConnector } from "../../connectors/record-store/record-store-connector";
import { DEFAULT_CONNECTOR_SETTINGS } from "../../connectors/record-store/settings";
import { resolveSeededUserId } from "../../data/synthetic/seeded-users";
import { systemPartNames } from "../../scripts/local-system/system-definition";
import { listUser, provingList } from "../helpers/framework-key";
import { startSystem, type StartedSystem } from "../helpers/started-system";

const LIVE_REFUSAL = "Live mode is not allowed in a simulation environment. Nothing was started.";
const running: StartedSystem[] = [];
afterEach(async () => { for (const system of running.splice(0)) await system.stop(); });

async function started(options: Parameters<typeof startSystem>[0] = {}): Promise<StartedSystem> {
  const system = await startSystem({ write: () => undefined, ...options });
  running.push(system);
  return system;
}

/** True when a port can be bound again. */
function isPortFree(port: number): Promise<boolean> {
  return new Promise((done) => {
    const probe = net.createServer();
    probe.once("error", () => done(false));
    probe.listen(port, "127.0.0.1", () => probe.close(() => done(true)));
  });
}

const portsOf = (system: StartedSystem) => Object.values(system.addresses).map((url) => Number(new URL(url).port));

describe("TS-04 the helper starts what the command starts", () => {
  it("fr_004 starts every part of the one definition, the command's list, each listening on this computer", async () => {
    const system = await started();
    expect(system.partNames).toEqual(systemPartNames());
    for (const [part, url] of Object.entries(system.addresses)) expect(new URL(url).hostname, part).toBe("127.0.0.1");
    for (const part of ["mock-control", "identity-mock", "record-store", "document-store", "backend", "flows-mock", "background-service", "web-app"]) {
      expect(system.addresses[part], part).toBeDefined();
    }
  }, 180_000);

  it("fr_004 two helpers at once each start on free ports, and after stop() every port each used is free", async () => {
    const [first, second] = await Promise.all([started(), started()]);
    const firstPorts = portsOf(first);
    const secondPorts = portsOf(second);
    expect(firstPorts.filter((port) => secondPorts.includes(port))).toEqual([]);

    await first.stop();
    await second.stop();
    running.length = 0;
    for (const port of [...firstPorts, ...secondPorts]) expect(await isPortFree(port), `port ${port}`).toBe(true);
  }, 240_000);
});

describe("TS-03 the helper refuses live mode like the command", () => {
  it("fr_006 a live profile is refused with the command's sentence before any part starts", async () => {
    const profile = JSON.parse(readFileSync("tests/fixtures/environment-profiles/simulated.json", "utf8")) as Record<string, unknown>;
    const path = join(mkdtempSync(join(tmpdir(), "srih-helper-live-")), "profile.json");
    writeFileSync(path, JSON.stringify({ ...profile, mode: "live" }));
    const lines: string[] = [];

    await expect(startSystem({ profilePath: path, write: (line) => lines.push(line) })).rejects.toThrow(LIVE_REFUSAL);
    expect(lines.filter((line) => line.startsWith("local-start: part="))).toEqual([]);
  });
});

describe("TS-08 resetMocks returns every mock to its seed with no restart", () => {
  it("fr_007 a changed record and a flows-mock fault are back to the seed after resetMocks()", async () => {
    const system = await started();
    const user = listUser("issue", provingList("issue").users[0].user);
    const hubUserId = resolveSeededUserId(user.user) as string;
    const recordId = user.visible[0].id;
    const connector = new RecordStoreConnector({ ...DEFAULT_CONNECTOR_SETTINGS, baseUrl: system.recordsMock.baseUrl, caCertificatePem: system.recordsMock.certificatePem });
    const context = (): CallContext => ({
      identity: { kind: "signed-in", reference: hubUserId }, userToken: system.recordsMock.run.tokens[hubUserId], requestContext: { requestIdentifier: randomUUID() },
    });
    const read = async () => {
      const reply = await connector.readRecord(context(), "issue", recordId, ["title"]);
      if (reply.status !== "success") throw new Error(`read failed: ${reply.error.category}`);
      return reply.value;
    };
    const seeded = await read();

    const changed = await connector.updateRecord(context(), "issue", recordId, seeded.version, { title: "Changed by the reset test" });
    expect(changed.status).toBe("success");
    expect((await read()).title).toBe("Changed by the reset test");
    // A flows-mock run made through mock control, then put in its `down` fault (F-012's mock, SIM-MCK-06).
    const created = await fetch(`${system.addresses["mock-control"]}/v1/mock-runs`, {
      method: "POST", headers: { authorization: `Bearer ${system.controlCredential}`, "content-type": "application/json" },
      body: JSON.stringify({ personaId: "MOCK-BACKGROUND-SERVICE-PERSONA", seedName: "sys-007" }),
    });
    expect(created.status).toBe(201);
    const flowsRun = await created.json() as { runId: string; credential: string };
    const listFlowRuns = () => fetch(
      `${system.addresses["flows-mock"]}/providers/Microsoft.ProcessSimple/environments/Default-synthetic/flows/synthetic-reminder-flow/runs?api-version=2016-11-01`,
      { headers: { authorization: `Bearer ${flowsRun.credential}`, "x-ms-client-request-id": randomUUID() } },
    );
    const fault = await fetch(`${system.addresses["mock-control"]}/v1/mock-runs/${flowsRun.runId}/fault`, {
      method: "PUT", headers: { authorization: `Bearer ${flowsRun.credential}`, "content-type": "application/json" }, body: JSON.stringify({ mode: "down" }),
    });
    expect(fault.status).toBe(204);
    expect((await listFlowRuns()).status).toBe(503);

    await system.resetMocks();

    const after = await read();
    expect(after.title).toBe(seeded.title);
    expect(after.version).toBe(seeded.version);
    expect((await listFlowRuns()).status).toBe(200);
  }, 180_000);
});
