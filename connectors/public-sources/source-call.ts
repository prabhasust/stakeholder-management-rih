// What every read of CON-15 and CON-16 does before and after the request (FR-008, FR-010, FR-011, FR-014, FR-018):
// the refusals of the ports contract in order, the credential, the outbound fields, the one payload-free diagnostic.
// The two connectors differ only in the path, the parameters and how they read the reply, so they share this.
// The refusals come first on purpose: a refused call has no request and asks for no credential.
import { randomUUID } from "node:crypto";
import type { CircuitBreaker } from "../shared/circuit-breaker";
import { createPayloadFreeDiagnostic, createRequestContext, type ConnectorDiagnostic } from "../shared/request-context";
import { createFailureResult, createSuccessResult, type ConnectorResult } from "../shared/result";
import type { TargetRateLimiter } from "../shared/types";
import type { ConnectorHealth, PublicSourceCallContext, ServiceCredentialSource } from "./port";
import { chooseOutboundParameters, readFromSource } from "./http-client";
import { checkSource, type ApprovedSource, type ModeDecision } from "./settings";

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** What a connector was made with. `index.ts` reads the mode once and passes the decision; nothing here reads a mode. */
export interface SourceCaller {
  /** The mode as it was given, shown by `health()`. */
  requestedMode: string;
  decision: ModeDecision;
  approvedSources: readonly ApprovedSource[];
  credentialSource: ServiceCredentialSource;
  /** The time a position is checked against (simulated time in tests). */
  now: () => Date;
  onDiagnostic?: (diagnostic: ConnectorDiagnostic) => void;
  breaker: CircuitBreaker;
  /** Holds this connector to its request limit; `readFromSource` takes a turn from it for every try. */
  limiter: TargetRateLimiter;
}

export interface SourceCall<T> {
  operation: string;
  context: PublicSourceCallContext;
  path: string;
  /** What this operation sends: the declared parameters only (data-model section 8). */
  declaredParameters: Record<string, string | number>;
  /** The operation's own input check (refusal 3). Returns the field at fault, or nothing. */
  inputProblem?: () => { fieldName: string } | undefined;
  /** Turns the body of a good reply into the value, or names the rule the reply broke (`bad_data`). */
  interpret(body: unknown, requestIdentifier: string): { value: T } | { ruleId: string };
}

/** `ready`, `breaker_open` or `disabled`, with the mode as given and the sources on the approved list. */
export function healthOf(caller: SourceCaller): ConnectorHealth {
  const sourceIds = caller.approvedSources.map((source) => source.sourceId);
  if (!caller.decision.enabled) return { status: "disabled", mode: caller.requestedMode, sourceIds };
  const status = caller.breaker.canPass(Date.now()) ? "ready" : "breaker_open";
  return { status, mode: caller.requestedMode, sourceIds };
}

const outcomeText = (result: ConnectorResult<unknown>): string =>
  result.status === "success" ? "success" : [result.error.category, result.error.ruleId].filter(Boolean).join(":");

/**
 * Makes one read. Refusals, in the order of the ports contract: connector not enabled or source address, location
 * (1), source not on the list (2), bad input (3), breaker open (4); then the credential is asked for and the request
 * is sent (6). Always returns a result and leaves one diagnostic; it does not throw.
 */
export async function callSource<T>(caller: SourceCaller, call: SourceCall<T>): Promise<ConnectorResult<T>> {
  const startedAt = Date.now();
  const requestContext = call.context.requestContext ?? createRequestContext();
  const requestIdentifier = requestContext.requestIdentifier;
  const outbound = chooseOutboundParameters(call.declaredParameters, call.context.extraFields);

  const finish = (result: ConnectorResult<T>): ConnectorResult<T> => {
    caller.onDiagnostic?.(createPayloadFreeDiagnostic({
      target: call.context.sourceId,
      operation: call.operation,
      outcome: outcomeText(result),
      durationMilliseconds: result.durationMilliseconds,
      retryCount: result.retryCount,
      omittedFieldNames: outbound.omittedFieldNames,
      // A caller's identifier that is not a UUID v4 is not written down: it could hold anything.
      requestIdentifier: UUID_V4.test(requestIdentifier) ? requestIdentifier : randomUUID(),
      correlationIdentifier: requestContext.correlationIdentifier,
    }));
    return result;
  };
  const refuse = (category: "not_allowed" | "bad_data" | "unavailable" | "unauthorised", ruleId?: string, fieldName?: string): ConnectorResult<T> =>
    finish(createFailureResult({
      operation: call.operation, category, ruleId, fieldName, omittedFieldNames: outbound.omittedFieldNames,
      durationMilliseconds: Date.now() - startedAt, retryCount: 0,
    }));

  if (!caller.decision.enabled) return refuse("not_allowed", "connector_disabled");
  const source = checkSource(caller.approvedSources, call.context.sourceId);
  if (!source.ok) return refuse("not_allowed", source.reason);

  const inputProblem = call.inputProblem?.();
  if (inputProblem) return refuse("bad_data", undefined, inputProblem.fieldName);
  if (!UUID_V4.test(requestIdentifier)) return refuse("bad_data", undefined, "requestIdentifier");
  if (!caller.breaker.canPass(Date.now())) return refuse("unavailable", "breaker_open");

  let credential: string;
  try {
    credential = await caller.credentialSource.getCredential();
  } catch {
    return refuse("unauthorised", "credential_unavailable");
  }

  const outcome = await readFromSource({
    baseUrl: source.baseUrl, path: call.path, parameters: outbound.parameters, credential, requestIdentifier,
    breaker: caller.breaker, limiter: caller.limiter,
  });
  if (!outcome.ok) {
    return finish(createFailureResult({
      operation: call.operation, category: outcome.category, retryAfterMilliseconds: outcome.retryAfterMilliseconds,
      omittedFieldNames: outbound.omittedFieldNames, durationMilliseconds: Date.now() - startedAt, retryCount: outcome.retryCount,
    }));
  }
  const interpreted = call.interpret(outcome.body, requestIdentifier);
  if ("ruleId" in interpreted) {
    return finish(createFailureResult({
      operation: call.operation, category: "bad_data", ruleId: interpreted.ruleId,
      omittedFieldNames: outbound.omittedFieldNames, durationMilliseconds: Date.now() - startedAt, retryCount: outcome.retryCount,
    }));
  }
  return finish(createSuccessResult({
    operation: call.operation, value: interpreted.value, durationMilliseconds: Date.now() - startedAt, retryCount: outcome.retryCount,
  }));
}
