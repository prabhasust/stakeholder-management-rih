// CON-07, the Excel workbooks connector: WorkbooksPort over Microsoft Graph (FR-002, FR-034 to FR-038, FR-042;
// S/contracts/notes-workbooks-ports.md). T038 builds the read path: one named table from a file in the signed-in user's
// own drive. Every call goes: refuse the caller and the inputs (mode and location are refused by the factory) -> the
// Graph requests -> each reply checked against the contract -> the one mapping to hub names. A failure at any step
// becomes a ConnectorResult with a shared category.
//
// Not built here, on purpose (assumptions A-T1 and A-T2): the retry, time limit, breaker, per-user limiter and the
// data class filter on writes are T092 and T093; `health()` and `writeListTable` are stubs that refuse `unavailable`
// and send nothing, so a missing build can never look like a success. The connector keeps no copy of a row or a
// workbook between calls and writes no cell value to any log (FR-042).
import { randomUUID } from "node:crypto";
import { performance } from "node:perf_hooks";
import { createPayloadFreeDiagnostic } from "../shared/request-context";
import { createFailureResult, createSuccessResult, type ConnectorResult } from "../shared/result";
import { checkReply, GraphClient } from "./graph-client";
import { toWorkbookTable, type GraphTableRow } from "./mapping";
import {
  WORKBOOKS_PORT_CAPABILITIES,
  type AllowedColumn,
  type CallContext,
  type HealthReport,
  type WorkbookTable,
  type WorkbooksCapability,
  type WorkbooksPort,
  type WriteListRequest,
  type WrittenWorkbook,
} from "./port";
import type { WorkbooksSettings } from "./settings";
import { asFailure, failureOfReply, makeFailure } from "./vendor-errors";

