// One request id runs from the gateway, through the connector, to the store; no log holds a record value or a
// token (T-RID-01; FR-012, SIM-MCK-12).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createRecordsGateway } from "../../services/bff/src/records/records-gateway";
import type { ConnectorDiagnostic } from "../../connectors/shared/request-context";
import { sample } from "../support/records-samples";
import { requestLogOf, startConnectorHarness, type ConnectorHarness } from "../support/records-connector-harness";

const REQUEST_ID = "22222222-2222-4222-8222-222222222222";
const SECRET_VALUE = "Confidential-Marker-Value-77";
const diagnostics: ConnectorDiagnostic[] = [];
const gatewayLog: { operation: string; requestIdentifier: string }[] = [];
let harness: ConnectorHarness;
beforeAll(async () => { harness = await startConnectorHarness({}, { onDiagnostic: (entry) => { diagnostics.push(entry); } }); });
afterAll(async () => { await harness.close(); });

describe("T-RID-01 the request id is the same at every hop", () => {
  it("shows it in the gateway log, the connector diagnostic and the mock's request log", async () => {
    const token = harness.running.run.tokens["SEED-USER-004"];
    const gateway = createRecordsGateway(harness.connector, (entry) => { gatewayLog.push(entry); });
    const bound = gateway.forUser({ reference: "SEED-USER-004", token }, REQUEST_ID);

    const saved = await bound.createRecord("issue", sample.issue({ title: SECRET_VALUE }));
    expect(saved.status).toBe("success");

    expect(gatewayLog.map((entry) => entry.requestIdentifier)).toEqual([REQUEST_ID]);
    expect(diagnostics.filter((entry) => entry.operation === "createRecord").map((entry) => entry.requestIdentifier)).toEqual([REQUEST_ID]);
    expect(requestLogOf(harness).filter((entry) => entry.requestIdentifier === REQUEST_ID).length).toBeGreaterThan(0);
  });

  it("holds no record value and no token in any of the three", () => {
    const token = harness.running.run.tokens["SEED-USER-004"];
    const everything = JSON.stringify([gatewayLog, diagnostics, requestLogOf(harness)]);
    expect(everything).not.toContain(SECRET_VALUE);
    expect(everything).not.toContain(token);
    expect(everything).not.toContain("MOCK-TOKEN-");
  });

  it("gives a diagnostic its target, outcome, duration and retry count", () => {
    expect(diagnostics.at(-1)).toMatchObject({ target: "CON-08", outcome: "success", retryCount: 0, omittedFieldNames: [] });
    expect(diagnostics.at(-1)?.durationMilliseconds).toBeGreaterThanOrEqual(0);
  });
});
