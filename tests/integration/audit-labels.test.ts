// CON-12 against the audit and labels mock (T089; TS-AUD-01 to 04, TS-LBL-02, TS-LBL-04; FR-016, FR-017, FR-019, FR-021,
// NFR-DAT-03, SIM-MCK-16, SYN-SEED-02, IT-113, US3-1 to US3-8, SC-005). Counts and expected text come from the seed and
// the answer key, never from a fixed number.
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AuditLabelsConnector } from "../../connectors/audit-labels";
import { assignCostPerCallUsd } from "../../connectors/audit-labels/limits";
import { SecurityMonitoringConnector } from "../../connectors/security-monitoring";
import { idempotencyKeyForBatch } from "../../connectors/security-monitoring/mapping";
import { BackendRouter } from "../../mocks/shared/backend-router";
import { MockRunManager } from "../../mocks/shared/run-manager";
import { mountAuditLabelsMock } from "../../mocks/sys-010-audit-labels";
import { mountSecurityMonitoringMock } from "../../mocks/sys-011-security-monitoring";
import { levelOfSensitivityLabel, LabelRefused } from "../../packages/security-domain/src/labels/label-mapping";
import { loadSimulationSettings } from "../support/simulation-settings";
import type { AuditEventClassifier } from "../../packages/security-domain/src/events/audit-forwarding";
import type { AuditRecord, DocumentRef, SecurityEvent } from "../../packages/security-domain/src/ports";
import { dispatchSecurityEvents } from "../../services/background/src/jobs/dispatch-security-events";
import { createForwardAuditEvents } from "../../services/background/src/jobs/forward-audit-events";
import { quickLimits, setFault, simulatedOptions, startRun, type ConformanceRun } from "../support/conformance-harness";
import { targetFacts } from "../support/conformance-targets";
import { createInMemorySecurityEventOutbox } from "../support/in-memory-elevation-store";
import { startMockServer, type RunningMockServer } from "../support/start-mock-server";

const audit = targetFacts["audit-labels"];
const monitoring = targetFacts["security-monitoring"];
const SERVICE = "MOCK-TEST-PERSONA";
const READ_ONLY = "MOCK-READONLY-PERSONA";
const SEES_NOTHING = "MOCK-BACKGROUND-SERVICE-PERSONA";
const DAY = 24 * 60 * 60 * 1000;

interface SeedRecord {
  itemId: string;
  kind?: string;
  operation?: string;
  objectItemId?: string;
  scope: string;
  sensitivity: string;
  accessPlant?: boolean;
  permittedViewers: string[];
  mockSeedForm: Record<string, unknown>;
}
const seedRecords = (JSON.parse(readFileSync("data/synthetic/seeds/sys-010.json", "utf8")) as { records: SeedRecord[] }).records;
const auditRows = seedRecords.filter((record) => record.kind === "audit-event" && !record.itemId.startsWith("FAULT-"));
const labelRows = seedRecords.filter((record) => record.kind === "document-labels");
const plantRows = auditRows.filter((record) => record.accessPlant);
const answerKey = JSON.parse(readFileSync("data/synthetic/answer-key/answer-key.json", "utf8")) as Array<{
  itemId: string;
  seededBackends: string[];
  expectedConnectorResults: Array<{ test: string; expected: string }>;
}>;
const settings = loadSimulationSettings();

const idsSeenBy = (persona: string): string[] => auditRows.filter((row) => row.permittedViewers.includes(persona)).map((row) => row.mockSeedForm.id as string);
const documentOf = (row: SeedRecord): DocumentRef => ({ driveId: row.mockSeedForm.driveId as string, itemId: row.mockSeedForm.itemId as string });
const WORD_OF_EVENT: Record<string, string> = {
  "record.read": "read",
  "record.change": "change",
  "record.export": "export",
  "permission.change": "permission_change",
  "admin.action": "admin_action",
};

/** The hub's way to give an audit record its scope and level: from the site address and the label (FR-016). */
const labelOf = (record: AuditRecord) => ({
  scope: record.siteUrl?.split("/").pop() ?? "hub",
  // The seed's labels map to a level; a label the settings do not know is read as restricted, never general.
  sensitivity: levelOfSensitivityLabel(settings, record.sensitivityLabelId ?? "") ?? ("restricted" as const),
});
const classifier: AuditEventClassifier = { classify: async (record) => labelOf(record) };

let server: RunningMockServer;
beforeAll(async () => {
  const backendRouter = new BackendRouter();
  const manager = new MockRunManager();
  mountAuditLabelsMock(backendRouter, manager);
  mountSecurityMonitoringMock(backendRouter, manager);
  server = await startMockServer({ backendRouter, manager });
});
afterAll(async () => {
  await server.stop();
});

