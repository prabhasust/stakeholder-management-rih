// The factory of the public-sources connectors (FR-009, FR-014, SIM-CON-01, NFR-INT-07). This is the only file that
// reads the connector mode: it asks `decideMode` once and gives each connector the decision, so a connector in
// `live` or `sandbox` mode (or any other word) exists but refuses every read with `connector_disabled`, and the same
// code runs in every environment. It holds the factories of both connectors, CON-15 and CON-16.
import { CircuitBreaker } from "../shared/circuit-breaker";
import type { ConnectorDiagnostic } from "../shared/request-context";
import { createTargetRateLimiter, type ConnectorEnvironment, type TargetRateLimiter } from "../shared/types";
import {
  BACK_OFF_MILLISECONDS, BREAKER_FAILURE_THRESHOLD, BREAKER_OPEN_MILLISECONDS, CALL_BUDGET_MILLISECONDS, REQUESTS_PER_SECOND, RETRY_LIMIT,
} from "./limits";
import { createConsultationPortalConnector as buildConsultationPortalConnector } from "./consultation-portal-connector";
import { createPublicFeedsConnector as buildPublicFeedsConnector } from "./public-feeds-connector";
import type { ConsultationPortalPort, PublicFeedsPort, ServiceCredentialSource } from "./port";
import { decideMode, type ApprovedSource } from "./settings";
import type { SourceCaller } from "./source-call";

export type {
  ConnectorHealth, ConsultationPortalPort, PublicFeedsPort, PublicSourceCallContext, ReadPosition, ServiceCredentialSource,
} from "./port";

export interface PublicSourceConnectorOptions {
  /** The environment the service runs in, so that live can be refused (F-002 `selectConnectorMode`). */
  environment: ConnectorEnvironment;
  /** The mode, as the settings give it. Only `simulated` is enabled; anything else is refused at every read. */
  mode: string;
  approvedSources: readonly ApprovedSource[];
  credentialSource: ServiceCredentialSource;
  /** The time positions are checked against. Default: the real clock. Tests give the run's simulated time. */
  now?: () => Date;
  /** Receives one payload-free diagnostic per call (CF-11). Nothing is logged when it is not set. */
  onDiagnostic?: (diagnostic: ConnectorDiagnostic) => void;
  /** Default: opens after 3 failed reads for 30,000 ms. A test may give one that is already open. */
  breaker?: CircuitBreaker;
}

/** What both connectors share, made from the options. */
function callerFrom(options: PublicSourceConnectorOptions): SourceCaller {
  return {
    requestedMode: options.mode,
    decision: decideMode(options.environment, options.mode),
    approvedSources: options.approvedSources,
    credentialSource: options.credentialSource,
    now: options.now ?? (() => new Date()),
    onDiagnostic: options.onDiagnostic,
    breaker: options.breaker ?? new CircuitBreaker(BREAKER_OPEN_MILLISECONDS, BREAKER_FAILURE_THRESHOLD),
    limiter: limiterOfOneConnector(),
  };
}

/**
 * Each connector has its own limiter, so a busy CON-15 does not slow CON-16. F-002's limiter wants the whole set of
 * target limits; the ones that are not about requests are the connector's own numbers from `limits.ts`.
 */
function limiterOfOneConnector(): TargetRateLimiter {
  return createTargetRateLimiter({
    timeoutMilliseconds: CALL_BUDGET_MILLISECONDS,
    retryLimit: RETRY_LIMIT,
    backOffMilliseconds: BACK_OFF_MILLISECONDS,
    circuitBreakerOpenMilliseconds: BREAKER_OPEN_MILLISECONDS,
    processingLocation: "Australia",
    approvedDataClasses: ["public"],
    rateLimit: { requests: REQUESTS_PER_SECOND, unit: "second" },
  });
}

/** CON-15. Never throws: a refused mode, source or input is a failure result on the read. */
export function createPublicFeedsConnector(options: PublicSourceConnectorOptions): PublicFeedsPort {
  return buildPublicFeedsConnector(callerFrom(options));
}

/** CON-16. Never throws: a refused mode, source or receipt identifier is a failure result on the read. */
export function createConsultationPortalConnector(options: PublicSourceConnectorOptions): ConsultationPortalPort {
  return buildConsultationPortalConnector(callerFrom(options));
}
