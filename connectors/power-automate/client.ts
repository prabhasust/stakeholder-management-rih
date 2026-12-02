// CON-09 client: start a flow, send a tick, read a run, list runs (FR-009, FR-010, FR-013).
// Built on the F-002 shared framework: time limit, back-off, Retry-After, circuit breaker, data-class filter.
// It talks to the flows mock or to the sandbox address through the same code; only the base address differs.
import { randomUUID } from "node:crypto";
import { CircuitBreaker } from "../shared/circuit-breaker";
import { filterDataClasses } from "../shared/data-class-filter";
import { mapTargetStatusToErrorCategory } from "../shared/errors";
import { createPayloadFreeDiagnostic, type ConnectorDiagnostic } from "../shared/request-context";
import { createFailureResult, createSuccessResult, type ConnectorResult } from "../shared/result";
import { calculateRetryDelay, isEligibleRetryCategory, parseRetryAfter } from "../shared/retry";
import type { SharedErrorCategory, TargetLimits } from "../shared/types";
import type { CredentialSource } from "./credential";
import { Headroom } from "./headroom";
import { isErrorBody, parseFlowRun, parseFlowRunPage, type FlowRunView } from "./mapping";

const API_VERSION = "2016-11-01";
const FLOW_NAME_PATTERN = /^[A-Za-z0-9-]{1,64}$/;
const DIAGNOSTIC_LIMIT = 100;

export interface FlowField {
  value: unknown;
  /** The data class of the value (data-classification standard), e.g. `general` or `sensitive`. */
  dataClass: string;
}

export interface FlowCallOptions {
  requestIdentifier?: string;
  fields?: Record<string, FlowField>;
}

export interface FlowStartOutcome {
  run: FlowRunView;
  /** Names of the fields that did not leave. Never values (CF-09). */
  omittedFieldNames: string[];
}

export interface FlowRunPage {
  runs: FlowRunView[];
  nextCursor?: string;
}

export interface PowerAutomateClientOptions {
  baseUrl: string;
  environmentName: string;
  limits: TargetLimits;
  credentialSource: CredentialSource;
  fetchFn: typeof fetch;
  now: () => number;
  wait: (milliseconds: number) => Promise<void>;
  manualTriggerName: string;
  recurrenceTriggerName: string;
}

interface RequestSpec {
  method: "GET" | "POST";
  url: string;
  requestIdentifier: string;
  clientTrackingId?: string;
}

type Reply =
  | { kind: "reply"; status: number; retryAfter: string | null; body: unknown }
  | { kind: "failure"; category: SharedErrorCategory };

export class PowerAutomateClient {
  private readonly breaker: CircuitBreaker;
  private readonly headroom: Headroom;
  private readonly baseOrigin: string;
  private readonly diagnosticLog: ConnectorDiagnostic[] = [];

  public constructor(private readonly options: PowerAutomateClientOptions) {
    this.breaker = new CircuitBreaker(options.limits.circuitBreakerOpenMilliseconds);
    this.headroom = new Headroom(options.limits, options.now, options.wait);
    this.baseOrigin = new URL(options.baseUrl).origin;
  }

  /** `open` while the circuit holds back calls; the caller's items then wait (IA-10). */
  public circuitState(): "closed" | "open" {
    return this.breaker.canPass(this.options.now()) ? "closed" : "open";
  }

  /** Payload-free diagnostics of the calls made, newest last (BE-19). */
  public diagnostics(): readonly ConnectorDiagnostic[] {
    return this.diagnosticLog;
  }

  public async startFlow(flowName: string, clientTrackingId: string = randomUUID(), options: FlowCallOptions = {}): Promise<ConnectorResult<FlowStartOutcome>> {
    return this.start("startFlow", flowName, this.options.manualTriggerName, clientTrackingId, options);
  }

  public async sendTick(flowName: string, options: FlowCallOptions = {}): Promise<ConnectorResult<FlowStartOutcome>> {
    return this.start("sendTick", flowName, this.options.recurrenceTriggerName, `tick-${randomUUID()}`, options);
  }

  public async getFlowRun(flowName: string, runName: string, options: FlowCallOptions = {}): Promise<ConnectorResult<FlowRunView>> {
    if (!FLOW_NAME_PATTERN.test(flowName) || !FLOW_NAME_PATTERN.test(runName)) return this.refusedInput("getFlowRun");
    return this.call("getFlowRun", {
      method: "GET",
      url: `${this.flowUrl(flowName)}/runs/${runName}?api-version=${API_VERSION}`,
      requestIdentifier: options.requestIdentifier ?? randomUUID(),
    }, [], (reply) => (reply.status === 200 ? parseFlowRun(flowName, reply.body) : undefined));
  }

