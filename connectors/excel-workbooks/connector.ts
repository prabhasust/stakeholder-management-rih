// CON-07, the Excel workbooks connector: WorkbooksPort over Microsoft Graph (FR-002, FR-034 to FR-038, FR-042;
// S/contracts/notes-workbooks-ports.md). T038 builds the read path: one named table from a file in the signed-in user's
// own drive. Every call goes: refuse the caller and the inputs (mode and location are refused by the factory) -> the
// Graph requests -> each reply checked against the contract -> the one mapping to hub names. A failure at any step
// becomes a ConnectorResult with a shared category.
//
// Each request goes through the shared `CallGuard` (T093): the per-user limiter, then the breaker, then the attempts, each cut
// off at 8 seconds. A read is repeated twice at most for a throttled, unavailable or timed-out answer, never sooner than
// `Retry-After`; a write is repeated only when throttled, because a write that timed out may have been made and a repeat could
// make a second item. `health()` is a TLS connect and the breaker. The connector keeps no copy of a row or a workbook between
// calls and writes no cell value to any log (FR-042). A column of a class SYS-022 does not carry is dropped on write (FR-040).
import { randomUUID } from "node:crypto";
import { performance } from "node:perf_hooks";
import type { CircuitBreakerState } from "../shared/circuit-breaker";
import { CallGuard } from "../shared/call-guard";
import { createPayloadFreeDiagnostic } from "../shared/request-context";
import { createFailureResult, createSuccessResult, type ConnectorResult } from "../shared/result";
import { blankWorkbook } from "./blank-workbook";
import { checkReply, GraphClient, type GraphRequest } from "./graph-client";
import { toWorkbookTable, toWrittenCell, WORKBOOKS_READABLE_CLASSES, type GraphTableRow } from "./mapping";
import {
  WORKBOOKS_PORT_CAPABILITIES,
  type AllowedColumn,
  type CellValue,
  type CallContext,
  type HealthReport,
  type WorkbookTable,
  type WorkbooksCapability,
  type WorkbooksPort,
  type WriteListRequest,
  type WrittenWorkbook,
} from "./port";
import type { WorkbooksSettings } from "./settings";
import { asFailure, failureOfReply, isFailure, makeFailure, type WorkbookFailure } from "./vendor-errors";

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
  /** The requests repeated during the call. */
  retryCount: number;
  /** The names of columns not read (FR-040); never a value. */
  omittedFieldNames: string[];
}

/** The reply shapes the contract fixes, after `checkReply` has dropped anything it does not declare. */
interface DriveItemReply { id: string; webUrl?: string }
interface ColumnsReply { value: Array<{ name: string }> }
interface RowsReply { value: GraphTableRow[] }
interface SessionReply { id: string }
interface TableReply { id: string }

const LIST_SHEET = "List";
const ABOUT_SHEET = "About";
const LIST_TABLE = "SRIHList";
const ABOUT_TABLE = "SRIHAbout";
/** Wide and tall enough to hold any table this connector wrote before (60 columns, a header and 10,000 rows), so a clear removes it whole. */
const CLEAR_ADDRESS = "A1:BH10001";
const MAX_EXPORT_ROWS = 10_000;
const MAX_ABOUT_ROWS = 200;
/** The contract's longest cell text; a text that gets a leading `'` must still fit. */
const MAX_CELL_TEXT = 4_000;
/** One write carries at most about this many bytes of values, well under what Graph and the mock accept in one body. */
const MAX_WRITE_BYTES = 400_000;

/** "A" for 1, "Z" for 26, "AA" for 27: the column letters of a cell address. */
function columnLetters(count: number): string {
  let letters = "";
  for (let remaining = count; remaining > 0; remaining = Math.floor((remaining - 1) / 26)) letters = String.fromCharCode(65 + ((remaining - 1) % 26)) + letters;
  return letters;
}

/** The rows in runs that each fit one write. */
function* inPieces(rows: readonly CellValue[][]): Generator<CellValue[][]> {
  let piece: CellValue[][] = [];
  let bytes = 0;
  for (const row of rows) {
    const size = JSON.stringify(row).length;
    if (piece.length > 0 && bytes + size > MAX_WRITE_BYTES) {
      yield piece;
      piece = [];
      bytes = 0;
    }
    piece.push(row);
    bytes += size;
  }
  if (piece.length > 0) yield piece;
}

