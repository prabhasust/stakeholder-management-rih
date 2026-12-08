// CON-23's operations (FR-001 to FR-004). Everything sent passes the outbound gate here, whatever the caller already
// checked. A reply that does not fit the contract is refused, never passed on in part.
import { loadOpenApiContract, type OpenApiContract } from "../shared/openapi-contract";
import { createPayloadFreeDiagnostic, type ConnectorDiagnostic } from "../shared/request-context";
import { createFailureResult, createSuccessResult, type ConnectorResult } from "../shared/result";
import type { SecretStore } from "../shared/secret-store";
import type { OutboundGate, RequestingUser, SaasCallContext,SaasSendReceipt, SendableRecord } from "../../packages/saas-domain/ports";
import type { SaasRecord } from "../../packages/saas-domain/types";
import { toRecordOffer, toSaasRecord, type ProductRecord } from "./mapping";
import { AFFECTED_FUNCTIONS, SAAS_OPERATIONS, type SaasHealth, type SaasProductPort } from "./port";
import type { SaasOperationRun, SaasResilience } from "./resilience";
import { sendSaasRequest, type SaasReply, type SaasRequest } from "./saas-client";
import type { SaasSettings } from "./settings";
import { reportSaasCall, type SaasTelemetry } from "./telemetry";
import { asSaasFailure, failureForStatus, replyNotContract, saasFailure } from "./vendor-errors";

const CONTRACT_PATH = "specs/041-saas-product-connector/contracts/saas-product.openapi.yaml";
/** DEC-F041-11: a product that never stops giving a next page must not keep the hub reading. */
const MAXIMUM_PAGES = 20;

export interface SaasConnectorParts {
  settings: SaasSettings;
  secrets: SecretStore;
  gate: OutboundGate;
  diagnostics: (line: ConnectorDiagnostic) => void;
  resilience: SaasResilience;
  telemetry: SaasTelemetry;
}

interface RecordPage {
  records: ProductRecord[];
  nextCursor: string | null;
}

