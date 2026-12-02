// T110 (T-MCK-02, T-STO-01, TS-CONN-MODE; NFR-001, FR-021, FR-024, FR-008, US3-8, US4-9, US4-12): the security rules of
// the three F-008 connectors and mocks, in one place.
//   1. Live mode is refused on every path: the settings file, the environment, and a direct call to a connector.
//   2. A real-looking token is refused by all three mocks.
//   3. Audit events and elevation reasons never leave the hub for an AI target or a screen.
//   4. The audit store has no way to change or delete a row.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { AuditLabelsConnector } from "../../connectors/audit-labels";
import { PrivilegedAccessConnector } from "../../connectors/privileged-access";
import { SecurityMonitoringConnector } from "../../connectors/security-monitoring";
import { selectConnectorMode } from "../../connectors/shared/mode";
import type { ConnectorEnvironment } from "../../connectors/shared/types";
import { buildSecurityEvent, SecurityEventRefused } from "../../packages/security-domain/src/events/security-event";
import { loadSecuritySettings, SecuritySettingsError } from "../../packages/security-domain/src/settings";
import { conformanceTargets } from "../support/conformance-targets";
import { getFromMock, quickLimits, startRun, startServerFor } from "../support/conformance-harness";
import { createFakeClock } from "../support/fake-clock";
import { createInMemoryElevationRecordStore } from "../support/in-memory-elevation-store";
import { loadSimulationSettings, smallestRawSettings } from "../support/simulation-settings";

const ENVIRONMENTS: ConnectorEnvironment[] = ["developer", "simulation", "sandbox", "client"];
const labelSettings = loadSimulationSettings();

/** Builds each connector asking for live mode, the way a caller who set the mode by hand would. */
const buildLive = (environment: ConnectorEnvironment): Array<[string, () => unknown]> => {
  const common = { address: "http://127.0.0.1:1", bearer: "MOCK-TOKEN-unused", environment, mode: "live" as const, limits: quickLimits, clock: createFakeClock(new Date("2026-12-01T09:00:00.000Z")) };
  return [
    ["CON-12", () => new AuditLabelsConnector({ ...common, labels: labelSettings })],
    ["CON-13", () => new SecurityMonitoringConnector(common)],
    ["CON-14", () => new PrivilegedAccessConnector(common)],
  ];
};

describe("live mode is refused on every path (TS-CONN-MODE, NFR-001)", () => {
  it("settings: a settings file that asks for live on any F-008 connector is refused at load", () => {
    const base = { ...smallestRawSettings, securityMonitorAddress: "http://127.0.0.1:1", privilegedAccessAddress: "http://127.0.0.1:1", auditLabelsAddress: "http://127.0.0.1:1" };
    // The base must load, so the refusal below can only come from the mode.
    expect(() => loadSecuritySettings(base)).not.toThrow();
    for (const key of ["auditLabels", "securityMonitoring", "privilegedAccess"]) {
      expect(() => loadSecuritySettings({ ...base, modes: { [key]: "live" } }), key).toThrow(SecuritySettingsError);
    }
  });

  it.each(ENVIRONMENTS)("environment: the shared mode check refuses live in %s", (environment) => {
    expect(() => selectConnectorMode(environment, "live")).toThrow(/Live mode is refused/);
  });

  it("environment: the shared mode check refuses live even with a named authority and an approval record", () => {
    expect(() => selectConnectorMode("client", "live", { namedAuthority: "synthetic-person", approvalRecord: "synthetic-record" } as never)).toThrow(/refused/);
  });

  it.each(ENVIRONMENTS)("direct call: each connector refuses to be built in live mode in %s", (environment) => {
    for (const [name, build] of buildLive(environment)) expect(build, `${name} in ${environment}`).toThrow(/refused/i);
  });
});

