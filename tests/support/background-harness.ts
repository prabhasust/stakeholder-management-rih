// Starts the background service for a test with a fake clock, the stand-ins and (by default) the flows mock
// with CON-09 in front of it. Test code only.
import { randomUUID } from "node:crypto";
import { InMemoryNotificationSink } from "../../services/background/src/adapters/in-memory-notification-sink";
import type { Job, JobRunContext, TriggerRule } from "../../services/background/src/domain/job";
import { createSafeLogger } from "../../services/background/src/domain/safe-log";
import type { CallerVerifier } from "../../services/background/src/domain/ports/caller-verifier";
import type { Clock } from "../../services/background/src/domain/ports/clock";
import type { RunHistoryStore } from "../../services/background/src/domain/ports/run-history-store";
import type { WorkItemStore } from "../../services/background/src/domain/ports/work-item-store";
import type { SupportAlertSink } from "../../services/background/src/domain/ports/support-alert-sink";
import { startBackgroundService, type BackgroundService, type SyntheticItemSpec } from "../../services/background/src/main";
import type { TargetLimits } from "../../connectors/shared/types";
import { createPowerAutomateConnector, type PowerAutomateConnector } from "../../connectors/power-automate";
import { createAuditLogDouble, createCon13Double, type AuditLogDouble, type Con13Double } from "../stand-ins/con-13-and-audit-log-double";
import { createMockTokenCallerVerifier, type MockTokenCallerVerifier } from "../stand-ins/mock-token-caller-verifier";
import { createAccessDecisionSource } from "../../services/background/src/adapters/access-decision-source";
import { seededGroupsOfRole, seededSettingsStore } from "./seeded-access-settings";
import { createTestElevation, type TestElevation } from "../stand-ins/test-elevation";
import { createTestHubUserList, type TestHubUserList } from "../stand-ins/test-hub-user-list";
import { ENVIRONMENT_NAME, startFlowsMock, type FlowsMockHarness } from "./flows-mock-harness";
import { testLimits } from "./con-09-test-kit";

export interface TestClock extends Clock {
  advance(milliseconds: number): void;
  set(date: string): void;
}

/** A clock that moves only when a test or a wait moves it. */
export function createTestClock(start: string): TestClock {
  let current = Date.parse(start);
  return {
    now: () => new Date(current),
    async wait(milliseconds) {
      current += milliseconds;
    },
    advance(milliseconds) {
      current += milliseconds;
    },
    set(date) {
      current = Date.parse(date);
    },
  };
}

export interface HarnessOptions {
  rule?: TriggerRule;
  withFlowsMock?: boolean;
  rateLimitPerMinute?: number;
  items?: (context: JobRunContext) => SyntheticItemSpec[];
  extraJobs?: Job[];
  clockStart?: string;
  anchor?: string;
  everyMinutes?: number;
  hubUsers?: string[];
  systemAcceptsGeneral?: boolean;
  connectorLimits?: Partial<TargetLimits>;
  stores?: { runHistory?: RunHistoryStore; workItems?: WorkItemStore; alerts?: SupportAlertSink };
  clock?: TestClock;
  flows?: FlowsMockHarness;
  schedulerIntervalMilliseconds?: number | false;
  /** Called before every request CON-09 sends. A test uses it to set a fault part-way or to hold a run open. */
  fetchHook?: (call: { method: string; url: string; count: number }) => void | Promise<void>;
}

export interface ServiceHarness {
  service: BackgroundService;
  baseUrl: string;
  clock: TestClock;
  verifier: MockTokenCallerVerifier;
  audit: AuditLogDouble;
  con13: Con13Double;
  hubUsers: TestHubUserList;
  elevation: TestElevation;
  /** What the service handed to the notification port. Nothing is sent anywhere. */
  notifications: InMemoryNotificationSink;
  /** Every log line the service wrote. */
  logLines: string[];
  flows?: FlowsMockHarness;
  connector?: PowerAutomateConnector;
  bearer: { scenarioEngine: string; testRunner: string; administrator: string; hubUser: string; support: string };
  call(method: "GET" | "POST", path: string, options?: CallOptions): Promise<{ status: number; headers: Headers; body: unknown }>;
  stop(): Promise<void>;
}

export interface CallOptions {
  /** The bearer value to send; pass "" to send none. */
  bearer?: string;
  body?: unknown;
  /** Defaults to a fresh key; pass null to send none. */
  idempotencyKey?: string | null;
  headers?: Record<string, string>;
}