export function createSaasOperations(parts: SaasConnectorParts): SaasProductPort {
  const { settings, secrets, gate, diagnostics, resilience, telemetry } = parts;
  let contract: OpenApiContract | undefined;

  const problemsWith = (schemaName: string, value: unknown) => {
    contract ??= loadOpenApiContract(CONTRACT_PATH);
    return contract.validateDetailed(schemaName, value);
  };

  /** One attempt; returns the body only when the status and the contract both allow it. */
  async function attempt<T>(
    request: SaasRequest, schemaName: string, accepted: readonly number[],
  ): Promise<{ reply: SaasReply; body: T }> {
    const reply = await sendSaasRequest(settings, secrets, request);
    if (!accepted.includes(reply.status)) throw failureForStatus(reply.status, reply.retryAfter);
    if (problemsWith(schemaName, reply.body).length > 0) throw replyNotContract();
    return { reply, body: reply.body as T };
  }

  /** One request to the product, retried within the operation's time. */
  const exchange = <T>(run: SaasOperationRun, request: SaasRequest, schemaName: string, accepted: readonly number[]) =>
    run.request(() => attempt<T>(request, schemaName, accepted));

  /** The payload-free trace of one call: a diagnostic line, a span and the metrics. */
  function report(operation: string, context: SaasCallContext, outcome: string, durationMilliseconds: number, retryCount: number) {
    const { requestIdentifier } = context.requestContext;
    diagnostics(createPayloadFreeDiagnostic({ target: "CON-23", operation, outcome, durationMilliseconds, retryCount, requestIdentifier }));
    reportSaasCall(telemetry, { operation, outcome, durationMilliseconds, retryCount, requestIdentifier });
  }

  async function resultOf<T>(
    operation: string, context: SaasCallContext, work: (run: SaasOperationRun) => Promise<T>,
  ): Promise<ConnectorResult<T>> {
    const startedAt = Date.now();
    const run = resilience.startOperation();
    let result: ConnectorResult<T>;
    try {
      const value = await work(run);
      result = createSuccessResult({ operation, value, durationMilliseconds: Date.now() - startedAt, retryCount: run.retries() });
    } catch (error) {
      const failure = asSaasFailure(error);
      const failed = createFailureResult({ operation, ...failure, durationMilliseconds: Date.now() - startedAt, retryCount: run.retries() });
      // F-002 marks every `unavailable` as worth another try; a final one must not be.
      result = failure.isFinal ? { ...failed, error: { ...failed.error, retryable: false } } : failed;
    }
    const outcome = result.status === "success" ? "success" : result.error.category;
    report(operation, context, outcome, result.durationMilliseconds, result.retryCount);
    return result;
  }

  /** How the product answers one small read now (contracts/saas-ports.md "How `health` finds the state"). */
  async function health(context: SaasCallContext): Promise<SaasHealth> {
    const startedAt = Date.now();
    const query = { changedSince: new Date(startedAt).toISOString(), pageSize: "1" };
    const request: SaasRequest = { method: "GET", query, requestIdentifier: context.requestContext.requestIdentifier };
    let state: SaasHealth["state"] = "available";
    let outcome = "success";
    try {
      await resilience.probe(() => attempt(request, "RecordPage", [200]));
    } catch (error) {
      outcome = asSaasFailure(error).category;
      state = outcome === "timeout" || outcome === "unavailable" ? "unavailable" : "unknown";
    }
    report("health", context, outcome, Date.now() - startedAt, 0);
    return { state, mode: settings.mode, affectedFunctions: state === "available" ? [] : [...AFFECTED_FUNCTIONS] };
  }

  async function filteredOffer(record: SendableRecord, requestedBy: RequestingUser | undefined): Promise<Record<string, unknown>> {
    const target = gate.checkTarget();
    if (target !== "ok") throw saasFailure("bad_data", { ruleId: target });
    const filtered = await gate.filter(record, requestedBy);
    if (filtered.status === "refused") throw saasFailure("bad_data", { ruleId: filtered.refusalDetail });
    const offer = toRecordOffer(filtered.keptFields);
    const [problem] = problemsWith("RecordOffer", offer);
    // A value the product cannot carry is not cut short: nothing is sent.
    if (problem) throw saasFailure("bad_data", { fieldName: problem.property });
    return offer;
  }

  async function readAllPages(run: SaasOperationRun, context: SaasCallContext, changedSince: string): Promise<SaasRecord[]> {
    // By product id, so a record the product repeats is returned once, in its latest form whatever the order.
    const records = new Map<string, SaasRecord>();
    const keepLatest = (record: SaasRecord) => {
      const held = records.get(record.productId);
      if (!held || Date.parse(record.changedAt) >= Date.parse(held.changedAt)) records.set(record.productId, record);
    };
    let cursor: string | null = null;
    for (let page = 0; page < MAXIMUM_PAGES; page += 1) {
      const query: Record<string, string> = { changedSince, pageSize: String(settings.pageSize), ...(cursor ? { cursor } : {}) };
      const { body } = await exchange<RecordPage>(
        run, { method: "GET",query, requestIdentifier: context.requestContext.requestIdentifier }, "RecordPage", [200],
      );
      for (const record of body.records) keepLatest(toSaasRecord(record));
      cursor = body.nextCursor;
      if (cursor === null) return [...records.values()];
    }
    throw saasFailure("bad_data", { ruleId: "too_many_pages" });
  }

  return {
    sendRecord: (context, input) => resultOf<SaasSendReceipt>("sendRecord", context, async (run) => {
      const offer = await filteredOffer(input.record, input.requestedBy);
      // Every attempt carries the same key, so a retry after a lost reply makes no second record.
      const { reply, body } = await exchange<{ id: string }>(run, {
        method: "POST", body: offer, idempotencyKey: input.sendRequestId,
        requestIdentifier: context.requestContext.requestIdentifier,
      }, "RecordCreated", [200, 201]);
      return { productId: body.id, repeated: reply.status === 200 };
    }),
    readChangedRecords: (context, input) =>
      resultOf("readChangedRecords", context, (run) => readAllPages(run, context, input.changedSince)),
    health,
    capabilities: () => [...SAAS_OPERATIONS],
  };
}