const TARGET = "CON-07";
const MAX_TOKEN_LENGTH = 8_192;
/** What `client-request-id` may hold (contract: at most 64 characters); another value is replaced by a new UUID. */
const REQUEST_ID = /^[A-Za-z0-9-]{1,64}$/;
/** The contract's `Path`: no `\ : * ? " < > |`, ends in `.xlsx`; and CON-07 allows no `..` segment or leading `/`. */
const PATH_SHAPE = /^[^\\:*?"<>|]+\.xlsx$/;
const TABLE_NAME = /^[A-Za-z_][A-Za-z0-9_]{0,99}$/;
const MAX_ALLOWED_COLUMNS = 60;
const MAX_HEADER_LENGTH = 255;

// CON-07 §6: at most 2,000 rows and 60 columns, read 500 rows to a request.
const MAX_ROWS = 2_000;
const MAX_COLUMNS = 60;
const ROWS_PER_REQUEST = 500;

/** What one call notes while it runs, for its diagnostic. */
interface CallNotes {
  requestIdentifier: string;
  /** The names of columns not read (FR-040); never a value. */
  omittedFieldNames: string[];
}

/** The reply shapes the contract fixes, after `checkReply` has dropped anything it does not declare. */
interface DriveItemReply { id: string }
interface ColumnsReply { value: Array<{ name: string }> }
interface RowsReply { value: GraphTableRow[] }

export class ExcelWorkbooksConnector implements WorkbooksPort {
  /** The Graph client. Public so a test harness can watch requests leave; nothing else uses it. */
  public readonly client: GraphClient;

  public constructor(private readonly settings: WorkbooksSettings) {
    this.client = new GraphClient(settings);
  }

  public async readTable(context: CallContext, path: string, table: string, allowedColumns: readonly AllowedColumn[]): Promise<ConnectorResult<WorkbookTable>> {
    return this.run("readTable", context, async (notes) => {
      this.refuseCaller(context);
      this.refuseInputs(path, table, allowedColumns);
      const item = await this.get<DriveItemReply>(context, notes, "getItemByPath", `/me/drive/root:/${encodePath(path)}`);
      const itemPath = `/me/drive/items/${encodeURIComponent(item.id)}/workbook/tables/${encodeURIComponent(table)}`;
      const wider = (body: unknown): boolean => Array.isArray((body as ColumnsReply | undefined)?.value) && (body as ColumnsReply).value.length > MAX_COLUMNS;
      const columns = (await this.get<ColumnsReply>(context, notes, "listTableColumns", `${itemPath}/columns`, { $select: "name" }, wider)).value.map((column) => column.name);
      const rows = await this.readRows(context, notes, itemPath, columns.length);
      const result = toWorkbookTable(table, columns, rows, allowedColumns);
      notes.omittedFieldNames.push(...result.omittedColumns);
      return result;
    });
  }

  /** A stub until T072 (A-T2): refuses `unavailable` with no request sent, so it can never look like a success. */
  public async writeListTable(context: CallContext, request: WriteListRequest): Promise<ConnectorResult<WrittenWorkbook>> {
    void request;
    return this.run("writeListTable", context, async () => { throw makeFailure("unavailable"); });
  }

  /** A stub until T092 (A-T1): always `unavailable`, so a caller cannot rely on a health check that does not exist yet. */
  public async health(): Promise<HealthReport> {
    return { state: "unavailable", breaker: "closed" };
  }

  public capabilities(): readonly WorkbooksCapability[] {
    return [...WORKBOOKS_PORT_CAPABILITIES];
  }

  /**
   * Runs one operation, turns what it returns or throws into a ConnectorResult, and sends one payload-free diagnostic:
   * target, operation, outcome (`success` or the category), duration, retries, the names of columns left out and the
   * request id (FR-042).
   */
  private async run<T>(operation: string, context: CallContext, step: (notes: CallNotes) => Promise<T>): Promise<ConnectorResult<T>> {
    const started = performance.now();
    const notes: CallNotes = { requestIdentifier: requestIdentifierOf(context), omittedFieldNames: [] };
    let result: ConnectorResult<T>;
    try {
      const value = await step(notes);
      result = createSuccessResult({ operation, value, durationMilliseconds: performance.now() - started, retryCount: 0 });
    } catch (error) {
      const failure = asFailure(error);
      result = createFailureResult({
        operation, category: failure.category, durationMilliseconds: performance.now() - started, retryCount: 0,
        retryAfterMilliseconds: failure.retryAfterMilliseconds, fieldName: failure.fieldName, ruleId: failure.ruleId,
      });
    }
    this.settings.onDiagnostic?.(createPayloadFreeDiagnostic({
      target: TARGET,
      operation,
      outcome: result.status === "success" ? "success" : result.error.category,
      durationMilliseconds: result.durationMilliseconds,
      retryCount: 0,
      omittedFieldNames: notes.omittedFieldNames,
      requestIdentifier: notes.requestIdentifier,
      correlationIdentifier: context?.requestContext?.correlationIdentifier,
    }));
    return result;
  }

  /** Only a signed-in user with their own token may read a drive (FR-035): a service identity is refused. */
  private refuseCaller(context: CallContext): void {
    const token = context?.userToken;
    if (context?.identity?.kind !== "signed-in" || !token || token.length > MAX_TOKEN_LENGTH) throw makeFailure("unauthorised");
  }

  /** Inputs that do not fit the port are refused before any request, naming the field and never its value. */
  private refuseInputs(path: string, table: string, allowedColumns: readonly AllowedColumn[]): void {
    const segments = typeof path === "string" ? path.split("/") : [];
    const pathFits = typeof path === "string" && path.length >= 1 && path.length <= 400 && PATH_SHAPE.test(path)
      && segments.every((segment) => segment !== "" && segment !== "." && segment !== "..");
    if (!pathFits) throw makeFailure("bad_data", { fieldName: "path" });
    if (typeof table !== "string" || !TABLE_NAME.test(table)) throw makeFailure("bad_data", { fieldName: "table" });
    const columnsFit = Array.isArray(allowedColumns) && allowedColumns.length >= 1 && allowedColumns.length <= MAX_ALLOWED_COLUMNS
      && allowedColumns.every((column) => typeof column?.header === "string" && column.header.length >= 1 && column.header.length <= MAX_HEADER_LENGTH && typeof column.dataClass === "string");
    if (!columnsFit) throw makeFailure("bad_data", { fieldName: "allowedColumns" });
  }

  /** Sends one GET and returns its body checked against the contract, or throws the failure the reply stands for. */
  private async get<T>(
    context: CallContext, notes: CallNotes, operationId: string, path: string, query?: Record<string, string>,
    /** True when a body that fails the contract failed because it is too big, so the refusal says `too_large`. */
    isTooLarge?: (body: unknown) => boolean,
  ): Promise<T> {
    const reply = await this.client.send({
      method: "GET", path, query, token: context.userToken, tokenKind: "delegated",
      requestIdentifier: notes.requestIdentifier, attemptTimeoutMilliseconds: this.settings.attemptTimeoutMilliseconds,
    });
    const failure = failureOfReply(reply);
    if (failure) throw failure;
    try {
      return checkReply(operationId, reply.status, reply.body) as T;
    } catch (error) {
      // The contract itself caps a column list at 60 names, so a wider table fails the contract check; that is a size
      // refusal (CON-07 §6), not a malformed reply.
      if (isTooLarge?.(reply.body)) throw makeFailure("bad_data", { ruleId: "too_large" });
      throw error;
    }
  }

  /**
   * Reads the table's rows 500 at a time. A row index seen twice is kept once (duplicate mode, CON-07 §7). The read
   * stops at the first page with fewer than 500 new rows; more than 2,000 rows is `too_large`, with nothing returned.
   */
  private async readRows(context: CallContext, notes: CallNotes, itemPath: string, columnCount: number): Promise<GraphTableRow[]> {
    const seen = new Map<number, GraphTableRow>();
    let skip = 0;
    // 2,000 rows are four full pages and a fifth that comes back empty; one more page would only repeat the check.
    for (let page = 0; page <= MAX_ROWS / ROWS_PER_REQUEST; page += 1) {
      const reply = await this.get<RowsReply>(context, notes, "listTableRows", `${itemPath}/rows`, { $top: String(ROWS_PER_REQUEST), $skip: String(skip) });
      const fresh = reply.value.filter((row) => !seen.has(row.index));
      for (const row of fresh) {
        // One row of cells, as wide as the table: anything else is not a table this connector understands.
        if (row.values.length !== 1 || row.values[0].length !== columnCount) throw makeFailure("bad_data");
        seen.set(row.index, row);
      }
      if (seen.size > MAX_ROWS) throw makeFailure("bad_data", { ruleId: "too_large" });
      if (fresh.length < ROWS_PER_REQUEST) break;
      skip += ROWS_PER_REQUEST;
    }
    return [...seen.values()];
  }
}

/** Each segment of a path encoded on its own, so `/` stays the separator and nothing else can change the address. */
function encodePath(path: string): string {
  return path.split("/").map(encodeURIComponent).join("/");
}

/** The caller's request id when it fits `client-request-id`; otherwise a new one, so the call can still be traced. */
function requestIdentifierOf(context: CallContext | undefined): string {
  const given = context?.requestContext?.requestIdentifier;
  return typeof given === "string" && REQUEST_ID.test(given) ? given : randomUUID();
}