const isCell = (value: unknown): value is CellValue =>
  value === null || typeof value === "number" || typeof value === "boolean" || (typeof value === "string" && value.length <= MAX_CELL_TEXT - 1);

interface WritePlan {
  /** The header row, then the rows, of the columns that may be written, with the formula rule applied. */
  listValues: CellValue[][];
  aboutValues: CellValue[][];
  omittedColumns: string[];
}

/** Checks a write against the port and works out what goes: refused before any request, naming the part and never a value. */
function planWrite(request: WriteListRequest): WritePlan {
  const path = request?.path;
  const segments = typeof path === "string" ? path.split("/") : [];
  const pathFits = typeof path === "string" && path.length >= 1 && path.length <= 400 && PATH_SHAPE.test(path)
    && segments.every((segment) => segment !== "" && segment !== "." && segment !== "..");
  if (!pathFits) throw makeFailure("bad_data", { fieldName: "path" });
  const { columns, rows } = request.list ?? {};
  const columnsFit = Array.isArray(columns) && columns.length >= 1 && columns.length <= MAX_COLUMNS
    && columns.every((column) => typeof column?.header === "string" && column.header.length >= 1 && column.header.length <= MAX_HEADER_LENGTH - 1 && typeof column.dataClass === "string");
  if (!columnsFit) throw makeFailure("bad_data", { fieldName: "list" });
  if (!Array.isArray(rows)) throw makeFailure("bad_data", { fieldName: "list" });
  if (rows.length > MAX_EXPORT_ROWS) throw makeFailure("bad_data", { fieldName: "list", ruleId: "too_large" });
  if (!rows.every((row) => Array.isArray(row) && row.length === columns.length && row.every(isCell))) throw makeFailure("bad_data", { fieldName: "list" });
  const about = request.about;
  const aboutFits = Array.isArray(about) && about.length <= MAX_ABOUT_ROWS && about.every((entry) => Array.isArray(entry) && entry.length === 2 && entry.every((text) => typeof text === "string" && text.length <= MAX_CELL_TEXT - 1));
  if (!aboutFits) throw makeFailure("bad_data", { fieldName: "about" });

  // A column of a class SYS-022 does not carry is dropped here, and only its name goes on (FR-040).
  const kept = columns.flatMap((column, position) => (WORKBOOKS_READABLE_CLASSES.includes(column.dataClass) ? [position] : []));
  if (kept.length === 0) throw makeFailure("bad_data", { fieldName: "list" });
  const omittedColumns = columns.filter((_column, position) => !kept.includes(position)).map((column) => column.header);
  return {
    listValues: [kept.map((position) => columns[position].header), ...rows.map((row) => kept.map((position) => toWrittenCell(row[position])))],
    // The About table's two columns are `item` and `value` (data-model §4.2).
    aboutValues: [["item", "value"], ...about.map(([item, value]) => [toWrittenCell(item), toWrittenCell(value)])],
    omittedColumns,
  };
}

export class ExcelWorkbooksConnector implements WorkbooksPort {
  /** The Graph client. Public so a test harness can watch requests leave; nothing else uses it. */
  public readonly client: GraphClient;
  /** The limiter, breaker and attempts of every request; it holds counts and the breaker state only. */
  private readonly guard: CallGuard;

