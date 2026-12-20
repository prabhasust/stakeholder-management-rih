// CON-24, the warehouse connector (contracts/wider-backend-ports.md sections 1 and 2; FR-001 to FR-004, FR-012, FR-013, FR-016).
// A load goes: blocked? -> signed-in person? -> input against the contract -> row rules -> map and class filter -> size ->
// nothing to send? -> checksum -> beforeSend (the access log) -> one POST -> reply checked against the contract. In that order,
// and every refusal before the POST sends nothing. It keeps no row and no reply (FR-004). One attempt per call here: the
// limiter, retry and breaker come with T030.
import { loadChecksum } from "../shared/load-checksum";
import { createSchemaChecker } from "../shared/contract-schema";
import { applyRowRules, refusedRowsOf, type RefusedRecord } from "../shared/export-row-rules";
import type { ConnectorReadiness } from "../shared/readiness";
import { createPayloadFreeDiagnostic, createRequestContext, type ConnectorDiagnostic } from "../shared/request-context";
import { createFailureResult, createSuccessResult, type ConnectorFailureResult, type ConnectorResult } from "../shared/result";
import type { ConnectorMode, SharedErrorCategory } from "../shared/types";
import {
  jsonOf, LOAD_ID_PATTERN, readinessOfRecord, refusalForIdentity, refusalForInput, refusalForReadiness,
  type CallContext, type CallLimits, type DroppedFieldLogEntry, type TargetRecord, type WiderAttempt,
} from "../shared/wider-backend";
import type { WiderGuard } from "../shared/wider-guard";
import { isWarehouseTable, mapRecord, OPINION_FIELDS, WAREHOUSE_CONTRACT_PATH, WAREHOUSE_TABLES, type WarehouseRow, type WarehouseTable } from "./mapping";
import {
  WAREHOUSE_OPERATIONS, type LoadInput, type LoadSent, type LoadStatus, type WarehouseHealth, type WarehouseOperation, type WarehousePort,
} from "./port";
import type { WarehouseSettings } from "./settings";
import { warehouseFailureOf } from "./vendor-errors";
import type { WarehouseClient } from "./warehouse-client";

const TARGET = "SYS-016";
export const MAX_ROWS_IN_ONE_LOAD = 5000;
const LOAD_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/;
/** Dropped-record classes (data-model section 1): a record left out whole is logged as `restricted` or `opinion`. */
const OPINION_REASONS = ["opinion_value", "opinion_unreadable"];
/** The contract schema that checks a row of each table. */
const ROW_SCHEMAS: Record<WarehouseTable, string> = { interaction: "InteractionRow", commitment: "CommitmentRow", risk: "RiskRow" };

/** The diagnostic of one call: F-002's payload-free fields. */
export type WarehouseDiagnostic = ConnectorDiagnostic;

export interface WarehouseConnectorParts {
  settings: WarehouseSettings;
  client: WarehouseClient;
  /** The limiter, breaker and attempts every call goes through (DEC-F042-08). */
  guard: WiderGuard;
  /** The catalogue record, read each time it is asked (a test gives a fixed one). */
  targetRecord(): TargetRecord;
  onDiagnostic?: (diagnostic: WarehouseDiagnostic) => void;
  onDroppedField?: (entry: DroppedFieldLogEntry) => void;
}

export class WarehouseConnector implements WarehousePort {
  private readonly contract = createSchemaChecker(WAREHOUSE_CONTRACT_PATH);

  public constructor(private readonly parts: WarehouseConnectorParts) {}

  public capabilities(): ConnectorResult<readonly string[]> {
    return createSuccessResult({ operation: "capabilities", value: [...WAREHOUSE_OPERATIONS] });
  }

  public readiness(): ConnectorReadiness {
    return readinessOfRecord(this.parts.targetRecord());
  }

  public async health(context: CallContext): Promise<ConnectorResult<WarehouseHealth>> {
    const startedAt = Date.now();
    const readiness = this.readiness();
    const mode: ConnectorMode = this.parts.settings.mode;
    const result = createSuccessResult<WarehouseHealth>({ operation: "health", value: { status: readiness.state === "blocked" ? "blocked" : this.parts.guard.isOpen() ? "unavailable" : "ok", mode }, durationMilliseconds: Date.now() - startedAt });
    this.report("health", result, context, []);
    return result;
  }

