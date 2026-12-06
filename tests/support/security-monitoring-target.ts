// What the conformance tests need to run CON-13 against the monitoring mock: how to mount the mock,
// build the connector, make one sample call, read the mock's state, and run the dispatch job.
import { SecurityMonitoringConnector } from "../../connectors/security-monitoring";
import { idempotencyKeyForBatch } from "../../connectors/security-monitoring/mapping";
import { mountSecurityMonitoringMock } from "../../mocks/sys-011-security-monitoring";
import { dispatchSecurityEvents } from "../../services/background/src/jobs/dispatch-security-events";
import type { SecurityEvent } from "../../packages/security-domain/src/ports";
import type {
  ConformanceConnector,
  ConformanceConnectorOptions,
  DispatchHooks,
  SampleOptions,
  TargetHooks,
} from "./conformance-targets";
import { eventOf, timeAfter } from "./security-event-fixtures";

/** The three events of the sample call. The same every time, so a repeat of the call is a repeat of the same batch. */
const SAMPLE_EVENT_KEYS = ["sample:1", "sample:2", "sample:3"];

function sampleEvents(): SecurityEvent[] {
  return SAMPLE_EVENT_KEYS.map((_key, index) => eventOf({
    record: { table: "pack_item", id: `SAMPLE-ITEM-${index + 1}` },
    time: timeAfter(index),
  }));
}

function buildConnector(options: ConformanceConnectorOptions): SecurityMonitoringConnector {
  return new SecurityMonitoringConnector({
    address: options.address,
    bearer: options.bearer,
    environment: options.environment,
    mode: options.mode,
    limits: options.limits,
    clock: options.clock,
  });
}

/** Reads from the mock's own routes with the run's credential. */
async function readFromMock(run: { runAddress: string; bearer: string }, path: string): Promise<unknown> {
  const response = await fetch(`${run.runAddress}${path}`, { headers: { authorization: `Bearer ${run.bearer}` } });
  if (response.status !== 200) throw new Error(`The monitoring mock answered ${response.status} for ${path}`);
  return response.json();
}

function connectorFor(options: ConformanceConnectorOptions): ConformanceConnector {
  const connector = buildConnector(options);
  // The run address is the connector's address in simulated mode (the address suffix is empty).
  const run = { runAddress: options.address, bearer: options.bearer };

  return {
    health: () => connector.health(),
    capabilities: () => connector.capabilities(),
    diagnostics: () => connector.diagnostics(),
    async exerciseSample(sample: SampleOptions = {}) {
      const events = sampleEvents();
      // Fields a caller tries to add: the connector must drop them before anything is sent.
      const withExtras = events.map((event) => ({ ...event, ...sample.extraFields }));
      await connector.sendEvents(withExtras, idempotencyKeyForBatch(SAMPLE_EVENT_KEYS), { requestIdentifier: sample.requestIdentifier });

      const held = await readFromMock(run, "/siem/events?pageSize=500") as { events: SecurityEvent[] };
      return {
        sentItemIds: events.map((event) => event.record.id),
        takenItemIds: held.events.map((event) => event.record.id),
      };
    },
  };
}

export const securityMonitoringHooks: TargetHooks = {
  mountMock: (router, runs) => mountSecurityMonitoringMock(router, runs),
  createConnector: connectorFor,
  async readMockState(run) {
    return {
      events: await readFromMock(run, "/siem/events?pageSize=500"),
      alerts: await readFromMock(run, "/siem/alerts?pageSize=500"),
      receivedFields: await readFromMock(run, "/siem/received-fields"),
    };
  },
};

export const securityMonitoringDispatchHooks: DispatchHooks = {
  createPort: buildConnector,
  async runDispatchOnce(dependencies) {
    await dispatchSecurityEvents(dependencies);
  },
};
