// F-041 T043: T-TEL-01, one span and three metrics for each call, holding no payload (FR-017, CF-11).
import { randomUUID } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import type { SaasMetric, SaasSpan } from "../../connectors/saas-product/telemetry";
import type { SendableRecord } from "../../packages/saas-domain/ports";
import { seedSourceRecord, startSaasHarness, type SaasHarness } from "../helpers/saas-harness";
import { TEST_SERVICE_KEY } from "../helpers/saas-mock-harness";

let harness: SaasHarness;

afterEach(async () => {
  await harness?.close();
});

const record = seedSourceRecord("COM-001") as SendableRecord;

describe("T-TEL-01 a retried call", () => {
  it("gives one span and the three metrics, and no field value or credential in any of them", async () => {
    const spans: SaasSpan[] = [];
    const metrics: SaasMetric[] = [];
    harness = await startSaasHarness({
      connector: { telemetry: { span: (span) => spans.push(span), metric: (metric) => metrics.push(metric) } },
    });
    harness.server.manager.setFault(harness.server.runId, "throttled");
    const context = harness.context();

    await harness.connector.sendRecord(context, { sendRequestId: randomUUID(), record });

    const labels = { target: "CON-23", operation: "sendRecord", outcome: "throttled" };
    expect(spans).toStrictEqual([{
      name: "saas.call", ...labels, durationMilliseconds: expect.any(Number), retryCount: 2,
      requestIdentifier: context.requestContext.requestIdentifier,
    }]);
    expect(metrics).toStrictEqual([
      { name: "saas.calls", value: 1, ...labels },
      { name: "saas.call.duration", value: spans[0]!.durationMilliseconds, ...labels },
      { name: "saas.call.retries", value: 2, ...labels },
    ]);
    const everything = JSON.stringify([spans, metrics]);
    for (const secretOrValue of [record.title!, record.date!, TEST_SERVICE_KEY]) expect(everything).not.toContain(secretOrValue);
  }, 20_000);
});