  /** One page of runs. A `nextLink` is handed back as `nextCursor` only when it stays on this connector's origin (T-20). */
  public async listFlowRuns(flowName: string, options: FlowCallOptions & { cursor?: string } = {}): Promise<ConnectorResult<FlowRunPage>> {
    if (!FLOW_NAME_PATTERN.test(flowName)) return this.refusedInput("listFlowRuns");
    if (options.cursor !== undefined && !this.isSameOrigin(options.cursor)) return this.refusedInput("listFlowRuns");
    return this.call("listFlowRuns", {
      method: "GET",
      url: options.cursor ?? `${this.flowUrl(flowName)}/runs?api-version=${API_VERSION}`,
      requestIdentifier: options.requestIdentifier ?? randomUUID(),
    }, [], (reply) => {
      const page = reply.status === 200 ? parseFlowRunPage(flowName, reply.body) : undefined;
      if (!page) return undefined;
      if (page.nextLink !== undefined && !this.isSameOrigin(page.nextLink)) return undefined;
      return { runs: page.runs, ...(page.nextLink === undefined ? {} : { nextCursor: page.nextLink }) };
    });
  }

  private async start(
    operation: string,
    flowName: string,
    triggerName: string,
    clientTrackingId: string,
    options: FlowCallOptions,
  ): Promise<ConnectorResult<FlowStartOutcome>> {
    if (!FLOW_NAME_PATTERN.test(flowName) || clientTrackingId.length < 1 || clientTrackingId.length > 128) return this.refusedInput(operation);
    const omittedFieldNames = this.omittedFieldNames(options.fields ?? {});
    const requestIdentifier = options.requestIdentifier ?? randomUUID();

    // Before sending a start again after a time-out or a lost connection, look for the run the earlier
    // attempt may already have made (research R-10). One look, no retry of its own.
    const findEarlierRun = async (): Promise<FlowStartOutcome | undefined> => {
      await this.headroom.acquire();
      const reply = await this.send({
        method: "GET",
        url: `${this.flowUrl(flowName)}/runs?api-version=${API_VERSION}`,
        requestIdentifier,
      });
      const page = reply.kind === "reply" && reply.status === 200 ? parseFlowRunPage(flowName, reply.body) : undefined;
      const found = page?.runs.find((run) => run.clientTrackingId === clientTrackingId);
      return found ? { run: found, omittedFieldNames } : undefined;
    };

    return this.call(operation, {
      method: "POST",
      url: `${this.flowUrl(flowName)}/triggers/${encodeURIComponent(triggerName)}/run?api-version=${API_VERSION}`,
      requestIdentifier,
      clientTrackingId,
    }, omittedFieldNames, (reply) => {
      const run = reply.status === 202 ? parseFlowRun(flowName, reply.body) : undefined;
      return run ? { run, omittedFieldNames } : undefined;
    }, findEarlierRun);
  }

  /**
   * TriggerRunRequest declares no field, so no field leaves. Each one the caller offered is named as omitted:
   * the data-class filter decides first, and a field the contract does not declare is dropped after it.
   */
  private omittedFieldNames(fields: Record<string, FlowField>): string[] {
    const names = Object.keys(fields);
    if (names.length === 0) return [];
    const approvedDataClasses = Object.fromEntries(names.map((name) => [name, fields[name].dataClass]));
    const filtered = filterDataClasses({
      value: Object.fromEntries(names.map((name) => [name, fields[name].value])),
      approvedDataClasses,
      targetApprovedDataClasses: this.options.limits.approvedDataClasses,
      processingLocation: this.options.limits.processingLocation,
    });
    return [...new Set([...filtered.omittedFieldNames, ...Object.keys(filtered.value)])];
  }

