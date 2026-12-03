// Feedback pr-1 item 2 (FR-016, FR-021, FR-010): a forwarded audit event takes its scope and sensitivity from the
// record it refers to, read on the server through CON-08 (the records mock behind it). A record that cannot be
// read or found is labelled restricted and the detail says so; nothing falls back to general.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { SecurityMonitoringConnector } from "../../connectors/security-monitoring";
import type { AuditLabelsPort, AuditRecord, SecurityEvent } from "../../packages/security-domain/src/ports";
import { createRecordAuditClassifier } from "../../services/background/src/adapters/record-audit-classifier";
import { dispatchSecurityEvents } from "../../services/background/src/jobs/dispatch-security-events";
import { createForwardAuditEvents } from "../../services/background/src/jobs/forward-audit-events";
import { MockRunManager } from "../../mocks/shared/run-manager";
import { BackendRouter } from "../../mocks/shared/backend-router";
import { mountSecurityMonitoringMock } from "../../mocks/sys-011-security-monitoring";
import { quickLimits, startRun } from "../support/conformance-harness";
import { targetFacts } from "../support/conformance-targets";
import { createInMemorySecurityEventOutbox } from "../support/in-memory-elevation-store";
import { startConnectorHarness, type ConnectorHarness } from "../support/records-connector-harness";
import { EXECUTIVE_USER_ID } from "../support/records-samples";
import { startMockServer, type RunningMockServer } from "../support/start-mock-server";

const monitoring = targetFacts["security-monitoring"];
// A seeded user cleared to restricted, who acts for the hub service in simulation (as in dataverse-adapters.test.ts).
const HUB_SERVICE = "SEED-USER-004";
const NOT_CLEARED = "SEED-USER-005";
const NOW = new Date("2026-12-01T09:00:00.000Z");

let harness: ConnectorHarness;
let server: RunningMockServer;
beforeAll(async () => {
  harness = await startConnectorHarness();
  const backendRouter = new BackendRouter();
  const manager = new MockRunManager();
  mountSecurityMonitoringMock(backendRouter, manager);
  server = await startMockServer({ backendRouter, manager });
});
afterAll(async () => {
  await harness.close();
  await server.stop();
});

function auditRecord(id: string, objectId: string): AuditRecord {
  return { id, at: NOW.toISOString(), operation: "FileAccessed", eventType: "record.read", userId: "SYN-USER-1", objectId };
}

async function createDocument(driveItemId: string, scope: string, sensitivity: string): Promise<void> {
  const created = await harness.connector.createRecord(harness.as(HUB_SERVICE), "document", {
    title: `Synthetic document ${driveItemId}`, url: `https://synthetic.invalid/${driveItemId}`, driveItemId,
    scope, sensitivity, responsiblePerson: EXECUTIVE_USER_ID,
  });
  expect(created.status).toBe("success");
}

/** Reads one audit record through the whole path: classify, queue, dispatch to the monitoring mock; returns what the mock got. */
async function forwardedTo(records: AuditRecord[], persona = HUB_SERVICE): Promise<SecurityEvent[]> {
  const run = await startRun(monitoring, server.baseUrl);
  const outbox = createInMemorySecurityEventOutbox();
  const clock = { now: () => NOW };
  const audit = { readAuditEvents: async () => records } as unknown as AuditLabelsPort;
  const classifier = createRecordAuditClassifier({ port: harness.connector, callContext: () => harness.as(persona) });
  await createForwardAuditEvents({ audit, outbox, clock, firstWindowStart: new Date(NOW.getTime() - 1000), classifier }).runOnce();
  const monitor = new SecurityMonitoringConnector({ address: run.connectorAddress, bearer: run.bearer, environment: "simulation", mode: "simulated", limits: quickLimits, clock });
  await dispatchSecurityEvents({ outbox, clock, port: monitor });
  const reply = await fetch(`${run.runAddress}/siem/events?pageSize=100`, { headers: { authorization: `Bearer ${run.bearer}` } });
  return ((await reply.json()) as { events: SecurityEvent[] }).events;
}

describe("FR-016 FR-021: a forwarded audit event carries the sensitivity of the record it refers to", () => {
  it("a read of a restricted document reaches the monitoring mock labelled restricted, with the record's scope", async () => {
    await createDocument("SIM-ITEM-R1", "network", "restricted");

    const [event] = await forwardedTo([auditRecord("AUD-R1", "SIM-ITEM-R1")]);

    expect(event).toMatchObject({ sensitivity: "restricted", scope: "network", detail: "origin=m365_audit;auditId=AUD-R1" });
  });

  it("a read of a general document is labelled general", async () => {
    await createDocument("SIM-ITEM-G1", "retail-facing", "general");

    const [event] = await forwardedTo([auditRecord("AUD-G1", "SIM-ITEM-G1")]);

    expect(event).toMatchObject({ sensitivity: "general", scope: "retail-facing" });
  });

  it("an unknown record is labelled restricted and the detail code says it was not found", async () => {
    const [event] = await forwardedTo([auditRecord("AUD-U1", "SIM-ITEM-NOBODY")]);

    expect(event.sensitivity).toBe("restricted");
    expect(event.detail).toBe("origin=m365_audit;auditId=AUD-U1;action=restricted_record_not_found");
  });

  it("a record the service may not read is labelled restricted: the store shows it nothing", async () => {
    await createDocument("SIM-ITEM-R2", "network", "restricted");

    const [event] = await forwardedTo([auditRecord("AUD-R2", "SIM-ITEM-R2")], NOT_CLEARED);

    expect(event.sensitivity).toBe("restricted");
    expect(event.detail).toContain("action=restricted_record_not_found");
  });

  it("a record that cannot be read because the store is down is labelled restricted and the detail code says so", async () => {
    harness.running.setFault("down");
    try {
      const [event] = await forwardedTo([auditRecord("AUD-D1", "SIM-ITEM-R1")]);

      expect(event.sensitivity).toBe("restricted");
      expect(event.detail).toBe("origin=m365_audit;auditId=AUD-D1;action=restricted_record_unreadable");
    } finally {
      harness.running.setFault("none");
    }
  });

  it("reads the record on the server with one narrow lookup: only the item, scope and sensitivity are asked for", async () => {
    const asked: Array<string[] | undefined> = [];
    const spy = new Proxy(harness.connector, {
      get(target, name, receiver) {
        if (name !== "listRecords") return Reflect.get(target, name, receiver);
        return (context: never, table: never, query: { fields?: string[] }) => {
          asked.push(query.fields);
          return target.listRecords(context, table, query as never);
        };
      },
    });
    const classifier = createRecordAuditClassifier({ port: spy, callContext: () => harness.as(HUB_SERVICE) });

    const label = await classifier.classify(auditRecord("AUD-R3", "SIM-ITEM-R1"));

    expect(label).toEqual({ scope: "network", sensitivity: "restricted" });
    expect(asked).toEqual([["driveItemId", "scope", "sensitivity"]]);
  });
});
