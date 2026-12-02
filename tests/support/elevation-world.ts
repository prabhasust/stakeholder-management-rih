// A whole simulated world for the elevation tests: the monitoring mock and the privileged access mock on one
// server, the hub's connectors to each, in-memory stores, and one clock a test can move.
// The scenario runs on the fake clock; the mocks' credentials stay on real time, so they do not expire at minute 60.
import { PrivilegedAccessConnector } from "../../connectors/privileged-access";
import { SecurityMonitoringConnector } from "../../connectors/security-monitoring";
import { BackendRouter } from "../../mocks/shared/backend-router";
import type { FaultMode } from "../../mocks/shared/fault-modes";
import { MockRunManager } from "../../mocks/shared/run-manager";
import { mountPrivilegedAccessMock } from "../../mocks/sys-012-privileged-access";
import { mountSecurityMonitoringMock } from "../../mocks/sys-011-security-monitoring";
import { submitElevationRequest, type SubmitOutcome } from "../../packages/security-domain/src/elevation/submit-request";
import { deriveElevationView, type ElevationView } from "../../packages/security-domain/src/elevation/derive-view";
import type { ElevationDependencies } from "../../packages/security-domain/src/elevation/elevation-events";
import type { ReadCursorStore, SecurityEvent } from "../../packages/security-domain/src/ports";
import { dispatchSecurityEvents } from "../../services/background/src/jobs/dispatch-security-events";
import type { JobLogRecord } from "../../services/background/src/jobs/job-log";
import { reconcileOnce, type ReconcileOnceResult } from "../../services/background/src/jobs/reconcile-elevations";
import { setFault, startRun, quickLimits, type ConformanceRun } from "./conformance-harness";
import { targetFacts } from "./conformance-targets";
import { createFakeClock, type FakeClock } from "./fake-clock";
import { createInMemoryElevationRecordStore, createInMemoryReadCursorStore, createInMemorySecurityEventOutbox } from "./in-memory-elevation-store";
import { startMockServer, type RunningMockServer } from "./start-mock-server";
import { LISTED_ROLE, REQUESTER, settingsFixture, T0 } from "./elevation-fixtures";

export const APPROVER = "STAFF-APPROVER-01";
export const APPROVER_IN_BOTH = "STAFF-APPROVER-02";
export const SUPPORT_MEMBER = "STAFF-UST-SUPPORT-02";
export const OUTSIDER = "STAFF-ENGAGER-01";

export const GROUPS = {
  approverGroupId: "placeholder-elevation-approvers",
  approverMembers: [APPROVER, APPROVER_IN_BOTH],
  supportGroupId: "placeholder-ust-support",
  supportMembers: [REQUESTER, SUPPORT_MEMBER, APPROVER_IN_BOTH],
};

export interface PamReply {
  status: number;
  // The contract check, not this type, says what a reply really holds.
  body: any; // eslint-disable-line @typescript-eslint/no-explicit-any
}

export interface ElevationWorld {
  /** The mock server's address. */
  baseUrl: string;
  /** What the two jobs logged, oldest first. */
  logs: JobLogRecord[];
  /** What the jobs told the run team, oldest first. */
  runTeamMessages: string[];
  clock: FakeClock;
  deps: ElevationDependencies;
  cursors: ReadCursorStore;
  pam: PrivilegedAccessConnector;
  siem: SecurityMonitoringConnector;
  pamRun: ConformanceRun;
  siemRun: ConformanceRun;
  stop(): Promise<void>;
  /** Moves the clock to this many minutes after the start. */
  goToMinute(minute: number): void;
  submit(body?: unknown, requesterId?: string): Promise<SubmitOutcome>;
  toolIdOf(requestId: string): Promise<string>;
  /** The approver acts in the tool, as the client's approver would. */
  approve(requestId: string, approverId: string): Promise<PamReply>;
  deny(requestId: string, approverId: string): Promise<PamReply>;
  /** A request made straight in the tool, which the hub never made. */
  createInTool(user: string, key: string): Promise<PamReply>;
  pamCall(method: string, path: string, body?: unknown): Promise<PamReply>;
  /** One of the three fault modes of the privileged access mock itself (FR-030). */
  setPamFault(mode: string): Promise<void>;
  /** One of the five common fault modes of the privileged access mock (down, slow, throttled, bad_data, duplicate). */
  setToolFault(mode: FaultMode): Promise<void>;
  setSiemFault(mode: FaultMode): Promise<void>;
  reconcile(): Promise<ReconcileOnceResult>;
  /** Reconciles with other group settings, to show the hub reads the groups from its settings. */
  reconcileWithGroups(groups: { approverGroupId?: string; supportGroupId?: string }, reportToRunTeam?: (message: string) => void): Promise<ReconcileOnceResult>;
  /** Sends what is due in the outbox to the monitoring mock. */
  dispatch(): Promise<void>;
  /** The events the monitoring mock holds, oldest first. */
  received(): Promise<SecurityEvent[]>;
  alerts(): Promise<{ rule: string; elevationRequestId?: string }[]>;
  siemStatus(): Promise<{ elevations: { elevationRequestId: string; startedAt?: string; endedAt?: string }[] }>;
  pamStatus(): Promise<{ supportGroupMembersNow: string[] }>;
  view(requestId: string): Promise<ElevationView>;
}