function connectorFor(run: ConformanceRun, overrides: Parameters<typeof simulatedOptions>[1] = {}): AuditLabelsConnector {
  // The real clock: the mock stamps its records from the same clock, so the window below holds them.
  return new AuditLabelsConnector({ ...simulatedOptions(run, { clock: { now: () => new Date() }, ...overrides }), labels: settings });
}

const WINDOW = () => ({ start: new Date(Date.now() - DAY).toISOString(), end: new Date(Date.now() + DAY).toISOString() });
/** What a read of one audit event should read as, in the answer key's words (hard-case text for US3-1). */
function expectedText(row: SeedRecord): string {
  return `Taken once as ${row.operation} on ${row.objectItemId}, scope ${row.scope}, sensitivity ${row.sensitivity}`;
}
function describeRead(record: AuditRecord): string {
  return `Taken once as ${WORD_OF_EVENT[record.eventType]} on ${record.objectId}, scope ${labelOf(record).scope}, sensitivity ${labelOf(record).sensitivity}`;
}

describe("TS-AUD-01 SYN-SEED-02 US3-1: the audit events read match the answer key with no differences", () => {
  it("has an answer-key entry for every audit item, saying what its read should give", () => {
    expect(auditRows.length).toBeGreaterThan(0);
    for (const row of auditRows) {
      const entry = answerKey.find((candidate) => candidate.itemId === row.itemId);
      expect(entry?.seededBackends, row.itemId).toEqual(["SYS-010"]);
      expect(entry?.expectedConnectorResults.find((result) => result.test === "US3-1 read audit events")?.expected, row.itemId).toBe(expectedText(row));
    }
  });

  it("reads every event the service may see, once each, and each one matches its answer-key entry", async () => {
    const run = await startRun(audit, server.baseUrl);

    const records = await connectorFor(run).readAuditEvents(WINDOW());

    const itemIdOf = new Map(auditRows.map((row) => [row.mockSeedForm.id as string, row.itemId]));
    const differences: string[] = [];
    for (const record of records) {
      const itemId = itemIdOf.get(record.id);
      const expected = answerKey.find((entry) => entry.itemId === itemId)?.expectedConnectorResults.find((result) => result.test === "US3-1 read audit events")?.expected;
      if (describeRead(record) !== expected) differences.push(`${record.id}: read "${describeRead(record)}", key "${expected}"`);
    }
    expect(differences).toEqual([]);
    expect(records.map((record) => record.id).sort()).toEqual(idsSeenBy(SERVICE).sort());
  });

  it("reads no user principal name and no address: a record names a directory identifier only", async () => {
    const run = await startRun(audit, server.baseUrl);
    const records = await connectorFor(run).readAuditEvents(WINDOW());
    for (const record of records) expect(JSON.stringify(record)).not.toMatch(/@/);
  });
});

describe("TS-AUD-02 SIM-MCK-15 SIM-MCK-16 US3-5: the access plants go to the permitted caller only", () => {
  it("has at least one plant and gives each to the persona it names and to no other", async () => {
    expect(plantRows.length).toBeGreaterThan(0);
    const reader = await startRun(audit, server.baseUrl, READ_ONLY);
    const service = await startRun(audit, server.baseUrl, SERVICE);
    const nobody = await startRun(audit, server.baseUrl, SEES_NOTHING);

    const readByReader = (await connectorFor(reader).readAuditEvents(WINDOW())).map((record) => record.id);
    const readByService = (await connectorFor(service).readAuditEvents(WINDOW())).map((record) => record.id);
    const readByNobody = await connectorFor(nobody).readAuditEvents(WINDOW());

    for (const plant of plantRows) {
      const id = plant.mockSeedForm.id as string;
      expect(readByService.includes(id), `${plant.itemId} service`).toBe(plant.permittedViewers.includes(SERVICE));
      expect(readByReader.includes(id), `${plant.itemId} reader`).toBe(plant.permittedViewers.includes(READ_ONLY));
      expect(readByNobody.map((record) => record.id), `${plant.itemId} nobody`).not.toContain(id);
      // The key says the same, so the seed and the key agree on who may see it.
      const text = answerKey.find((entry) => entry.itemId === plant.itemId)?.expectedConnectorResults.find((result) => result.test === "US3-5 access plant")?.expected;
      const permitted = [SERVICE, READ_ONLY].filter((persona) => plant.permittedViewers.includes(persona));
      const refused = [SERVICE, READ_ONLY].filter((persona) => !plant.permittedViewers.includes(persona));
      expect(text, plant.itemId).toBe(`Returned to ${permitted.join(", ")}; not returned to ${refused.join(", ")}`);
    }
    expect(readByNobody).toEqual([]);
  });

  it("a caller whose key is not a mock key is refused as unauthorised, and reads nothing", async () => {
    const run = await startRun(audit, server.baseUrl);
    const connector = connectorFor(run, { bearer: "eyJhbGciOiJSUzI1NiJ9.eyJzdWIiOiJ4In0.c2ln" });

    await expect(connector.readAuditEvents(WINDOW())).rejects.toMatchObject({ category: "unauthorised" });
  });
});