  /**
   * One call with time limit, retries, Retry-After, headroom and the circuit breaker (IA-09, IA-10).
   * `omittedFieldNames` is only kept for the diagnostic and the result; nothing in it is sent.
   */
  private async call<T>(
    operation: string,
    request: RequestSpec,
    omittedFieldNames: string[],
    interpret: (reply: Extract<Reply, { kind: "reply" }>) => T | undefined,
    findEarlierResult?: () => Promise<T | undefined>,
  ): Promise<ConnectorResult<T>> {
    const startedAt = this.options.now();
    const { limits } = this.options;
    let retryCount = 0;
    let earlierAttemptMayHaveLanded = false;

    for (let attempt = 0; ; attempt += 1) {
      if (!this.breaker.canPass(this.options.now())) {
        return this.finish(operation, request, omittedFieldNames, startedAt, retryCount, "unavailable");
      }
      if (attempt > 0 && findEarlierResult && earlierAttemptMayHaveLanded) {
        const earlier = await findEarlierResult();
        if (earlier !== undefined) {
          this.breaker.recordSuccess();
          return this.succeed(operation, request, omittedFieldNames, startedAt, retryCount, earlier);
        }
      }

      await this.headroom.acquire();
      const reply = await this.send(request);
      const category = this.categoryOf(reply);
      if (category === undefined && reply.kind === "reply") {
        const value = interpret(reply);
        if (value !== undefined) {
          this.breaker.recordSuccess();
          return this.succeed(operation, request, omittedFieldNames, startedAt, retryCount, value);
        }
        return this.finish(operation, request, omittedFieldNames, startedAt, retryCount, "bad_data");
      }

      const failure = category ?? "bad_data";
      if (isEligibleRetryCategory(failure) && attempt < limits.retryLimit) {
        retryCount += 1;
        // A reply with an error status was refused by the target. Only a time-out or a lost connection may have landed.
        earlierAttemptMayHaveLanded = reply.kind === "failure";
        const retryAfter = reply.kind === "reply" && failure === "throttled"
          ? parseRetryAfter(reply.retryAfter ?? undefined, limits.backOffMilliseconds)
          : 0;
        await this.options.wait(Math.max(calculateRetryDelay(limits.backOffMilliseconds, attempt + 1), retryAfter));
        continue;
      }
      if (failure === "unavailable" || failure === "timeout") this.breaker.recordFailure(this.options.now());
      return this.finish(operation, request, omittedFieldNames, startedAt, retryCount, failure);
    }
  }

  private async send(request: RequestSpec): Promise<Reply> {
    try {
      const credential = await this.options.credentialSource.getCredential();
      const headers: Record<string, string> = {
        authorization: `Bearer ${credential}`,
        "x-ms-client-request-id": request.requestIdentifier,
        accept: "application/json",
      };
      if (request.clientTrackingId !== undefined) headers["x-ms-client-tracking-id"] = request.clientTrackingId;
      const response = await this.options.fetchFn(request.url, {
        method: request.method,
        headers,
        signal: AbortSignal.timeout(this.options.limits.timeoutMilliseconds),
      });
      const text = await response.text();
      let body: unknown;
      try {
        body = text === "" ? undefined : JSON.parse(text);
      } catch {
        body = text;
      }
      return { kind: "reply", status: response.status, retryAfter: response.headers.get("retry-after"), body };
    } catch (error) {
      const name = (error as { name?: string }).name;
      return { kind: "failure", category: name === "TimeoutError" || name === "AbortError" ? "timeout" : "unavailable" };
    }
  }

  /** The shared category of a failed reply, or nothing when the status is the expected success (200 or 202). */
  private categoryOf(reply: Reply): SharedErrorCategory | undefined {
    if (reply.kind === "failure") return reply.category;
    if (reply.status === 200 || reply.status === 202) return undefined;
    // A 5xx is `unavailable` only with a well-formed error body; anything else does not match the contract.
    if (reply.status >= 500) return isErrorBody(reply.body) ? "unavailable" : "bad_data";
    return mapTargetStatusToErrorCategory(reply.status);
  }

  private succeed<T>(operation: string, request: RequestSpec, omitted: string[], startedAt: number, retryCount: number, value: T): ConnectorResult<T> {
    const durationMilliseconds = this.options.now() - startedAt;
    this.log(operation, request, omitted, "success", durationMilliseconds, retryCount);
    return createSuccessResult({ operation, value, durationMilliseconds, retryCount });
  }

  private finish<T>(operation: string, request: RequestSpec, omitted: string[], startedAt: number, retryCount: number, category: SharedErrorCategory): ConnectorResult<T> {
    const durationMilliseconds = this.options.now() - startedAt;
    this.log(operation, request, omitted, category, durationMilliseconds, retryCount);
    return createFailureResult({ operation, category, durationMilliseconds, retryCount, omittedFieldNames: omitted });
  }

  private refusedInput<T>(operation: string): ConnectorResult<T> {
    return createFailureResult({ operation, category: "bad_data", durationMilliseconds: 0, retryCount: 0 });
  }

  private log(operation: string, request: RequestSpec, omitted: string[], outcome: string, durationMilliseconds: number, retryCount: number): void {
    this.diagnosticLog.push(createPayloadFreeDiagnostic({
      target: "SYS-007",
      operation,
      outcome,
      durationMilliseconds,
      retryCount,
      omittedFieldNames: omitted,
      requestIdentifier: request.requestIdentifier,
    }));
    if (this.diagnosticLog.length > DIAGNOSTIC_LIMIT) this.diagnosticLog.shift();
  }

  private flowUrl(flowName: string): string {
    const base = this.options.baseUrl.replace(/\/$/, "");
    return `${base}/providers/Microsoft.ProcessSimple/environments/${encodeURIComponent(this.options.environmentName)}/flows/${flowName}`;
  }

  private isSameOrigin(address: string): boolean {
    try {
      return new URL(address).origin === this.baseOrigin;
    } catch {
      return false;
    }
  }
}
