// F-027 T018 (T-START-01 mock part; FR-041, NFR-002, NFR-INT-09, SIM-MCK-14): one start, with outbound network blocked,
// readies the reports mock on loopback with every other part in under 300 s; the readiness-only `mock-SYS-008` is gone.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { FIXED_VIEWERS } from "../../data/synthetic/reports-answer-key";
import { loadSimulationSettings } from "../../mocks/scenario-engine/environment-guard";
import { DEFAULT_LOCAL_PROFILE } from "../../scripts/local-system/start-system";
import { settingsPorts } from "../../scripts/local-system/system-definition";
import { loadEnvironmentProfile } from "../../services/bff/src/config/environment-profile";
import { sendRequest } from "../helpers/identity-mock-harness";
import { callReports } from "../helpers/reports-mock-harness";
import type { ViewReply } from "../helpers/reports-system";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { blockOutboundNetwork } from "../support/block-outbound-network";

let system: StartedSystem;
let unblock: () => void;
let startedInMilliseconds: number;
beforeAll(async () => {
  unblock = blockOutboundNetwork();
  const startedAt = Date.now();
  system = await startSystem({ write: () => undefined });
  startedInMilliseconds = Date.now() - startedAt;
}, 300_000);
afterAll(async () => {
  await system?.stop();
  unblock?.();
}, 60_000);

describe("T-START-01 (mock part) the reports mock starts with the others", () => {
  it("the reports-mock part is ready on an https loopback address, and every part is ready within 300 s", async () => {
    expect(system.partNames).toContain("reports-mock");
    expect(system.addresses["reports-mock"]).toMatch(/^https:\/\/127\.0\.0\.1:\d+$/);
    expect(startedInMilliseconds).toBeLessThan(300_000);
    expect((await callReports(system.reports, "GET", "/_srih/health", {})).status).toBe(200);
  });

  it("the command's own port for it is 3449", () => {
    expect(settingsPorts(loadSimulationSettings(), loadEnvironmentProfile(DEFAULT_LOCAL_PROFILE), {}).reports).toBe(3449);
  });

  it("the readiness-only mock-SYS-008 part no longer exists", () => {
    expect(system.partNames).not.toContain("mock-SYS-008");
  });
});

describe("T-START-01 (routes part) the first three dashboard routes answer through the started system", () => {
  const read = async (token: string, path: string) => {
    const reply = await sendRequest(system.certificate, `${system.addresses.backend}/api/v1/dashboards${path}`, {
      headers: { authorization: `Bearer ${token}`, "x-request-id": randomUUID() },
    });
    expect(reply.status, `${path} ${reply.text}`).toBe(200);
    return reply.json() as any; // eslint-disable-line @typescript-eslint/no-explicit-any -- three reply shapes
  };

  it("answers what the viewer may open, a view and the rows behind one of its figures", async () => {
    const token = await system.tokenFor(FIXED_VIEWERS["V4-EXEC-RES"]);

    const access = await read(token, "");
    const view = await read(token, `/${access.landingView}`);
    const counted = (view as ViewReply).areas.flatMap((area) => area.figures).find((figure) => figure.count > 0)!;
    const page = await read(token, `/${access.landingView}/rows?figure=${encodeURIComponent(counted.figureId)}`);

    expect(view.simulated).toBe(true);
    expect(page.rows.length).toBeGreaterThan(0);
  });
});

describe("T-START-01 (complete) the export, board pack and personal-view routes answer through the started system", () => {
  it("answers the other seven routes", async () => {
    const token = await system.tokenFor(FIXED_VIEWERS["V4-EXEC-RES"]);
    const call = async (method: string, path: string, body?: unknown, version?: string) => sendRequest(system.certificate, `${system.addresses.backend}/api/v1${path}`, {
      method,
      headers: {
        authorization: `Bearer ${token}`, "x-request-id": randomUUID(), "idempotency-key": randomUUID(),
        ...(body === undefined ? {} : { "content-type": "application/json" }),
        ...(version === undefined ? {} : { "if-match": version }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });

    const exported = await call("POST", "/dashboards/board/exports", { format: "xlsx", filters: {} });
    const pack = await call("POST", "/dashboards/board/board-pack", { filters: {} });
    const created = await call("POST", "/personal-views", { listId: "register-stakeholders", name: "Start", filters: [] });
    const { id, version } = created.json() as { id: string; version: string };
    const listed = await call("GET", "/personal-views?listId=register-stakeholders");
    const opened = await call("GET", `/personal-views/${id}`);
    const renamed = await call("PATCH", `/personal-views/${id}`, { name: "Started" }, version);
    const deleted = await call("DELETE", `/personal-views/${id}`, undefined, (renamed.json() as { version: string }).version);

    expect([exported, pack, created, listed, opened, renamed, deleted].map((reply) => reply.status))
      .toEqual([200, 200, 201, 200, 200, 200, 204]);
  });
});