describe("TS-AUD-03 FR-023 US3-6: throttled waits the time asked, and a duplicate is taken once", () => {
  it("names the wait the tool asked for, makes one request, and reads everything once the fault clears", async () => {
    const run = await startRun(audit, server.baseUrl);
    const connector = connectorFor(run);
    await setFault(server.baseUrl, run, "throttled");

    const failure = await connector.readAuditEvents(WINDOW()).then(() => undefined, (thrown: unknown) => thrown as { category: string; retryAfterMilliseconds: number });

    expect(failure?.category).toBe("throttled");
    expect(failure?.retryAfterMilliseconds).toBeGreaterThanOrEqual(30_000);
    expect(connector.diagnostics().at(-1)).toMatchObject({ outcome: "throttled", retryCount: 0 });
    await setFault(server.baseUrl, run, "none");
    expect((await connector.readAuditEvents(WINDOW())).map((record) => record.id).sort()).toEqual(idsSeenBy(SERVICE).sort());
  });

  it("takes a record that arrives twice once", async () => {
    const run = await startRun(audit, server.baseUrl);
    await setFault(server.baseUrl, run, "duplicate");

    const records = await connectorFor(run).readAuditEvents(WINDOW());

    expect(records.map((record) => record.id).sort()).toEqual(idsSeenBy(SERVICE).sort());
  });

  it("rejects a malformed record, whole, and reports bad data", async () => {
    const run = await startRun(audit, server.baseUrl);
    await setFault(server.baseUrl, run, "bad_data");

    await expect(connectorFor(run).readAuditEvents(WINDOW())).rejects.toMatchObject({ category: "bad_data" });
  });
});

describe("TS-AUD-04 FR-016 FR-021 US3-7: every audit event read is forwarded once to the monitoring mock", () => {
  it("queues each event, then the dispatch job sends each once; the audit mock sends nothing", async () => {
    const auditRun = await startRun(audit, server.baseUrl);
    const monitoringRun = await startRun(monitoring, server.baseUrl);
    const outbox = createInMemorySecurityEventOutbox();
    const clock = { now: () => new Date() };
    const job = createForwardAuditEvents({
      audit: connectorFor(auditRun),
      outbox,
      clock,
      firstWindowStart: new Date(Date.now() - DAY),
      classifier,
    });
    const monitor = new SecurityMonitoringConnector({
      address: monitoringRun.connectorAddress,
      bearer: monitoringRun.bearer,
      environment: "simulation",
      mode: "simulated",
      limits: quickLimits,
      clock,
    });
    const received = async (): Promise<SecurityEvent[]> => {
      const reply = await fetch(`${monitoringRun.runAddress}/siem/events?pageSize=100`, { headers: { authorization: `Bearer ${monitoringRun.bearer}` } });
      return ((await reply.json()) as { events: SecurityEvent[] }).events;
    };

    const first = await job.runOnce();
    expect(first.queued).toBe(idsSeenBy(SERVICE).length);
    // Reading and queuing sent nothing: only the dispatch job sends.
    expect(await received()).toEqual([]);

    await dispatchSecurityEvents({ outbox, clock, port: monitor });
    const sent = await received();
    expect(sent.map((event) => event.detail).sort()).toEqual(idsSeenBy(SERVICE).map((id) => `origin=m365_audit;auditId=${id}`).sort());
    expect(sent.every((event) => event.source === "srih-hub")).toBe(true);

    // The same window read again queues nothing new, and a second dispatch sends nothing.
    expect((await job.runOnce()).queued).toBe(0);
    await dispatchSecurityEvents({ outbox, clock, port: monitor });
    expect(await received()).toHaveLength(sent.length);
    void idempotencyKeyForBatch;
  });

  it("no audit event is sent to an AI target: the catalogue lets no AI system receive the security class (US3-8)", () => {
    const catalogue = parse(readFileSync("governance/semantics/integration-catalogue.yaml", "utf8")) as { systems: Array<{ id: string; kind: string; data_classes: string[] }> };
    const aiTargets = catalogue.systems.filter((system) => system.kind === "ai");
    expect(aiTargets.length).toBeGreaterThan(0);
    for (const target of aiTargets) expect(target.data_classes, target.id).not.toContain("security");
  });
});