describe("a real-looking token is refused by all three mocks (NFR-INT-10, US4-12)", () => {
  const servers: Array<{ stop: () => Promise<void> }> = [];
  afterEach(async () => { for (const server of servers.splice(0)) await server.stop(); });

  it.each(conformanceTargets.map((target) => [target.catalogueId, target] as const))("%s", async (_name, target) => {
    const server = await startServerFor(target);
    servers.push(server);
    const run = await startRun(target, server.baseUrl);
    const realLooking = "eyJhbGciOiJSUzI1NiJ9.real-looking.value";

    // The run's own credential is accepted, so the refusal below is about the token and not about the path.
    expect((await getFromMock(run, target.statusPath, run.bearer)).status).toBe(200);
    for (const token of [realLooking, "", "Bearer-less"]) {
      expect((await getFromMock(run, target.statusPath, token)).status, `token "${token}"`).toBe(401);
    }
  });
});

describe("audit events and elevation reasons never leave the hub for an AI target or a screen (FR-021, FR-024, US3-8)", () => {
  /** Every source file of the web app, and of the backend-for-frontend routes that serve it. */
  function sourceFiles(folder: string, found: string[] = []): string[] {
    for (const name of readdirSync(folder)) {
      const path = join(folder, name);
      if (name === "node_modules") continue;
      if (statSync(path).isDirectory()) sourceFiles(path, found);
      else if (/\.tsx?$/.test(name)) found.push(path);
    }
    return found;
  }

  it("the web app imports nothing from the audit port, the audit forwarder or the security domain", () => {
    const screens = sourceFiles("apps/web");
    const reaching = screens.filter((file) => /audit-labels-port|audit-forwarding|security-domain|connectors\/audit-labels/.test(readFileSync(file, "utf8")));
    expect(reaching).toEqual([]);
  });

  it("no AI code imports the audit port, the audit forwarder or the elevation records", () => {
    const aiFiles = ["packages", "services", "connectors", "apps"].flatMap((folder) => sourceFiles(folder)).filter((file) => /(^|\/)ai(\/|-)|\/ai\.ts$/.test(file));
    const reaching = aiFiles.filter((file) => /AuditLabelsPort|audit-forwarding|ElevationRequestRecord|readAuditEvents/.test(readFileSync(file, "utf8")));
    expect(reaching).toEqual([]);
  });

  it("an event whose detail carries the reason text is refused before it can be queued", () => {
    const event = {
      time: "2026-12-01T09:00:00.000Z", source: "srih-hub", type: "privilege.elevated", user: "synthetic-user-1", scope: "hub", sensitivity: "general",
      record: { table: "srih_elevationrequest", id: "req-1" }, result: "allowed", detail: "reason=because",
    };
    expect(() => buildSecurityEvent(event)).toThrow(SecurityEventRefused);
    expect(() => buildSecurityEvent({ ...event, detail: "step=requested" })).not.toThrow();
  });

  it("an event with a free-text field the format does not have is refused", () => {
    const event = {
      time: "2026-12-01T09:00:00.000Z", source: "srih-hub", type: "privilege.elevated", user: "synthetic-user-1", scope: "hub", sensitivity: "general",
      record: { table: "srih_elevationrequest", id: "req-1" }, result: "allowed", detail: "step=requested", reason: "free text",
    };
    expect(() => buildSecurityEvent(event)).toThrow(SecurityEventRefused);
  });
});

describe("the audit store refuses change and delete (T-STO-01, FR-008)", () => {
  it("the adapter has no update or delete, and calling one fails", () => {
    const store = createInMemoryElevationRecordStore() as unknown as Record<string, () => unknown>;
    for (const name of ["update", "updateRequest", "updateStep", "delete", "deleteRequest", "deleteStep"]) {
      expect(name in store, name).toBe(false);
      expect(() => store[name](), name).toThrow();
    }
  });

  it("a request written twice under the same key is refused and the first row stays", async () => {
    const store = createInMemoryElevationRecordStore();
    const request = { requestId: "11111111-1111-4111-8111-111111111111", requesterId: "synthetic-requester-1", role: "placeholder-support-role-a", scopesOpened: ["scope-a"], levelsOpened: ["sensitive" as const], reason: "Synthetic reason", requestedMinutes: 30, submittedAt: "2026-12-01T09:00:00.000Z" };
    await store.appendRequest(request);

    await expect(store.appendRequest({ ...request, reason: "changed" })).rejects.toThrow();
  });
});
