// What each call to the product reports (FR-017, CF-11; contracts/saas-ports.md "Telemetry"): one span and three
// metrics. They have no room for a payload, field value or credential. The repository has no telemetry package, so a
// simulated sink writes them as JSON lines.

export interface SaasCallLabels {
  target: "CON-23";
  operation: string;
  /** `success`, or the shared error category. */
  outcome: string;
}

export type SaasSpan = SaasCallLabels & {
  name: "saas.call";
  durationMilliseconds: number;
  retryCount: number;
  requestIdentifier: string;
};

export type SaasMetric = SaasCallLabels & {
  name: "saas.calls" | "saas.call.duration" | "saas.call.retries";
  value: number;
};

export interface SaasTelemetry {
  span(span: SaasSpan): void;
  metric(metric: SaasMetric): void;
}

export interface FinishedSaasCall {
  operation: string;
  outcome: string;
  durationMilliseconds: number;
  retryCount: number;
  requestIdentifier: string;
}

export function reportSaasCall(telemetry: SaasTelemetry, call: FinishedSaasCall): void {
  const { operation, outcome, durationMilliseconds, retryCount, requestIdentifier } = call;
  const labels: SaasCallLabels = { target: "CON-23", operation, outcome };
  telemetry.span({ name: "saas.call", ...labels, durationMilliseconds, retryCount, requestIdentifier });
  telemetry.metric({ name: "saas.calls", value: 1, ...labels });
  telemetry.metric({ name: "saas.call.duration", value: durationMilliseconds, ...labels });
  telemetry.metric({ name: "saas.call.retries", value: retryCount, ...labels });
}

export const NO_TELEMETRY: SaasTelemetry = { span: () => undefined, metric: () => undefined };

/** The simulated sink: one JSON line for the span and one for each metric. */
export function createJsonLineTelemetry(write: (line: string) => void): SaasTelemetry {
  return { span: (span) => write(JSON.stringify(span)), metric: (metric) => write(JSON.stringify(metric)) };
}
