// CON-25, the reference database connector (contracts/wider-backend-ports.md sections 1 and 3; FR-005, FR-006, FR-007b, FR-011 to
// FR-013, FR-016). A call goes: blocked? -> signed-in person? -> input against the contract and the query list -> one request ->
// reply checked against the contract. In that order, and every refusal before the request sends nothing. It is read-only: the
// only requests are a GET of a table page and the POST of a named query. It keeps no row and no reply (FR-004). One attempt per
// call here: the limiter, retry and breaker come with T030. It holds no access rule: the backend decides what a person may see.
import { createSchemaChecker } from "../shared/contract-schema";
import type { ConnectorReadiness } from "../shared/readiness";
import { createPayloadFreeDiagnostic, createRequestContext, type ConnectorDiagnostic } from "../shared/request-context";
import { createFailureResult, createSuccessResult, type ConnectorFailureResult, type ConnectorResult } from "../shared/result";
import type { ConnectorMode, SharedErrorCategory } from "../shared/types";
import {
  jsonOf, readinessOfRecord, refusalForIdentity, refusalForInput, refusalForReadiness,
  type CallContext, type CallLimits, type TargetRecord, type WiderAttempt,
} from "../shared/wider-backend";
import type { WiderGuard } from "../shared/wider-guard";
import type { DatabaseClient } from "./database-client";
import { isCursor, problemWithQuery, REFERENCE_CONTRACT_PATH, wireBodyOf, type NamedQueryRequest } from "./named-queries";
import {
  REFERENCE_DATABASE_OPERATIONS, REFERENCE_TABLES,
  type ReferenceDatabaseHealth, type ReferenceDatabaseOperation, type ReferenceDatabasePort, type ReferencePage, type ReferenceTable,
} from "./port";
import type { ReferenceDatabaseSettings } from "./settings";
import { databaseFailureOf } from "./vendor-errors";

const TARGET = "SYS-025";

/** The diagnostic of one call: F-002's payload-free fields. */
export type ReferenceDatabaseDiagnostic = ConnectorDiagnostic;

export interface ReferenceDatabaseConnectorParts {
  settings: ReferenceDatabaseSettings;
  client: DatabaseClient;
  /** The limiter, breaker and attempts every call goes through (DEC-F042-08). */
  guard: WiderGuard;
  /** The catalogue record, read each time it is asked (a test gives a fixed one). */
  targetRecord(): TargetRecord;
  onDiagnostic?: (diagnostic: ReferenceDatabaseDiagnostic) => void;
}

export class ReferenceDatabaseConnector implements ReferenceDatabasePort {
  private readonly contract = createSchemaChecker(REFERENCE_CONTRACT_PATH);

  public constructor(private readonly parts: ReferenceDatabaseConnectorParts) {}

  public capabilities(): ConnectorResult<readonly string[]> {
    return createSuccessResult({ operation: "capabilities", value: [...REFERENCE_DATABASE_OPERATIONS] });
  }

  public readiness(): ConnectorReadiness {
    return readinessOfRecord(this.parts.targetRecord());
  }

  public async health(context: CallContext): Promise<ConnectorResult<ReferenceDatabaseHealth>> {
    const startedAt = Date.now();
    const readiness = this.readiness();
    const mode: ConnectorMode = this.parts.settings.mode;
    const result = createSuccessResult<ReferenceDatabaseHealth>({ operation: "health", value: { status: readiness.state === "blocked" ? "blocked" : this.parts.guard.isOpen() ? "unavailable" : "ok", mode }, durationMilliseconds: Date.now() - startedAt });
    this.report("health", result, context);
    return result;
  }

  public async readReferencePage(context: CallContext, request: { table: ReferenceTable; after?: string }, limits: CallLimits = {}): Promise<ConnectorResult<ReferencePage>> {
    const startedAt = Date.now();
    const finish = (result: ConnectorResult<ReferencePage>) => this.finish("readReferencePage", result, context);
    const early = this.refusalBeforeInput("readReferencePage", context, startedAt);
    if (early) return finish(early);
    if (typeof request !== "object" || request === null) return finish(refusalForInput("readReferencePage", "(body)", startedAt));
    if (!REFERENCE_TABLES.includes(request.table)) return finish(refusalForInput("readReferencePage", "table", startedAt));
    if (request.after !== undefined && !isCursor(request.after)) return finish(refusalForInput("readReferencePage", "after", startedAt));

    const attempt = this.attemptOf(context);
    const sent = await this.parts.guard.run({
      operation: "readReferencePage", user: context.identity.reference, startedAt, callLimits: limits,
      failureOf: databaseFailureOf, send: (timeout) => this.parts.client.readReferencePage(attempt, request.table, request.after, timeout),
    });
    return finish(sent.ok ? this.checkedResult("readReferencePage", sent.response, startedAt, sent.retryCount) : sent.failure);
  }