describe("TS-LBL-02 TS-LBL-04 FR-019 NFR-DAT-03 D-LBL: labels are applied and read for the signed-in user", () => {
  const sensitive = "placeholder-label-sensitive";
  const restricted = "placeholder-label-restricted";

  it("applied labels read back identical", async () => {
    const run = await startRun(audit, server.baseUrl);
    const connector = connectorFor(run);
    const caller = { userToken: run.bearer };
    const document = documentOf(labelRows[0]);

    await connector.applyLabels(document, { sensitivityLabelId: restricted, retentionLabelName: settings.retentionLabels[0].displayName }, caller);

    expect(await connector.readLabels(document, caller)).toEqual({ sensitivityLabelId: restricted, retentionLabelName: settings.retentionLabels[0].displayName });
  });

  it("each document's seeded labels are read as the seed holds them, for a caller who may see it", async () => {
    const run = await startRun(audit, server.baseUrl);

    for (const row of labelRows) {
      // One connector for each read: the connector's own limit is 10 requests a second, and a read is two requests.
      const labels = await connectorFor(run).readLabels(documentOf(row), { userToken: run.bearer });
      expect(labels, row.itemId).toEqual({ sensitivityLabelId: row.mockSeedForm.sensitivityLabelId, retentionLabelName: row.mockSeedForm.retentionLabelName });
      const text = answerKey.find((entry) => entry.itemId === row.itemId)?.expectedConnectorResults.find((result) => result.test === "US3-3 read the labels of a document")?.expected;
      expect(text, row.itemId).toBe(`Drive ${row.mockSeedForm.driveId}, item ${row.mockSeedForm.itemId}, sensitivity ${row.sensitivity}`);
    }
  });

  it("a caller who may see the record gets its labels, and another gets not found", async () => {
    const owner = await startRun(audit, server.baseUrl);
    const outsider = await startRun(audit, server.baseUrl, SEES_NOTHING);
    const document = documentOf(labelRows[0]);

    expect((await connectorFor(owner).readLabels(document, { userToken: owner.bearer })).sensitivityLabelId).toBe(labelRows[0].mockSeedForm.sensitivityLabelId);
    await expect(connectorFor(outsider).readLabels(document, { userToken: outsider.bearer })).rejects.toMatchObject({ category: "not_found" });
    await expect(connectorFor(outsider).applyLabels(document, { sensitivityLabelId: restricted }, { userToken: outsider.bearer })).rejects.toMatchObject({ category: "not_found" });
    expect((await connectorFor(owner).readLabels(document, { userToken: owner.bearer })).sensitivityLabelId).toBe(labelRows[0].mockSeedForm.sensitivityLabelId);
  });

  it("a label on a document the hub does not hold is not found", async () => {
    const run = await startRun(audit, server.baseUrl);

    await expect(connectorFor(run).readLabels({ driveId: "SIM-DRIVE-99", itemId: "SIM-ITEM-999" }, { userToken: run.bearer })).rejects.toMatchObject({ category: "not_found" });
  });

  it("decision 3: a label call with no user token is refused before any call, and the mock saw none", async () => {
    const run = await startRun(audit, server.baseUrl);
    const connector = connectorFor(run);
    const before = (await (await fetch(`${run.runAddress}/m365/status`, { headers: { authorization: `Bearer ${run.bearer}` } })).json()) as { labelAssignCalls: number };

    await expect(connector.applyLabels(documentOf(labelRows[0]), { sensitivityLabelId: sensitive }, { userToken: "" })).rejects.toBeInstanceOf(LabelRefused);
    await expect(connector.readLabels(documentOf(labelRows[0]), { userToken: "" })).rejects.toMatchObject({ reason: "no_user_context" });

    const after = (await (await fetch(`${run.runAddress}/m365/status`, { headers: { authorization: `Bearer ${run.bearer}` } })).json()) as { labelAssignCalls: number };
    expect(after.labelAssignCalls).toBe(before.labelAssignCalls);
  });

  it("TS-LBL-03 decision 5: a label that is not on a list is refused before any call and the document is unchanged", async () => {
    const run = await startRun(audit, server.baseUrl);
    const connector = connectorFor(run);
    const caller = { userToken: run.bearer };
    const document = documentOf(labelRows[0]);
    const before = await connector.readLabels(document, caller);
    const callsBefore = connector.diagnostics().length;

    await expect(connector.applyLabels(document, { sensitivityLabelId: "label-made-up" }, caller)).rejects.toMatchObject({ reason: "unmapped_sensitivity_label" });
    await expect(connector.applyLabels(document, { retentionLabelName: "placeholder-retention-record" }, caller))
      .rejects.toMatchObject({ reason: "retention_label_not_on_list", message: expect.stringMatching(/never applies a retention label that declares a record/) });

    expect(await connector.readLabels(document, caller)).toEqual(before);
    // Only the two refusals and the read were noted: no call went out for either refusal.
    expect(connector.diagnostics().slice(callsBefore).map((note) => note.outcome)).toEqual(["unmapped_sensitivity_label", "retention_label_not_on_list", "success"]);
  });

  it("decision 4: assign is counted as metered, costs nothing in simulated mode, and is refused at the month's cap before it is called", async () => {
    const run = await startRun(audit, server.baseUrl);
    const connector = connectorFor(run, { limits: { ...quickLimits, monthlyLabelCallCap: 2 } });
    const caller = { userToken: run.bearer };
    const document = documentOf(labelRows[0]);

    await connector.applyLabels(document, { sensitivityLabelId: restricted }, caller);
    await connector.applyLabels(document, { sensitivityLabelId: restricted }, caller);
    await expect(connector.applyLabels(document, { sensitivityLabelId: restricted }, caller)).rejects.toMatchObject({ reason: "call_cap_reached" });

    expect(connector.labelCallsThisMonth()).toBe(2);
    expect(connector.labelCostThisMonthUsd()).toBe(0);
    const status = (await (await fetch(`${run.runAddress}/m365/status`, { headers: { authorization: `Bearer ${run.bearer}` } })).json()) as { labelAssignCalls: number };
    expect(status.labelAssignCalls).toBe(2);
    expect(connector.diagnostics().at(-1)?.outcome).toBe("call_cap_reached");
  });

  it("decision 4: the count starts again in a new month, and sandbox and live price a call at USD 0.00185", async () => {
    const run = await startRun(audit, server.baseUrl);
    let now = new Date("2026-12-31T23:00:00.000Z");
    const connector = connectorFor(run, { limits: { ...quickLimits, monthlyLabelCallCap: 1 }, clock: { now: () => now } });
    const caller = { userToken: run.bearer };

    await connector.applyLabels(documentOf(labelRows[0]), { sensitivityLabelId: restricted }, caller);
    await expect(connector.applyLabels(documentOf(labelRows[0]), { sensitivityLabelId: restricted }, caller)).rejects.toMatchObject({ reason: "call_cap_reached" });
    now = new Date("2027-01-01T00:30:00.000Z");
    await connector.applyLabels(documentOf(labelRows[0]), { sensitivityLabelId: restricted }, caller);

    expect(connector.labelCallsThisMonth()).toBe(1);
    expect(assignCostPerCallUsd("simulated")).toBe(0);
    expect(assignCostPerCallUsd("sandbox")).toBe(0.00185);
    expect(assignCostPerCallUsd("live")).toBe(0.00185);
  });

  it("lists the configured labels from the settings in every mode, with no call", async () => {
    const run = await startRun(audit, server.baseUrl);
    for (const connector of [connectorFor(run), connectorFor(run, { environment: "sandbox", mode: "sandbox" })]) {
      expect(await connector.listSensitivityLabels()).toEqual(settings.sensitivityLabels.map((label) => ({ id: label.id, name: label.name })));
      expect(await connector.listRetentionLabels()).toEqual(settings.retentionLabels);
    }
    expect(connectorFor(run).diagnostics()).toEqual([]);
  });

  it("a justification is passed for a lowered label and the label is lowered; without it the tool refuses", async () => {
    const run = await startRun(audit, server.baseUrl);
    const connector = connectorFor(run);
    const caller = { userToken: run.bearer };
    const document = documentOf(labelRows[0]);
    await connector.applyLabels(document, { sensitivityLabelId: restricted }, caller);

    await expect(connector.applyLabels(document, { sensitivityLabelId: "placeholder-label-general" }, caller)).rejects.toMatchObject({ category: "bad_data" });
    await connector.applyLabels(document, { sensitivityLabelId: "placeholder-label-general", justificationText: "Reviewed by the owner" }, caller);

    expect((await connector.readLabels(document, caller)).sensitivityLabelId).toBe("placeholder-label-general");
    expect(JSON.stringify(connector.diagnostics())).not.toContain("Reviewed by the owner");
  });
});
