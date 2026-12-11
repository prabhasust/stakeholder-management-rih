// F-027 T032 (data-model sections 4.1 and 4.2): the reads of one view are all made as the viewer, any failed read gives
// no view, and each kind of failure has its own reply.
import { describe, expect, it } from "vitest";
import type { ReportsPort, ReportsUserCaller } from "../../connectors/reports/port";
import { createFailureResult, createSuccessResult } from "../../connectors/shared/result";
import type { SharedErrorCategory } from "../../connectors/shared/types";
import type { VerifiedClaims } from "../../services/bff/src/auth/token-verifier";
import { readReportData } from "../../services/bff/src/reports/report-reader";
import type { ReportsServices } from "../../services/bff/src/reports/report-types";

const claims = { oid: "viewer", groups: [] } as unknown as VerifiedClaims;
const succeed = <T>(value: T) => Promise.resolve(createSuccessResult<T>({ operation: "test", value, durationMilliseconds: 0 }));
const fail = (category: SharedErrorCategory, retryAfterMilliseconds?: number) =>
  Promise.resolve(createFailureResult({ operation: "test", category, durationMilliseconds: 0, retryCount: 0, retryAfterMilliseconds }));

function servicesWith(over: Partial<ReportsPort> = {}, token: string | null = "test-only-viewer-token") {
  const callers: ReportsUserCaller[] = [];
  const port = {
    getViewerRows: (caller: ReportsUserCaller, table: string) => { callers.push(caller); return succeed({ table, rows: [] }); },
    getRefreshStatus: (caller: ReportsUserCaller) => { callers.push(caller); return succeed({ lastRefreshAt: null, lastRefreshFailed: false }); },
    ...over,
  } as unknown as ReportsPort;
  const services: ReportsServices = { port, viewerToken: () => token ?? undefined, simulated: true, connectorMode: "simulated" };
  return { services, callers };
}

describe("the report reader", () => {
  it("reads the eight tables and the refresh status, all as the viewer under the one request id", async () => {
    const { services, callers } = servicesWith();

    const read = await readReportData(services, claims, "request-1");

    expect(read.ok).toBe(true);
    expect(callers).toHaveLength(9);
    expect(callers).toEqual(Array(9).fill({ kind: "user", hubUserId: "viewer", token: "test-only-viewer-token", requestId: "request-1" }));
  });

  it("makes no call for a viewer with no token", async () => {
    const { services, callers } = servicesWith({}, null);
    expect(await readReportData(services, claims, "request-2")).toEqual({ ok: false, problem: { kind: "unavailable" } });
    expect(callers).toEqual([]);
  });

  it.each<[SharedErrorCategory, string]>([
    ["timeout", "timeout"], ["bad_data", "bad_data"], ["unavailable", "unavailable"],
    // The service refusing the viewer is never turned into the hub's own 401 or 403 (DEC-F027-23).
    ["unauthorised", "unavailable"], ["forbidden", "unavailable"], ["not_found", "unavailable"],
  ])("a %s read gives %s and no view", async (category, kind) => {
    const { services } = servicesWith({ getRefreshStatus: () => fail(category) });
    expect(await readReportData(services, claims, "request-3")).toEqual({ ok: false, problem: { kind } });
  });

  it("passes on when to try again after a throttled read", async () => {
    const { services } = servicesWith({ getViewerRows: () => fail("throttled", 30_500) });
    expect(await readReportData(services, claims, "request-4")).toEqual({ ok: false, problem: { kind: "throttled", retryAfterSeconds: 31 } });
  });

  it("gives timeout when the reads outlast the budget", async () => {
    const { services } = servicesWith({ getRefreshStatus: () => new Promise(() => undefined) });
    expect(await readReportData(services, claims, "request-5", 10)).toEqual({ ok: false, problem: { kind: "timeout" } });
  });
});
