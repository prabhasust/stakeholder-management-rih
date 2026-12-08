// CON-23's operations (FR-001 to FR-004). Everything sent passes the outbound gate here, whatever the caller already
// checked. A reply that does not fit the contract is refused, never passed on in part.
import { loadOpenApiContract, type OpenApiContract } from "../shared/openapi-contract";
import { createPayloadFreeDiagnostic, type ConnectorDiagnostic } from "../shared/request-context";
import { createFailureResult, createSuccessResult, type ConnectorResult } from "../shared/result";
import type { SecretStore } from "../shared/secret-store";
import type { OutboundGate, SaasCallContext, SaasSendReceipt, SendableRecord } from "../../packages/saas-domain/ports";
import type { SaasRecord } from "../../packages/saas-domain/types";
import { toRecordOffer, toSaasRecord, type ProductRecord } from "./mapping";
import { SAAS_OPERATIONS, type SaasProductPort } from "./port";
import { sendSaasRequest, type SaasReply, type SaasRequest } from "./saas-client";
import type { SaasSettings } from "./settings";
import { asSaasFailure, failureForStatus, replyNotContract, saasFailure } from "./vendor-errors";

const CONTRACT_PATH = "specs/041-saas-product-connector/contracts/saas-product.openapi.yaml";
/** DEC-F041-11: a product that never stops giving a next page must not keep the hub reading. */
const MAXIMUM_PAGES = 20;

export interface SaasConnectorParts {
  settings: SaasSettings;
  secrets: SecretStore;
  gate: OutboundGate;
  diagnostics: (line: ConnectorDiagnostic) => void;
}

interface RecordPage {
  records: ProductRecord[];
  nextCursor: string | null;
}

export function createSaasOperations({ settings, secrets, gate, diagnostics }: SaasConnectorParts): SaasProductPort {
  let contract: OpenApiContract | undefined;

  const problemsWith = (schemaName: string, value: unknown) => {
    contract ??= loadOpenApiContract(CONTRACT_PATH);
    return contract.validateDetailed(schemaName, value);
  };

  /** One call to the product; returns the body only when the status and the contract both allow it. */
  async function exchange<T>(request: SaasRequest, schemaName: string, accepted: readonly number[]): Promise<{ reply: SaasReply; body: T }> {
    const reply = await sendSaasRequest(settings, secrets, request);
    if (!accepted.includes(reply.status)) throw failureForStatus(reply.status, reply.retryAfter);
    if (problemsWith(schemaName, reply.body).length > 0) throw replyNotContract();
    return { reply, body: reply.body as T };
  }

  async function resultOf<T>(operation: string, context: SaasCallContext, work: () => Promise<T>): Promise<ConnectorResult<T>> {
    const startedAt = Date.now();
    let result: ConnectorResult<T>;
    try {
      result = createSuccessResult({ operation, value: await work(), durationMilliseconds: Date.now() - startedAt });
    } catch (error) {
      result = createFailureResult({ operation, ...asSaasFailure(error), durationMilliseconds: Date.now() - startedAt, retryCount: 0 });
    }
    diagnostics(createPayloadFreeDiagnostic({
      target: "CON-23", operation, outcome: result.status === "success" ? "success" : result.error.category,
      durationMilliseconds: result.durationMilliseconds, retryCount: result.retryCount,
      requestIdentifier: context.requestContext.requestIdentifier,
    }));
    return result;
  }

  async function filteredOffer(record: SendableRecord): Promise<Record<string, unknown>> {
    const target = gate.checkTarget();
    if (target !== "ok") throw saasFailure("bad_data", { ruleId: target });
    const filtered = await gate.filter(record);
    if (filtered.status === "refused") throw saasFailure("bad_data", { ruleId: filtered.refusalDetail });
    const offer = toRecordOffer(filtered.keptFields);
    const [problem] = problemsWith("RecordOffer", offer);
    // A value the product cannot carry is not cut short: nothing is sent.
    if (problem) throw saasFailure("bad_data", { fieldName: problem.property });
    return offer;
  }

  async function readAllPages(context: SaasCallContext, changedSince: string): Promise<SaasRecord[]> {
    // By product id, so a record the product repeats is returned once.
    const records = new Map<string, SaasRecord>();
    let cursor: string | null = null;
    for (let page = 0; page < MAXIMUM_PAGES; page += 1) {
      const query: Record<string, string> = { changedSince, pageSize: String(settings.pageSize), ...(cursor ? { cursor } : {}) };
      const { body } = await exchange<RecordPage>(
        { method: "GET", query, requestIdentifier: context.requestContext.requestIdentifier }, "RecordPage", [200],
      );
      for (const record of body.records) records.set(record.id, toSaasRecord(record));
      cursor = body.nextCursor;
      if (cursor === null) return [...records.values()];
    }
    throw saasFailure("bad_data", { ruleId: "too_many_pages" });
  }

  return {
    sendRecord: (context, input) => resultOf<SaasSendReceipt>("sendRecord", context, async () => {
      const offer = await filteredOffer(input.record);
      const { reply, body } = await exchange<{ id: string }>({
        method: "POST", body: offer, idempotencyKey: input.sendRequestId,
        requestIdentifier: context.requestContext.requestIdentifier,
      }, "RecordCreated", [200, 201]);
      return { productId: body.id, repeated: reply.status === 200 };
    }),
    readChangedRecords: (context, input) => resultOf("readChangedRecords", context, () => readAllPages(context, input.changedSince)),
    capabilities: () => [...SAAS_OPERATIONS],
  };
}