  public async runNamedQuery(context: CallContext, request: NamedQueryRequest, limits: CallLimits = {}): Promise<ConnectorResult<ReferencePage>> {
    const startedAt = Date.now();
    const finish = (result: ConnectorResult<ReferencePage>) => this.finish("runNamedQuery", result, context);
    const early = this.refusalBeforeInput("runNamedQuery", context, startedAt);
    if (early) return finish(early);
    const bad = problemWithQuery(request);
    if (bad !== undefined) return finish(refusalForInput("runNamedQuery", bad, startedAt));

    const attempt = this.attemptOf(context);
    const sent = await this.parts.guard.run({
      operation: "runNamedQuery", user: context.identity.reference, startedAt, callLimits: limits,
      failureOf: databaseFailureOf, send: (timeout) => this.parts.client.runNamedQuery(attempt, request.name, wireBodyOf(request), timeout),
    });
    return finish(sent.ok ? this.checkedResult("runNamedQuery", sent.response, startedAt, sent.retryCount) : sent.failure);
  }

  /** Steps 1 and 2 of the refusal order, the same in every operation. */
  private refusalBeforeInput(operation: ReferenceDatabaseOperation, context: CallContext, startedAt: number): ConnectorFailureResult | undefined {
    return refusalForReadiness(operation, this.readiness(), startedAt) ?? refusalForIdentity(operation, context, startedAt);
  }

  /** The page a response stands for: a failure by its status, or a reply that fits the contract's ReferencePage. */
  private checkedResult(operation: ReferenceDatabaseOperation, response: Parameters<typeof jsonOf>[0], startedAt: number, retryCount: number): ConnectorResult<ReferencePage> {
    const failed = databaseFailureOf(response);
    if (failed) return this.failure(operation, failed.category, startedAt, { retryAfterMilliseconds: failed.retryAfterMilliseconds, ruleId: failed.ruleId, retryCount });
    const page = this.checkedPage(response);
    if (page === undefined) return this.failure(operation, "bad_data", startedAt, { retryCount });
    return createSuccessResult({ operation, value: page, durationMilliseconds: Date.now() - startedAt, retryCount });
  }

  /** A reply that fits ReferencePage, with a row repeated on the page dropped by `rowId` (T-FLT-05), or undefined. Nothing else is kept. */
  private checkedPage(response: Parameters<typeof jsonOf>[0]): ReferencePage | undefined {
    const body = jsonOf(response);
    if (this.contract.problemOf("ReferencePage", body) !== undefined) return undefined;
    const page = body as ReferencePage;
    const seen = new Set<string>();
    const rows = page.rows.filter((row) => (seen.has(row.rowId) ? false : (seen.add(row.rowId), true)));
    return { rows, nextCursor: page.nextCursor };
  }

  private attemptOf(context: CallContext): WiderAttempt {
    return { userToken: context.userToken as string, requestIdentifier: context.requestContext.requestIdentifier };
  }

  private failure(operation: ReferenceDatabaseOperation, category: SharedErrorCategory, startedAt: number, details: { retryAfterMilliseconds?: number; ruleId?: string; retryCount?: number } = {}): ConnectorFailureResult {
    return createFailureResult({ operation, category, durationMilliseconds: Date.now() - startedAt, ...details, retryCount: details.retryCount ?? 0 });
  }

  private finish<T>(operation: ReferenceDatabaseOperation, result: ConnectorResult<T>, context: CallContext): ConnectorResult<T> {
    this.report(operation, result, context);
    return result;
  }

  /** One payload-free diagnostic per call. */
  private report(operation: ReferenceDatabaseOperation, result: ConnectorResult<unknown>, context: CallContext): void {
    const requestContext = context?.requestContext ?? createRequestContext();
    this.parts.onDiagnostic?.(createPayloadFreeDiagnostic({
      target: TARGET, operation, outcome: result.status === "success" ? "success" : result.error.category,
      durationMilliseconds: result.durationMilliseconds, retryCount: result.retryCount, omittedFieldNames: [],
      requestIdentifier: requestContext.requestIdentifier, correlationIdentifier: requestContext.correlationIdentifier,
    }));
  }
}