export async function startServiceHarness(options: HarnessOptions = {}): Promise<ServiceHarness> {
  const rule = options.rule ?? "simulation";
  const clock = options.clock ?? createTestClock(options.clockStart ?? "2026-12-01T00:00:00.000Z");
  const flows = options.flows ?? (options.withFlowsMock === false ? undefined : await startFlowsMock());
  const verifier = createMockTokenCallerVerifier();
  const audit = createAuditLogDouble();
  const con13 = createCon13Double({ systemAcceptsGeneral: options.systemAcceptsGeneral ?? true });
  const hubUsers = createTestHubUserList(options.hubUsers ?? []);
  const elevation = createTestElevation();
  let flowCalls = 0;
  const hookedFetch = (async (input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => {
    flowCalls += 1;
    await options.fetchHook?.({ method: init?.method ?? "GET", url: String(input), count: flowCalls });
    return fetch(input, init);
  }) as typeof fetch;
  const connector = flows
    ? createPowerAutomateConnector({
      mode: "simulated",
      environment: "simulation",
      baseUrl: flows.baseUrl,
      environmentName: ENVIRONMENT_NAME,
      limits: { ...testLimits, ...options.connectorLimits },
      credentialSource: { getCredential: async () => flows.credential },
      fetchFn: hookedFetch,
      now: () => clock.now().getTime(),
      wait: (milliseconds) => clock.wait(milliseconds),
    })
    : undefined;

  // A client environment must not run on the mock-token verifier, so the client rule uses a verifier that
  // reports `real` and delegates to the stand-in. It is a test double built here, outside services/.
  const serviceVerifier: CallerVerifier = rule === "client"
    ? { kind: "real", verify: (bearer) => verifier.verify(bearer) }
    : verifier;

  const notifications = new InMemoryNotificationSink();
  const logLines: string[] = [];
  const service = await startBackgroundService({
    verifier: serviceVerifier,
    auditLog: audit,
    alertDelivery: con13,
    hubUsers,
    elevation,
    // F-006 (FR-025): job actions are decided from the token's groups and the seeded access settings.
    access: createAccessDecisionSource({ settingsStore: seededSettingsStore() }),
    notifications,
    logger: createSafeLogger((line) => logLines.push(line)),
    env: {
      ENVIRONMENT_PROFILE: rule === "client" ? "client" : "simulation",
      JOB_TRIGGER_RULE: rule,
      ...(options.rateLimitPerMinute === undefined ? {} : { JOB_CONTROL_RATE_LIMIT_PER_MINUTE: String(options.rateLimitPerMinute) }),
      SYNTHETIC_TEST_JOB_ANCHOR: options.anchor ?? "2026-12-01T01:00:00.000Z",
      SYNTHETIC_TEST_JOB_EVERY_MINUTES: String(options.everyMinutes ?? 60),
    },
    port: 0,
    clock,
    flowRunner: connector,
    syntheticItems: options.items,
    jobs: options.extraJobs,
    stores: options.stores,
    schedulerIntervalMilliseconds: options.schedulerIntervalMilliseconds ?? false,
  });

  const baseUrl = `http://127.0.0.1:${service.port}`;
  const bearer = {
    scenarioEngine: verifier.issueToken("scenario-engine"),
    testRunner: verifier.issueToken("test-runner"),
    // Each person carries the groups of a seeded user holding that role, so F-006's decision gives the role's rights.
    administrator: verifier.issueToken("hub-administrator", "user-admin-1", seededGroupsOfRole("hub_administrator")),
    hubUser: verifier.issueToken("hub-user", "user-1", seededGroupsOfRole("engager", true)),
    support: verifier.issueToken("ust-support", "user-support-1", seededGroupsOfRole("support_admin")),
  };

  return {
    service,
    baseUrl,
    clock,
    verifier,
    audit,
    con13,
    hubUsers,
    elevation,
    notifications,
    logLines,
    flows,
    connector,
    bearer,
    async call(method, path, callOptions = {}) {
      const headers: Record<string, string> = {
        ...(callOptions.bearer === undefined || callOptions.bearer === "" ? {} : { authorization: `Bearer ${callOptions.bearer}` }),
        ...(method === "POST" && callOptions.idempotencyKey !== null ? { "idempotency-key": callOptions.idempotencyKey ?? randomUUID() } : {}),
        ...(callOptions.body === undefined ? {} : { "content-type": "application/json" }),
        ...callOptions.headers,
      };
      const response = await fetch(`${baseUrl}${path}`, {
        method,
        headers,
        body: callOptions.body === undefined ? undefined : JSON.stringify(callOptions.body),
      });
      const text = await response.text();
      let body: unknown = text;
      try {
        body = text === "" ? undefined : JSON.parse(text);
      } catch {
        body = text;
      }
      return { status: response.status, headers: response.headers, body };
    },
    async stop() {
      await service.stop();
      if (!options.flows) await flows?.stop();
    },
  };
}