export const validBody = { role: LISTED_ROLE, reason: "Fix a failed overnight job", minutes: 60 };

async function callMock(run: ConformanceRun, method: string, path: string, body?: unknown, key?: string): Promise<PamReply> {
  const headers: Record<string, string> = { authorization: `Bearer ${run.bearer}` };
  if (body !== undefined) headers["content-type"] = "application/json";
  if (key) headers["idempotency-key"] = key;
  const response = await fetch(`${run.runAddress}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : undefined };
}

export async function createElevationWorld(options: { backOffMilliseconds?: number } = {}): Promise<ElevationWorld> {
  const clock = createFakeClock(T0);
  const backendRouter = new BackendRouter();
  const manager = new MockRunManager();
  mountSecurityMonitoringMock(backendRouter, manager);
  mountPrivilegedAccessMock(backendRouter, manager, { clock });
  const server: RunningMockServer = await startMockServer({ backendRouter, manager });

  const siemRun = await startRun(targetFacts["security-monitoring"], server.baseUrl);
  const pamRun = await startRun(targetFacts["privileged-access"], server.baseUrl);
  await callMock(pamRun, "PUT", "/pam/groups", GROUPS);

  const connectorOptions = (run: ConformanceRun) => ({
    address: run.connectorAddress,
    bearer: run.bearer,
    environment: "simulation" as const,
    mode: "simulated" as const,
    limits: quickLimits,
    clock,
  });
  const pam = new PrivilegedAccessConnector(connectorOptions(pamRun));
  const siem = new SecurityMonitoringConnector(connectorOptions(siemRun));

  let counter = 0;
  const deps: ElevationDependencies = {
    store: createInMemoryElevationRecordStore(),
    outbox: createInMemorySecurityEventOutbox(),
    clock,
    newId: () => {
      counter += 1;
      return `00000000-0000-4000-8000-${String(counter).padStart(12, "0")}`;
    },
  };
  const cursors = createInMemoryReadCursorStore();
  const groups = { approverGroupId: GROUPS.approverGroupId, supportGroupId: GROUPS.supportGroupId };
  const backOffMilliseconds = options.backOffMilliseconds ?? 1000;
  const logs: JobLogRecord[] = [];
  const runTeamMessages: string[] = [];
  const jobObservers = { log: (record: JobLogRecord) => void logs.push(record), reportToRunTeam: (message: string) => void runTeamMessages.push(message) };

  const toolIdOf = async (requestId: string): Promise<string> => {
    const accepted = (await deps.store.readSteps(requestId)).find((step) => step.step === "tool_accepted");
    if (!accepted?.toolRequestId) throw new Error("The tool never accepted this request");
    return accepted.toolRequestId;
  };

  return {
    baseUrl: server.baseUrl,
    logs,
    runTeamMessages,
    clock,
    deps,
    cursors,
    pam,
    siem,
    pamRun,
    siemRun,
    stop: () => server.stop(),
    goToMinute(minute) {
      clock.advanceMinutes((T0.getTime() + minute * 60_000 - clock.now().getTime()) / 60_000);
    },
    submit: (body = validBody, requesterId = REQUESTER) => submitElevationRequest(deps, settingsFixture, pam, requesterId, body),
    toolIdOf,
    async approve(requestId, approverId) {
      return callMock(pamRun, "POST", `/pam/requests/${await toolIdOf(requestId)}/approve`, { approverId });
    },
    async deny(requestId, approverId) {
      return callMock(pamRun, "POST", `/pam/requests/${await toolIdOf(requestId)}/deny`, { approverId });
    },
    createInTool: (user, key) => callMock(pamRun, "POST", "/pam/requests", { user, role: LISTED_ROLE, reason: "Made in the tool", minutes: 60 }, key),
    pamCall: (method, path, body) => callMock(pamRun, method, path, body),
    async setPamFault(mode) {
      await callMock(pamRun, "PUT", "/pam/fault", { mode });
    },
    setToolFault: (mode) => setFault(server.baseUrl, pamRun, mode),
    setSiemFault: (mode) => setFault(server.baseUrl, siemRun, mode),
    reconcile: () => reconcileOnce({ ...deps, port: pam, cursors, settings: groups, ...jobObservers }),
    reconcileWithGroups: (otherGroups, reportToRunTeam = jobObservers.reportToRunTeam) =>
      reconcileOnce({ ...deps, port: pam, cursors, settings: otherGroups, log: jobObservers.log, reportToRunTeam }),
    async dispatch() {
      await dispatchSecurityEvents({ outbox: deps.outbox, port: siem, clock, backOffMilliseconds, ...jobObservers });
    },
    async received() {
      return (await callMock(siemRun, "GET", "/siem/events?pageSize=500")).body.events as SecurityEvent[];
    },
    async alerts() {
      return (await callMock(siemRun, "GET", "/siem/alerts?pageSize=500")).body.alerts;
    },
    async siemStatus() {
      return (await callMock(siemRun, "GET", "/siem/status")).body;
    },
    async pamStatus() {
      return (await callMock(pamRun, "GET", "/pam/status")).body;
    },
    async view(requestId) {
      const request = await deps.store.readRequest(requestId);
      if (!request) throw new Error("No such request");
      return deriveElevationView(request, await deps.store.readSteps(requestId), clock.now());
    },
  };
}