  public constructor(private readonly settings: WorkbooksSettings) {
    this.client = new GraphClient(settings);
    this.guard = new CallGuard(settings.limits, settings.requestLimit, settings.processingLocation, WORKBOOKS_READABLE_CLASSES, (error) => (isFailure(error) ? error.category : undefined));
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

  /**
   * Writes a list and its "About" note as two tables in a workbook in the caller's own drive (F-033 FR-034, FR-038; port
   * contract). Only columns of a class SYS-022 carries are written; the rest are dropped and named, and never sent. A file that
   * exists is written over only when `replaceExisting` is true. Once the workbook session is open, a failure leaves the
   * workbook part-written, so the failure is `timeout` with rule `outcome_unknown` (the backend answers 503 outcome_unknown);
   * the next refresh writes the workbook whole again.
   */
  public async writeListTable(context: CallContext, request: WriteListRequest): Promise<ConnectorResult<WrittenWorkbook>> {
    return this.run("writeListTable", context, async (notes) => {
      this.refuseCaller(context);
      const plan = planWrite(request);
      notes.omittedFieldNames.push(...plan.omittedColumns);
      const existing = await this.findItem(context, notes, request.path);
      if (existing !== undefined && !request.replaceExisting) throw makeFailure("conflict");
      const item = existing ?? await this.createFile(context, notes, request.path);
      const itemPath = `/me/drive/items/${encodeURIComponent(item.id)}/workbook`;
      const session = await this.send<SessionReply>(context, notes, "createSession", { method: "POST", path: `${itemPath}/createSession`, body: { json: { persistChanges: true } } }, true);
      try {
        await this.writeSheet(context, notes, { itemPath, sessionId: session.id, sheet: LIST_SHEET, table: LIST_TABLE, values: plan.listValues });
        await this.writeSheet(context, notes, { itemPath, sessionId: session.id, sheet: ABOUT_SHEET, table: ABOUT_TABLE, values: plan.aboutValues });
      } catch {
        // The shared categories have no "outcome unknown"; `timeout` is the one the backend already tells that way (503 outcome_unknown).
        throw makeFailure("timeout", { ruleId: "outcome_unknown" });
      } finally {
        // The changes are saved already (`persistChanges`), so a session that will not close changes nothing.
        await this.send(context, notes, "closeSession", { method: "POST", path: `${itemPath}/closeSession`, sessionId: session.id }, false).catch(() => undefined);
      }
      // The address to open the workbook is kept only when it is an https address; anything else is not offered.
      const openUrl = typeof item.webUrl === "string" && item.webUrl.startsWith("https://") ? item.webUrl : undefined;
      return { path: request.path, rowCount: request.list.rows.length, omittedColumns: plan.omittedColumns, ...(openUrl === undefined ? {} : { openUrl }) };
    });
  }

  /** The drive item at the path, or undefined when there is none. Another user's file is none too (XW-02). */
  private async findItem(context: CallContext, notes: CallNotes, path: string): Promise<DriveItemReply | undefined> {
    try {
      return await this.get<DriveItemReply>(context, notes, "getItemByPath", `/me/drive/root:/${encodePath(path)}`);
    } catch (error) {
      if (asFailure(error).category === "not_found") return undefined;
      throw error;
    }
  }

  /** Uploads the blank workbook with conflict behaviour `fail`: a file made since `findItem` looked is a conflict, never overwritten. */
  private createFile(context: CallContext, notes: CallNotes, path: string): Promise<DriveItemReply> {
    return this.send<DriveItemReply>(context, notes, "createWorkbookFile", {
      method: "PUT", path: `/me/drive/root:/${encodePath(path)}:/content`, query: { "@microsoft.graph.conflictBehavior": "fail" }, body: { bytes: blankWorkbook() },
    }, true);
  }

  /** Clears the sheet, writes the values (a few thousand rows at a time), and makes them a named table. */
  private async writeSheet(
    context: CallContext, notes: CallNotes, sheet: { itemPath: string; sessionId: string; sheet: string; table: string; values: CellValue[][] },
  ): Promise<void> {
    const { itemPath, sessionId, values } = sheet;
    const sheetPath = `${itemPath}/worksheets/${sheet.sheet}`;
    const lastColumn = columnLetters(values[0].length);
    await this.send(context, notes, "clearRange", { method: "POST", path: `${sheetPath}/range(address='${CLEAR_ADDRESS}')/clear`, body: { json: { applyTo: "All" } }, sessionId }, false);
    let first = 0;
    for (const rows of inPieces(values)) {
      const address = `A${first + 1}:${lastColumn}${first + rows.length}`;
      await this.send(context, notes, "writeRange", { method: "PATCH", path: `${sheetPath}/range(address='${address}')`, body: { json: { values: rows } }, sessionId }, true);
      first += rows.length;
    }
    const added = await this.send<TableReply>(context, notes, "addTable", { method: "POST", path: `${sheetPath}/tables/add`, body: { json: { address: `A1:${lastColumn}${values.length}`, hasHeaders: true } }, sessionId }, true);
    await this.send(context, notes, "renameTable", { method: "PATCH", path: `${itemPath}/tables/${encodeURIComponent(added.id)}`, body: { json: { name: sheet.table } }, sessionId }, false);
  }

  /** Sends one write and returns its body checked against the contract, or throws the failure the reply stands for. */
  private async send<T = undefined>(
    context: CallContext, notes: CallNotes, operationId: string,
    request: Pick<GraphRequest, "method" | "path" | "query" | "body" | "sessionId">, hasBody: boolean,
  ): Promise<T> {
    const reply = await this.guarded(context, notes, request.method !== "GET", () => this.client.send({
      ...request, token: context.userToken, tokenKind: "delegated",
      requestIdentifier: notes.requestIdentifier, attemptTimeoutMilliseconds: this.settings.limits.attemptTimeoutMilliseconds,
    }));
    const failure = failureOfReply(reply);
    if (failure) throw failure;
    return (hasBody ? checkReply(operationId, reply.status, reply.body) : undefined) as T;
  }

  /**
   * One request through the framework rules: the per-user limiter first (a held-back request never reaches Graph), then the
   * breaker and the attempts. A throttled or unavailable reply is thrown here so the attempt is repeated; any other reply is
   * the answer. A write is repeated only when throttled (the request was not processed).
   */
  private async guarded<R extends { status: number; headers: Record<string, string | string[] | undefined> }>(
    context: CallContext, notes: CallNotes, isWrite: boolean, send: () => Promise<R>,
  ): Promise<R> {
    const wait = this.guard.overLimitWait(context.identity.reference);
    if (wait !== undefined) throw makeFailure("throttled", { retryAfterMilliseconds: wait });
    return this.guard.guarded(async () => {
      const sent = await send();
      const failure: WorkbookFailure | undefined = failureOfReply(sent);
      if (failure?.retryable) throw failure;
      return sent;
    }, notes, () => makeFailure("unavailable"), isWrite ? (category) => category === "throttled" : undefined);
  }

  /**
   * Available when a TLS connection to the configured address is made and the breaker lets calls through. No token is
   * sent and no workbook is read; the answer is a value, never a failure.
   */
  public async health(): Promise<HealthReport> {
    // canPass first: a breaker whose open period has ended closes here, as it would for the next call.
    const passes = this.guard.canPass();
    const reachable = await this.client.canConnect(this.settings.limits.attemptTimeoutMilliseconds);
    return { state: reachable && passes ? "available" : "unavailable", breaker: this.guard.state() };
  }

  /**
   * Test-only state report (T-STL-01): what the connector holds between calls. Only the breaker state and the limiter
   * counts, keyed by user reference; never a row, a cell, a path, a token or a reference.
   */
  public stateReport(): { breaker: CircuitBreakerState; limiterCounts: Record<string, number> } {
    return { breaker: this.guard.state(), limiterCounts: this.guard.limiterCounts() };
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
    const notes: CallNotes = { requestIdentifier: requestIdentifierOf(context), retryCount: 0, omittedFieldNames: [] };
    let result: ConnectorResult<T>;
    try {
      const value = await step(notes);
      result = createSuccessResult({ operation, value, durationMilliseconds: performance.now() - started, retryCount: notes.retryCount });
    } catch (error) {
      const failure = asFailure(error);
      result = createFailureResult({
        operation, category: failure.category, durationMilliseconds: performance.now() - started, retryCount: notes.retryCount,
        retryAfterMilliseconds: failure.retryAfterMilliseconds, fieldName: failure.fieldName, ruleId: failure.ruleId,
      });
    }
    this.settings.onDiagnostic?.(createPayloadFreeDiagnostic({
      target: TARGET,
      operation,
      outcome: result.status === "success" ? "success" : result.error.category,
      durationMilliseconds: result.durationMilliseconds,
      retryCount: notes.retryCount,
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
    const reply = await this.guarded(context, notes, false, () => this.client.send({
      method: "GET", path, query, token: context.userToken, tokenKind: "delegated",
      requestIdentifier: notes.requestIdentifier, attemptTimeoutMilliseconds: this.settings.limits.attemptTimeoutMilliseconds,
    }));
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
