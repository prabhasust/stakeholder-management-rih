// F-042 T031 (T-RID-01; FR-016, NFR-INT-07, SIM-CON-07): one request identifier follows a call from the connector's diagnostic to the
// mock's request log, for each of the three connectors. The gateways' log lines carry it too (tests/integration/warehouse-load.test.ts,
// report-push.test.ts and reference-read.test.ts). It is sent as `x-ms-client-request-id` and never holds a token or a value.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { ConnectorDiagnostic } from "../../connectors/shared/request-context";
import { databaseConnectorFor } from "../helpers/database-connector-harness";
import { reportingConnectorFor } from "../helpers/reporting-connector-harness";
import { contextFor, warehouseConnectorFor, type Captured } from "../helpers/wider-backend-harness";
import { callWider, startDatabaseMock, startReportingMock, startWarehouseMock, type WiderTarget } from "../helpers/wider-mock-harness";

interface Started { target: WiderTarget; close(): Promise<void> }
interface Subject {
  name: string;
  operation: string;
  start(): Promise<Started>;
  call(started: Started, requestIdentifier: string): Promise<Captured>;
}

const subjects: Subject[] = [
  {
    name: "CON-24 warehouse", operation: "readLoadStatus", start: () => startWarehouseMock(),
    call: async (started, id) => { const { connector, captured } = warehouseConnectorFor(started as never); await connector.readLoadStatus(contextFor(started.target, { requestIdentifier: id }), "LOAD-RID"); return captured; },
  },
  {
    name: "CON-25 reference database", operation: "readReferencePage", start: () => startDatabaseMock(),
    call: async (started, id) => { const { connector, captured } = databaseConnectorFor(started as never); await connector.readReferencePage(contextFor(started.target, { requestIdentifier: id }), { table: "sites" }); return captured; },
  },
  {
    name: "CON-26 reporting tool", operation: "readReportStatus", start: () => startReportingMock(),
    call: async (started, id) => { const { connector, captured } = reportingConnectorFor(started as never); await connector.readReportStatus(contextFor(started.target, { requestIdentifier: id }), "RPT-EXEC-001"); return captured; },
  },
];

describe.each(subjects)("T-RID-01 $name", (subject) => {
  let started: Started;
  beforeAll(async () => { started = await subject.start(); });
  afterAll(async () => { await started.close(); });

  it("has the request identifier in its diagnostic and in the mock's request log, and no token in either", async () => {
    const id = randomUUID();
    const captured = await subject.call(started, id);
    const diagnostic = captured.diagnostics.find((entry: ConnectorDiagnostic) => entry.requestIdentifier === id);
    expect(diagnostic?.operation).toBe(subject.operation);
    const log = (await callWider(started.target, "GET", "/_srih/status")).json.requests as unknown[];
    const seen = JSON.stringify(log);
    expect(seen).toContain(id);
    expect(seen).not.toMatch(/bearer|eyJ[A-Za-z0-9_-]{10,}/i);
    expect(JSON.stringify(captured.diagnostics)).not.toMatch(/bearer|eyJ[A-Za-z0-9_-]{10,}/i);
  });
});
