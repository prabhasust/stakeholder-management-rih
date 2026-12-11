// F-027 T028 (T-VIEW-02; FR-002, NFR-SEC-L01, FS-ACC-10): a role that opens no dashboard is refused on every route, once
// logged and once as a security event, without the reporting service being asked anything.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { sendRequest } from "../helpers/identity-mock-harness";
import { DASHBOARDS, REFUSED_VIEWERS, rowsPath, startReportsSystem, viewPath, type ReportsSystem } from "../helpers/reports-system";

const ROUTES = [DASHBOARDS, viewPath("executive"), viewPath("engager"), rowsPath("engager", "outstanding-commitments/state:open")];

let hub: ReportsSystem;
beforeAll(async () => { hub = await startReportsSystem(); }, 300_000);
afterAll(async () => { await hub?.stop(); }, 60_000);

const mockCalls = () => hub.system.reports.mock.statusView(hub.system.reports.runId).requests.length;

describe("T-VIEW-02 roles that open no dashboard", () => {
  it.each(REFUSED_VIEWERS)("%s: 403, one refusal entry and one access.denied event, and no call to the reporting service", async (viewer) => {
    const before = mockCalls();
    for (const route of ROUTES) {
      const requestId = randomUUID();
      const reply = await hub.get(viewer, route, requestId);

      expect(reply.status, route).toBe(403);
      expect(reply.body.type, route).toBe("urn:srih:problem:not_allowed");
      expect(hub.system.records.accessLogRows().filter((row) => row.srih_requestid === requestId), route).toHaveLength(1);
      // A refused entry's security event is access.denied (F-006 security-events.ts).
      const events = hub.system.saas.accessEvents().filter((event) => event.requestId === requestId);
      expect(events.map((event) => event.outcome), route).toEqual(["refused"]);
    }
    expect(mockCalls()).toBe(before);
  });

  it.each(ROUTES)("no token: 401 on %s", async (route) => {
    const reply = await sendRequest(hub.system.certificate, `${hub.system.addresses.backend}${route}`);
    expect(reply.status).toBe(401);
  });
});