  public async load(context: CallContext, request: LoadInput, limits: CallLimits = {}): Promise<ConnectorResult<LoadSent>> {
    const startedAt = Date.now();
    const omitted = new Set<string>();
    const finish = (result: ConnectorResult<LoadSent>) => this.finish("load", result, context, [...omitted]);

    const early = this.refusalBeforeInput("load", context, startedAt);
    if (early) return finish(early);
    const bad = this.problemWithLoad(request);
    if (bad) return finish(refusalForInput("load", bad, startedAt));

    const requestIdentifier = context.requestContext.requestIdentifier;
    const { kept, refused } = applyRowRules(request.records, request.rules, { supportedTables: WAREHOUSE_TABLES, opinionFieldsOf: (table) => (isWarehouseTable(table) ? OPINION_FIELDS[table] : []) });
    this.logLeftOut(refused, requestIdentifier);

    const approved = this.parts.targetRecord().approvedDataClasses;
    const rows: WarehouseRow[] = [];
    for (const exportable of kept) {
      const mapped = mapRecord(exportable, request.loadTime, approved);
      for (const { fieldName, dataClass } of mapped.dropped) {
        omitted.add(fieldName);
        this.parts.onDroppedField?.({ fieldName, dataClass, recordId: exportable.record.id, requestIdentifier });
      }
      const problem = this.contract.problemOf(ROW_SCHEMAS[mapped.row.sourceTable], mapped.row);
      if (problem !== undefined) return finish(refusalForInput("load", problem, startedAt));
      rows.push(mapped.row);
    }

    if (rows.length > MAX_ROWS_IN_ONE_LOAD) {
      // The fixed text (REFUSED_LOAD_TOO_LARGE) is the gateway's to show; the connector gives the rule id.
      return finish(refusalForInput("load", "records", startedAt, "LOAD-SIZE"));
    }
    const refusedRows = refusedRowsOf(refused);
    if (rows.length === 0) return finish(createSuccessResult({ operation: "load", value: { loadId: request.loadId, sentRowCount: 0, sentChecksum: loadChecksum([]), refusedRows }, durationMilliseconds: Date.now() - startedAt }));

    const sentChecksum = loadChecksum(rows);
    const mayGo = await request.beforeSend(rows.map(({ sourceTable, sourceRecordId }) => ({ sourceTable, sourceRecordId })));
    if (!mayGo) return finish(this.failure("load", "log_unavailable", startedAt));

    const attempt = this.attemptOf(context);
    const body = { loadId: request.loadId, loadTime: request.loadTime, rows };
    const sent = await this.parts.guard.run({
      operation: "load", user: context.identity.reference, startedAt, callLimits: limits,
      failureOf: (reply) => warehouseFailureOf(reply, 202), send: (timeout) => this.parts.client.submitLoad(attempt, body, request.loadId, timeout),
    });
    if (!sent.ok) return finish(sent.failure);
    const failed = warehouseFailureOf(sent.response, 202);
    if (failed) return finish(this.failure("load", failed.category, startedAt, { retryAfterMilliseconds: failed.retryAfterMilliseconds, retryCount: sent.retryCount }));
    const reply = this.checkedStatus(sent.response, request.loadId);
    if (reply === undefined) return finish(this.failure("load", "bad_data", startedAt, { retryCount: sent.retryCount }));
    return finish(createSuccessResult({ operation: "load", value: { loadId: request.loadId, sentRowCount: rows.length, sentChecksum, refusedRows }, durationMilliseconds: Date.now() - startedAt, retryCount: sent.retryCount }));
  }

  public async readLoadStatus(context: CallContext, loadId: string, limits: CallLimits = {}): Promise<ConnectorResult<LoadStatus>> {
    const startedAt = Date.now();
    const finish = (result: ConnectorResult<LoadStatus>) => this.finish("readLoadStatus", result, context, []);
    const early = this.refusalBeforeInput("readLoadStatus", context, startedAt);
    if (early) return finish(early);
    if (typeof loadId !== "string" || !LOAD_ID_PATTERN.test(loadId)) return finish(refusalForInput("readLoadStatus", "loadId", startedAt));

    const attempt = this.attemptOf(context);
    const sent = await this.parts.guard.run({
      operation: "readLoadStatus", user: context.identity.reference, startedAt, callLimits: limits,
      failureOf: (reply) => warehouseFailureOf(reply, 200), send: (timeout) => this.parts.client.readLoadStatus(attempt, loadId, timeout),
    });
    if (!sent.ok) return finish(sent.failure);
    const failed = warehouseFailureOf(sent.response, 200);
    if (failed) return finish(this.failure("readLoadStatus", failed.category, startedAt, { retryAfterMilliseconds: failed.retryAfterMilliseconds, retryCount: sent.retryCount }));
    const status = this.checkedStatus(sent.response, loadId);
    if (status === undefined) return finish(this.failure("readLoadStatus", "bad_data", startedAt, { retryCount: sent.retryCount }));
    return finish(createSuccessResult({ operation: "readLoadStatus", value: status, durationMilliseconds: Date.now() - startedAt, retryCount: sent.retryCount }));
  }

