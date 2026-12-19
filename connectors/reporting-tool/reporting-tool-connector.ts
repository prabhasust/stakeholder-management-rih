// CON-26, the reporting tool connector (contracts/wider-backend-ports.md sections 1 and 4; FR-009 to FR-012, FR-016).
// A push goes: blocked? -> signed-in person? -> input against the contract -> row rules -> map and class filter -> size ->
// beforeSend (the access log; also for an empty push) -> one POST -> reply checked against the contract. In that order, and every
// refusal before the POST sends nothing. A push is a full snapshot, so an empty one is still sent: it empties the dataset.
// It holds no audience or access rule (CF-04, T-RP-05) and keeps no row and no reply. One attempt per call here: the limiter,
// retry and breaker come with T030.
import { createSchemaChecker } from "../shared/contract-schema";
import { applyRowRules, refusedRowsOf, type RefusedRecord } from "../shared/export-row-rules";
import type { ConnectorReadiness } from "../shared/readiness";
import { createPayloadFreeDiagnostic, createRequestContext, type ConnectorDiagnostic } from "../shared/request-context";
import { createFailureResult, createSuccessResult, type ConnectorFailureResult, type ConnectorResult } from "../shared/result";
import type { ConnectorMode, SharedErrorCategory } from "../shared/types";
import {
  jsonOf, readinessOfRecord, refusalForIdentity, refusalForInput, refusalForReadiness,
  type CallContext, type CallLimits, type DroppedFieldLogEntry, type TargetRecord, type WiderAttempt,
} from "../shared/wider-backend";
import { isReportTable, mapRecord, OPINION_FIELDS, REPORT_TABLES, REPORTING_CONTRACT_PATH, type ReportRow } from "./mapping";
import {
  REPORTING_OPERATIONS, type PushInput, type PushSent, type ReportStatus, type ReportingHealth, type ReportingOperation, type ReportingPort,
} from "./port";
import type { WiderGuard } from "../shared/wider-guard";
import type { ReportingSettings } from "./settings";
import type { ReportingClient } from "./reporting-client";
import { reportingFailureOf } from "./vendor-errors";

const TARGET = "SYS-026";
export const MAX_ROWS_IN_ONE_PUSH = 5000;
const DATASET_ID = /^DS-[A-Z0-9-]{1,40}$/;
const PUSH_ID = /^PUSH-[A-Za-z0-9-]{1,60}$/;
const REPORT_ID = /^RPT-[A-Z0-9-]{1,40}$/;
/** A record left out whole for one of these reasons is logged as `opinion`; any other as `restricted`. */
const OPINION_REASONS = ["opinion_value", "opinion_unreadable"];

export type ReportingDiagnostic = ConnectorDiagnostic;

export interface ReportingConnectorParts {
  settings: ReportingSettings;
  client: ReportingClient;
  /** The limiter, breaker and attempts every call goes through (DEC-F042-08). */
  guard: WiderGuard;
  /** The catalogue record, read each time it is asked (a test gives a fixed one). */
  targetRecord(): TargetRecord;
  onDiagnostic?: (diagnostic: ReportingDiagnostic) => void;
  onDroppedField?: (entry: DroppedFieldLogEntry) => void;
}

export class ReportingConnector implements ReportingPort {
  private readonly contract = createSchemaChecker(REPORTING_CONTRACT_PATH);

  public constructor(private readonly parts: ReportingConnectorParts) {}

  public capabilities(): ConnectorResult<readonly string[]> {
    return createSuccessResult({ operation: "capabilities", value: [...REPORTING_OPERATIONS] });
  }

  public readiness(): ConnectorReadiness {
    return readinessOfRecord(this.parts.targetRecord());
  }

  public async health(context: CallContext): Promise<ConnectorResult<ReportingHealth>> {
    const startedAt = Date.now();
    const mode: ConnectorMode = this.parts.settings.mode;
    const result = createSuccessResult<ReportingHealth>({ operation: "health", value: { status: this.readiness().state === "blocked" ? "blocked" : this.parts.guard.isOpen() ? "unavailable" : "ok", mode }, durationMilliseconds: Date.now() - startedAt });
    this.report("health", result, context, []);
    return result;
  }

