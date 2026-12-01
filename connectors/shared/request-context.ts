// Request correlation and payload-free diagnostics for FR-005.
import { randomUUID } from "node:crypto";

export interface RequestContext {
  requestIdentifier: string;
  correlationIdentifier?: string;
}

export interface ConnectorDiagnostic {
  target: string;
  operation: string;
  outcome: string;
  durationMilliseconds: number;
  retryCount: number;
  omittedFieldNames: string[];
  requestIdentifier: string;
  correlationIdentifier?: string;
}

/** Creates one UUID v4 request identifier and preserves caller correlation. */
export function createRequestContext(callerCorrelationIdentifier?: string): RequestContext {
  return {
    requestIdentifier: randomUUID(),
    correlationIdentifier: callerCorrelationIdentifier,
  };
}

/** Builds diagnostics with no payload or credential values. */
export function createPayloadFreeDiagnostic(input: {
  target: string;
  operation: string;
  outcome: string;
  durationMilliseconds: number;
  retryCount: number;
  omittedFieldNames?: string[];
  requestIdentifier: string;
  correlationIdentifier?: string;
}): ConnectorDiagnostic {
  return {
    target: input.target,
    operation: input.operation,
    outcome: input.outcome,
    durationMilliseconds: input.durationMilliseconds,
    retryCount: input.retryCount,
    omittedFieldNames: input.omittedFieldNames ?? [],
    requestIdentifier: input.requestIdentifier,
    correlationIdentifier: input.correlationIdentifier,
  };
}