  /** Steps 1 and 2 of the refusal order, the same in every operation. */
  private refusalBeforeInput(operation: WarehouseOperation, context: CallContext, startedAt: number): ConnectorFailureResult | undefined {
    return refusalForReadiness(operation, this.readiness(), startedAt) ?? refusalForIdentity(operation, context, startedAt);
  }

  /** The first field of a load that breaks the contract (step 3), or undefined. */
  private problemWithLoad(request: LoadInput): string | undefined {
    if (typeof request.loadId !== "string" || !LOAD_ID_PATTERN.test(request.loadId)) return "loadId";
    if (typeof request.loadTime !== "string" || !LOAD_TIME.test(request.loadTime) || Number.isNaN(Date.parse(request.loadTime))) return "loadTime";
    if (!Array.isArray(request.records)) return "records";
    if (typeof request.beforeSend !== "function") return "beforeSend";
    return undefined;
  }

  /** A reply that fits the contract's LoadStatus and names this load, or undefined. Nothing else of the reply is kept. */
  private checkedStatus(response: Parameters<typeof jsonOf>[0], loadId: string): LoadStatus | undefined {
    const body = jsonOf(response);
    if (this.contract.problemOf("LoadStatus", body) !== undefined) return undefined;
    const status = body as LoadStatus;
    return status.loadId === loadId ? { loadId: status.loadId, status: status.status, rowCount: status.rowCount, checksum: status.checksum } : undefined;
  }

  /** One entry per record left out whole, and for an opinion value one more per field that holds one (FR-012, SC-013). */
  private logLeftOut(refused: readonly RefusedRecord[], requestIdentifier: string): void {
    const log = this.parts.onDroppedField;
    if (!log) return;
    for (const record of refused) {
      log({ fieldName: "(record)", dataClass: OPINION_REASONS.includes(record.reason) ? "opinion" : "restricted", recordId: record.sourceRecordId, requestIdentifier });
      if (record.reason === "opinion_value") for (const field of record.opinionFieldsHeld ?? []) log({ fieldName: field, dataClass: "opinion", recordId: record.sourceRecordId, requestIdentifier });
    }
  }

  private attemptOf(context: CallContext): WiderAttempt {
    return { userToken: context.userToken as string, requestIdentifier: context.requestContext.requestIdentifier };
  }

  private failure(operation: WarehouseOperation, category: SharedErrorCategory, startedAt: number, details: { retryAfterMilliseconds?: number; retryCount?: number } = {}): ConnectorFailureResult {
    return createFailureResult({ operation, category, durationMilliseconds: Date.now() - startedAt, ...details, retryCount: details.retryCount ?? 0 });
  }

  private finish<T>(operation: WarehouseOperation, result: ConnectorResult<T>, context: CallContext, omittedFieldNames: string[]): ConnectorResult<T> {
    this.report(operation, result, context, omittedFieldNames);
    return result;
  }

  /** One payload-free diagnostic per call. */
  private report(operation: WarehouseOperation, result: ConnectorResult<unknown>, context: CallContext, omittedFieldNames: string[]): void {
    const requestContext = context?.requestContext ?? createRequestContext();
    this.parts.onDiagnostic?.(createPayloadFreeDiagnostic({
      target: TARGET, operation, outcome: result.status === "success" ? "success" : result.error.category,
      durationMilliseconds: result.durationMilliseconds, retryCount: result.retryCount, omittedFieldNames,
      requestIdentifier: requestContext.requestIdentifier, correlationIdentifier: requestContext.correlationIdentifier,
    }));
  }
}

export type { WarehouseTable };
