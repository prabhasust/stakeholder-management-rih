// F-027 T058: what the fault tests share: a started system whose reports mock can be put into a fault, one view asked
// as a viewer with its status, headers and time, and how many calls the mock received.
import { randomUUID } from "node:crypto";
import { FIXED_VIEWERS, type ViewerKey } from "../../data/synthetic/reports-answer-key";
import type { FaultMode } from "../../mocks/shared/fault-modes";
import { sendRequest } from "./identity-mock-harness";
import { startReportsSystem, type ReportsSystem } from "./reports-system";
import type { SystemOptions } from "./started-system";

/** A viewer who opens the Executive view. */
export const VIEWER: ViewerKey = "V4-EXEC-RES";
export const VIEW = "/api/v1/dashboards/executive";

export interface FaultSystem {
  hub: ReportsSystem;
  fault(mode: FaultMode): void;
  /** Calls the reporting mock has received so far. */
  mockCalls(): number;
  ask(path?: string): Promise<AskedReply>;
  stop(): Promise<void>;
}

export interface AskedReply {
  status: number;
  /** The problem document of a refusal, or the view. */
  body: { type?: string } & Record<string, unknown>;
  retryAfter: string | undefined;
  milliseconds: number;
}

export async function startFaultSystem(options: SystemOptions = {}): Promise<FaultSystem> {
  const hub = await startReportsSystem(options);
  const { system } = hub;
  const token = await system.tokenFor(FIXED_VIEWERS[VIEWER]);
  return {
    hub,
    fault: (mode) => system.setMockFault(system.reports.runId, mode),
    mockCalls: () => system.reports.mock.statusView(system.reports.runId).requests.length,
    async ask(path = VIEW) {
      const startedAt = performance.now();
      const reply = await sendRequest(system.certificate, `${system.addresses.backend}${path}`, {
        headers: { authorization: `Bearer ${token}`, "x-request-id": randomUUID() },
      });
      const retryAfter = reply.headers["retry-after"];
      return {
        status: reply.status,
        body: reply.json() as AskedReply["body"],
        retryAfter: Array.isArray(retryAfter) ? retryAfter[0] : retryAfter,
        milliseconds: performance.now() - startedAt,
      };
    },
    stop: () => hub.stop(),
  };
}