  public async pushRows(context: CallContext, request: PushInput, limits: CallLimits = {}): Promise<ConnectorResult<PushSent>> {
    const startedAt = Date.now();
    const omitted = new Set<string>();
    const finish = (result: ConnectorResult<PushSent>) => this.finish("pushRows", result, context, [...omitted]);

    const early = this.refusalBeforeInput("pushRows", context, startedAt);
    if (early) return finish(early);
    const bad = this.problemWithPush(request);
    if (bad) return finish(refusalForInput("pushRows", bad, startedAt));

    const requestIdentifier = context.requestContext.requestIdentifier;
    const { kept, refused } = applyRowRules(request.records, request.rules, { supportedTables: REPORT_TABLES, opinionFieldsOf: (table) => OPINION_FIELDS[table] ?? [] });
    this.logLeftOut(refused, requestIdentifier);

    const approved = this.parts.targetRecord().approvedDataClasses;
    const rows: ReportRow[] = [];
    for (const exportable of kept) {
      if (!isReportTable(exportable.table)) continue; // cannot happen after the row rules; keeps the type honest
      const mapped = mapRecord(exportable, approved);
      for (const { fieldName, dataClass } of mapped.dropped) {
        omitted.add(fieldName);
        this.parts.onDroppedField?.({ fieldName, dataClass, recordId: exportable.record.id, requestIdentifier });
      }
      const problem = this.contract.problemOf("ReportRow", mapped.row);
      if (problem !== undefined) return finish(refusalForInput("pushRows", problem, startedAt));
      rows.push(mapped.row);
    }

    if (rows.length > MAX_ROWS_IN_ONE_PUSH) return finish(refusalForInput("pushRows", "records", startedAt, "LOAD-SIZE"));
    const refusedRows = refusedRowsOf(refused);

    const mayGo = await request.beforeSend(rows.map(({ sourceTable, rowId }) => ({ sourceTable, rowId })));
    if (!mayGo) return finish(this.failure("pushRows", "log_unavailable", startedAt));

    const attempt = this.attemptOf(context);
    const sent = await this.parts.guard.run({
      operation: "pushRows", user: context.identity.reference, startedAt, callLimits: limits,
      failureOf: reportingFailureOf, send: (timeout) => this.parts.client.pushRows(attempt, request.datasetId, { pushId: request.pushId, rows }, request.pushId, timeout),
    });
    if (!sent.ok) return finish(sent.failure);
    const failed = reportingFailureOf(sent.response);
    if (failed) return finish(this.failure("pushRows", failed.category, startedAt, { retryAfterMilliseconds: failed.retryAfterMilliseconds, retryCount: sent.retryCount }));
    const body = jsonOf(sent.response);
    if (this.contract.problemOf("PushReceipt", body) !== undefined) return finish(this.failure("pushRows", "bad_data", startedAt, { retryCount: sent.retryCount }));
    const receipt = body as { datasetId: string; pushId: string };
    if (receipt.datasetId !== request.datasetId || receipt.pushId !== request.pushId) return finish(this.failure("pushRows", "bad_data", startedAt, { retryCount: sent.retryCount }));
    return finish(createSuccessResult({ operation: "pushRows", value: { datasetId: request.datasetId, pushId: request.pushId, sentRowCount: rows.length, refusedRows }, durationMilliseconds: Date.now() - startedAt, retryCount: sent.retryCount }));
  }

  public async readReportStatus(context: CallContext, reportId: string, limits: CallLimits = {}): Promise<ConnectorResult<ReportStatus>> {
    const startedAt = Date.now();
    const finish = (result: ConnectorResult<ReportStatus>) => this.finish("readReportStatus", result, context, []);
    const early = this.refusalBeforeInput("readReportStatus", context, startedAt);
    if (early) return finish(early);
    if (typeof reportId !== "string" || !REPORT_ID.test(reportId)) return finish(refusalForInput("readReportStatus", "reportId", startedAt));

    const attempt = this.attemptOf(context);
    const sent = await this.parts.guard.run({
      operation: "readReportStatus", user: context.identity.reference, startedAt, callLimits: limits,
      failureOf: reportingFailureOf, send: (timeout) => this.parts.client.readReportStatus(attempt, reportId, timeout),
    });
    if (!sent.ok) return finish(sent.failure);
    const failed = reportingFailureOf(sent.response);
    if (failed) return finish(this.failure("readReportStatus", failed.category, startedAt, { retryAfterMilliseconds: failed.retryAfterMilliseconds, retryCount: sent.retryCount }));
    const body = jsonOf(sent.response);
    if (this.contract.problemOf("ReportStatus", body) !== undefined) return finish(this.failure("readReportStatus", "bad_data", startedAt, { retryCount: sent.retryCount }));
    const status = body as ReportStatus;
    if (status.reportId !== reportId) return finish(this.failure("readReportStatus", "bad_data", startedAt, { retryCount: sent.retryCount }));
    return finish(createSuccessResult({ operation: "readReportStatus", value: { reportId: status.reportId, status: status.status, link: status.link }, durationMilliseconds: Date.now() - startedAt, retryCount: sent.retryCount }));
  }

  /** Steps 1 and 2 of the refusal order, the same in every operation. */
  private refusalBeforeInput(operation: ReportingOperation, context: CallContext, startedAt: number): ConnectorFailureResult | undefined {
    return refusalForReadiness(operation, this.readiness(), startedAt) ?? refusalForIdentity(operation, context, startedAt);
  }

  /** The first field of a push that breaks the contract (step 3), or undefined. */
  private problemWithPush(request: PushInput): string | undefined {
    if (typeof request.datasetId !== "string" || !DATASET_ID.test(request.datasetId)) return "datasetId";
    if (typeof request.pushId !== "string" || !PUSH_ID.test(request.pushId)) return "pushId";
    if (!Array.isArray(request.records)) return "records";
    if (typeof request.beforeSend !== "function") return "beforeSend";
    return undefined;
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

  private failure(operation: ReportingOperation, category: SharedErrorCategory, startedAt: number, details: { retryAfterMilliseconds?: number; retryCount?: number } = {}): ConnectorFailureResult {
    return createFailureResult({ operation, category, durationMilliseconds: Date.now() - startedAt, ...details, retryCount: details.retryCount ?? 0 });
  }

  private finish<T>(operation: ReportingOperation, result: ConnectorResult<T>, context: CallContext, omittedFieldNames: string[]): ConnectorResult<T> {
    this.report(operation, result, context, omittedFieldNames);
    return result;
  }

  /** One payload-free diagnostic per call. */
  private report(operation: ReportingOperation, result: ConnectorResult<unknown>, context: CallContext, omittedFieldNames: string[]): void {
    const requestContext = context?.requestContext ?? createRequestContext();
    this.parts.onDiagnostic?.(createPayloadFreeDiagnostic({
      target: TARGET, operation, outcome: result.status === "success" ? "success" : result.error.category,
      durationMilliseconds: result.durationMilliseconds, retryCount: result.retryCount, omittedFieldNames,
      requestIdentifier: requestContext.requestIdentifier, correlationIdentifier: requestContext.correlationIdentifier,
    }));
  }
}
