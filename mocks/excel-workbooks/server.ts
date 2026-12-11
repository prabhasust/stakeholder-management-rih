// The workbooks mock: stands in for the Microsoft Graph v1.0 drive item and workbook slice CON-07 uses (SYS-022;
// FR-044, FR-045). Test code, never deployed to a client (FR-046, SIM-MCK-18). It answers only the ten routes of
// contracts/excel-graph.openapi.yaml, in the caller's own drive, over TLS 1.2 or higher on loopback (127.0.0.1:3454 by
// default), to mock tokens it issued for a live run. What it applies and leaves out: description.ts and
// S/mock-specifications/workbooks-mock.md.
//
// One call goes: find the route -> check the token and its kind (XW-03) -> the self-throttle (XW-06) -> the run's
// fault -> find the file in the caller's own drive (XW-01, XW-02) -> the operation -> the log -> the reply.
import { createHash } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import { issueMockCredential } from "../shared/persona";
import type { MockRun } from "../shared/run-manager";
import { loadMockSeed } from "../shared/seed-loader";
import {
  OUTLOOK_RUN_PERSONA, bearerToken, listenOnLoopback, requestIdOf,
  type ListeningOutlookMock, type OutlookMockOptions, type OutlookRequestLogEntry, type OutlookRun,
} from "../outlook-mail/server";
import type { NotesMockDescription } from "../onenote-notes/description";
import { fitsRange, isAllowedPath, isDelegatedKind, isLiveSession, seededUserIds } from "./access-rules";
import { describeWorkbooksMock } from "./description";
import { DriveStore, parseRange, type CellValue, type HeldWorkbook } from "./drive-store";
import {
  DEFAULT_RETRY_AFTER_SECONDS, DEFAULT_SLOW_DELAY_MILLISECONDS, driveError, graphError, invalidRequest, notFound, replyForFault, sendReply, sleep,
  type WorkbookReply,
} from "./faults";
import { SELF_THROTTLE, SelfThrottle } from "./self-throttle";

const SEED_NAME = "sys-022";
export const DEFAULT_EXCEL_WORKBOOKS_MOCK_PORT = 3454; // DEC-F033-MERGE-01: off 3450, which the F-037 portal mock holds
/** The contract's upload limit for the blank workbook (excel-graph.openapi.yaml createWorkbookFile). */
const MAX_UPLOAD_BYTES = 65_536;
const MAX_JSON_BYTES = 1_048_576;
const ZIP_SIGNATURE = Buffer.from([0x50, 0x4b, 0x03, 0x04]);
const WEB_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const SHEETS = new Set(["List", "About"]);
const TABLE_NAMES = new Set(["SRIHList", "SRIHAbout"]);
const MAX_ROWS_PER_PAGE = 500;
const MAX_VALUE_ROWS = 10_001;
const MAX_VALUE_COLUMNS = 60;
const MAX_TEXT_LENGTH = 4000;

export interface WorkbooksMockOptions extends OutlookMockOptions {
  /**
   * The SHA-256 of the one blank workbook the hub sends (XW-04). The blank workbook is built by the export code (T073),
   * which does not exist when this mock is first built; until the started system gives the hash, the mock accepts any
   * ZIP-signed upload of at most 65,536 bytes (ASSUMPTION in implementation-notes.md).
   */
  blankWorkbookSha256?: string;
}

// A type alias, so a test may read an entry as a plain record of fields.
export type WorkbookRequestLogEntry = OutlookRequestLogEntry & { writtenHeaders?: string[] };

export interface WorkbooksStatusView {
  runId: string;
  faultMode: string;
  /** Requests by `operation:status`; counts only, never a cell value, path or name (P-03). */
  requestCounts: Record<string, number>;
  fileCount: number;
  tableCount: number;
}

export interface ExcelWorkbooksMock {
  createRun(settings?: { simulationNow?: Date }): OutlookRun;
  endRun(runId: string): boolean;
  /** Returns the run to its seed state and clears its request log (SIM-MCK-06, SIM-MCK-15). */
  resetRun(runId: string): boolean;
  listen(port: number): Promise<ListeningOutlookMock>;
  describe(): NotesMockDescription;
  requestLog(runId: string): WorkbookRequestLogEntry[];
  statusView(runId: string): WorkbooksStatusView;
  seedSummary(runId: string): { packVersion: string; fileCount: number; tableCount: number } | undefined;
  /** What a test may see of one user's drive: ids, paths and counts, never a cell. */
  drive(runId: string, userId: string): Array<{ id: string; path: string; tableCount: number; cellCount: number }>;
  /** Scenario seam: puts a file with one table in one user's own drive. A test uses it; the hub has no route to it. */
  placeTable(runId: string, userId: string, path: string, table: { sheet: string; name: string; columns: string[]; rows: Array<Array<string | number | boolean | null>> }): void;
  /** Scenario seam: one table of one user's own file, header and rows as held; undefined when there is none. A test uses it. */
  tableOf(runId: string, userId: string, path: string, table: string): { columns: string[]; rows: Array<Array<string | number | boolean | null>> } | undefined;
}

type Operation =
  | "getItemByPath" | "createWorkbookFile" | "createSession" | "closeSession" | "listTableColumns" | "listTableRows"
  | "clearRange" | "writeRange" | "addTable" | "renameTable";

interface Route {
  operation: Operation;
  path?: string;
  itemId?: string;
  table?: string;
  sheet?: string;
  address?: string;
}

const ITEM = String.raw`^\/v1\.0\/me\/drive\/items\/([^/]+)\/workbook`;
const PATHS = {
  create: /^\/v1\.0\/me\/drive\/root:\/(.+):\/content$/,
  byPath: /^\/v1\.0\/me\/drive\/root:\/(.+?):?$/,
  createSession: new RegExp(`${ITEM}\\/createSession$`),
  closeSession: new RegExp(`${ITEM}\\/closeSession$`),
  columns: new RegExp(`${ITEM}\\/tables\\/([^/]+)\\/columns$`),
  rows: new RegExp(`${ITEM}\\/tables\\/([^/]+)\\/rows$`),
  clear: new RegExp(`${ITEM}\\/worksheets\\/([^/]+)\\/range\\(address='([^']*)'\\)\\/clear$`),
  write: new RegExp(`${ITEM}\\/worksheets\\/([^/]+)\\/range\\(address='([^']*)'\\)$`),
  addTable: new RegExp(`${ITEM}\\/worksheets\\/([^/]+)\\/tables\\/add$`),
  rename: new RegExp(`${ITEM}\\/tables\\/([^/]+)$`),
};

/** The ten routes; nothing else is served (own drive only, no delete, no other user, XW-01). */
function findRoute(method: string, pathname: string): Route | undefined {
  const decoded = (value: string): string => {
    try {
      return decodeURIComponent(value);
    } catch {
      return "\u0000";
    }
  };
  const match = (pattern: RegExp): string[] | undefined => pattern.exec(pathname)?.slice(1).map(decoded);
  let found: string[] | undefined;
  if (method === "PUT" && (found = match(PATHS.create))) return { operation: "createWorkbookFile", path: found[0] };
  if (method === "GET" && (found = match(PATHS.byPath))) return { operation: "getItemByPath", path: found[0] };
  if (method === "POST" && (found = match(PATHS.createSession))) return { operation: "createSession", itemId: found[0] };
  if (method === "POST" && (found = match(PATHS.closeSession))) return { operation: "closeSession", itemId: found[0] };
  if (method === "GET" && (found = match(PATHS.columns))) return { operation: "listTableColumns", itemId: found[0], table: found[1] };
  if (method === "GET" && (found = match(PATHS.rows))) return { operation: "listTableRows", itemId: found[0], table: found[1] };
  if (method === "POST" && (found = match(PATHS.clear))) return { operation: "clearRange", itemId: found[0], sheet: found[1], address: found[2] };
  if (method === "PATCH" && (found = match(PATHS.write))) return { operation: "writeRange", itemId: found[0], sheet: found[1], address: found[2] };
  if (method === "POST" && (found = match(PATHS.addTable))) return { operation: "addTable", itemId: found[0], sheet: found[1] };
  if (method === "PATCH" && (found = match(PATHS.rename))) return { operation: "renameTable", itemId: found[0], table: found[1] };
  return undefined;
}

/** Reads a request body up to a limit; undefined when it is longer (the rest is dropped). */
function readBytes(request: IncomingMessage, limit: number): Promise<Buffer | undefined> {
  return new Promise((resolve) => {
    let received = 0;
    const chunks: Buffer[] = [];
    request.on("data", (chunk: Buffer) => {
      received += chunk.length;
      if (received <= limit) chunks.push(chunk);
    });
    request.on("end", () => resolve(received > limit ? undefined : Buffer.concat(chunks)));
    request.on("error", () => resolve(undefined));
  });
}

async function readJsonObject(request: IncomingMessage): Promise<Record<string, unknown> | undefined> {
  const bytes = await readBytes(request, MAX_JSON_BYTES);
  if (!bytes) return undefined;
  try {
    const parsed: unknown = JSON.parse(bytes.toString("utf8"));
    return typeof parsed === "object" && parsed !== null && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : undefined;
  } catch {
    return undefined;
  }
}

/** True when the object has exactly these keys: the contract's bodies allow no other property. */
const hasOnly = (body: Record<string, unknown>, keys: string[]): boolean => Object.keys(body).length === keys.length && keys.every((key) => Object.hasOwn(body, key));

/** The contract's Values: at most 10,001 rows of at most 60 cells, each a string (at most 4,000 characters), number, boolean or null. */
function asValues(value: unknown): CellValue[][] | undefined {
  if (!Array.isArray(value) || value.length > MAX_VALUE_ROWS) return undefined;
  const rows: CellValue[][] = [];
  for (const row of value as unknown[]) {
    if (!Array.isArray(row) || row.length > MAX_VALUE_COLUMNS) return undefined;
    for (const cell of row as unknown[]) {
      const allowed = cell === null || typeof cell === "number" || typeof cell === "boolean" || (typeof cell === "string" && cell.length <= MAX_TEXT_LENGTH);
      if (!allowed) return undefined;
    }
    rows.push(row as CellValue[]);
  }
  return rows;
}

/** A whole number within bounds from a query value, or undefined when absent; NaN when present and wrong. */
function wholeNumber(value: string | null, minimum: number, maximum: number): number | undefined {
  if (value === null) return undefined;
  const parsed = /^\d{1,9}$/.test(value) ? Number(value) : Number.NaN;
  return parsed >= minimum && parsed <= maximum ? parsed : Number.NaN;
}

const driveItem = (workbook: HeldWorkbook) => ({ id: workbook.id, name: workbook.name, webUrl: workbook.webUrl, file: { mimeType: WEB_MIME } });

interface RunExtras {
  log: WorkbookRequestLogEntry[];
}

export function createExcelWorkbooksMock(options: WorkbooksMockOptions): ExcelWorkbooksMock {
  const { manager } = options;
  const slowDelay = options.slowDelayMilliseconds ?? DEFAULT_SLOW_DELAY_MILLISECONDS;
  const retryAfter = options.retryAfterSeconds ?? DEFAULT_RETRY_AFTER_SECONDS;
  manager.registerStateFactory(SEED_NAME, (seed) => new DriveStore(seed));

  const tokens = new Map<string, { runId: string; userId: string }>();
  const extras = new Map<string, RunExtras>();
  const throttle = new SelfThrottle();
  const storeOf = (runId: string): DriveStore | undefined => manager.getBackendState<DriveStore>(runId);

  manager.onReset((runId) => {
    if (!extras.has(runId)) return;
    extras.set(runId, { log: [] });
    throttle.clearRun(runId);
  });

  function log(run: MockRun, entry: Omit<WorkbookRequestLogEntry, "at" | "origin">): void {
    extras.get(run.runId)?.log.push({ ...entry, origin: "hub", at: run.time.now().getTime() });
    manager.recordRequest(run.runId, { requestIdentifier: entry.requestId, fieldNames: [], dataClasses: [], outcome: `${entry.operation}:${entry.outcome}`, origin: "hub" });
  }

  /** XW-04: the upload is the blank workbook, no bigger than the contract's limit. */
  function isBlankWorkbook(bytes: Buffer): boolean {
    if (options.blankWorkbookSha256 !== undefined) return createHash("sha256").update(bytes).digest("hex") === options.blankWorkbookSha256;
    return bytes.subarray(0, ZIP_SIGNATURE.length).equals(ZIP_SIGNATURE);
  }

  async function createFile(route: Route, request: IncomingMessage, url: URL, store: DriveStore, userId: string): Promise<WorkbookReply> {
    const bytes = await readBytes(request, MAX_UPLOAD_BYTES);
    const path = route.path ?? "";
    if (url.searchParams.get("@microsoft.graph.conflictBehavior") !== "fail" || !isAllowedPath(path) || !bytes || !isBlankWorkbook(bytes)) return invalidRequest();
    const created = store.create(userId, path);
    if (!created) return driveError(409, "nameAlreadyExists", "An item with this name already exists.");
    return { status: 201, body: driveItem(created) };
  }

  /** The write routes: the file is found first (404), then the session (400), then the body (400). */
  async function writeOperation(route: Route, request: IncomingMessage, store: DriveStore, workbook: HeldWorkbook): Promise<WorkbookReply> {
    const body = route.operation === "closeSession" ? {} : await readJsonObject(request);
    if (route.operation === "createSession") {
      if (!body || !hasOnly(body, ["persistChanges"]) || body.persistChanges !== true) return invalidRequest();
      return { status: 201, body: { id: store.openSession(workbook) } };
    }
    const sessionId = request.headers["workbook-session-id"];
    if (!isLiveSession(workbook.sessions, sessionId)) return invalidRequest();
    if (route.operation === "closeSession") {
      store.closeSession(workbook, sessionId);
      return { status: 204 };
    }
    if (!body) return invalidRequest();
    const sheet = route.sheet ?? "";
    switch (route.operation) {
      case "writeRange": {
        const range = parseRange(route.address ?? "");
        const values = hasOnly(body, ["values"]) ? asValues(body.values) : undefined;
        if (!SHEETS.has(sheet) || !range || !values || !fitsRange(range, values)) return invalidRequest();
        store.write(workbook, sheet, range, values);
        // XW-05: the first row of a write that starts at the top of the sheet is its header row; names only, never values.
        const writtenHeaders = range.firstRow === 1 ? (values[0] ?? []).map((cell) => String(cell ?? "").slice(0, 255)) : undefined;
        return { status: 200, body: { address: route.address }, writtenHeaders };
      }
      case "clearRange": {
        const range = parseRange(route.address ?? "");
        if (!SHEETS.has(sheet) || !range || !hasOnly(body, ["applyTo"]) || body.applyTo !== "All") return invalidRequest();
        store.clear(workbook, sheet, range);
        return { status: 204 };
      }
      case "addTable": {
        const address = typeof body.address === "string" && body.address.length <= 50 ? body.address : "";
        const range = parseRange(address);
        if (!SHEETS.has(sheet) || !range || !hasOnly(body, ["address", "hasHeaders"]) || body.hasHeaders !== true) return invalidRequest();
        const table = store.addTable(workbook, sheet, range);
        return table ? { status: 201, body: { id: table.id, name: table.name } } : invalidRequest();
      }
      case "renameTable": {
        const table = store.findTable(workbook, route.table ?? "");
        if (!table) return notFound();
        if (!hasOnly(body, ["name"]) || typeof body.name !== "string" || !TABLE_NAMES.has(body.name)) return invalidRequest();
        if (workbook.tables.some((other) => other !== table && other.name === body.name)) return driveError(409, "nameAlreadyExists", "A table with this name already exists.");
        table.name = body.name;
        return { status: 200 };
      }
      default:
        return invalidRequest();
    }
  }

  function readOperation(route: Route, url: URL, origin: string, run: MockRun, store: DriveStore, workbook: HeldWorkbook): WorkbookReply {
    const malformed: WorkbookReply = { status: 200, bytes: Buffer.from(store.malformedPayload, "utf8") };
    if (route.operation === "getItemByPath") return run.faultMode === "bad_data" ? malformed : { status: 200, body: driveItem(workbook) };
    const query = url.searchParams;
    const table = store.findTable(workbook, route.table ?? "");
    if (route.operation === "listTableColumns") {
      if (query.get("$select") !== "name") return invalidRequest();
      if (!table) return notFound();
      return run.faultMode === "bad_data" ? malformed : { status: 200, body: { value: store.columnsOf(workbook, table).map((name) => ({ name })) } };
    }
    const top = wholeNumber(query.get("$top"), 1, MAX_ROWS_PER_PAGE);
    const skip = wholeNumber(query.get("$skip"), 0, 1_000_000);
    if (Number.isNaN(top) || Number.isNaN(skip)) return invalidRequest();
    if (!table) return notFound();
    if (run.faultMode === "bad_data") return malformed;
    const start = skip ?? 0;
    const end = start + (top ?? MAX_ROWS_PER_PAGE);
    const all = store.rowsOf(workbook, table);
    const value = all.slice(start, end).map((row, offset) => ({ index: start + offset, values: [row] }));
    // duplicate (workbooks-mock.md): the first row of the asked table again, with the same index.
    if (run.faultMode === "duplicate" && value.length > 0) value.push(structuredClone(value[0]));
    const body: Record<string, unknown> = { value };
    if (end < all.length) {
      const next = new URL(url);
      next.searchParams.set("$skip", String(end));
      body["@odata.nextLink"] = `${origin}${next.pathname}${next.search}`;
    }
    return { status: 200, body };
  }

  async function operate(route: Route, request: IncomingMessage, url: URL, run: MockRun, store: DriveStore, userId: string): Promise<WorkbookReply> {
    if (route.operation === "createWorkbookFile") return createFile(route, request, url, store, userId);
    const origin = `https://${request.headers.host ?? "127.0.0.1"}`;
    if (route.operation === "getItemByPath") {
      request.resume();
      const path = route.path ?? "";
      if (!isAllowedPath(path)) return invalidRequest();
      const workbook = store.findByPath(userId, path);
      return workbook ? readOperation(route, url, origin, run, store, workbook) : notFound();
    }
    const workbook = store.findById(userId, route.itemId ?? "");
    if (!workbook) {
      request.resume();
      return notFound();
    }
    if (route.operation === "listTableColumns" || route.operation === "listTableRows") {
      request.resume();
      return readOperation(route, url, origin, run, store, workbook);
    }
    return writeOperation(route, request, store, workbook);
  }

  async function handle(request: IncomingMessage, response: ServerResponse): Promise<void> {
    const url = new URL(request.url ?? "/", "https://127.0.0.1");
    const route = findRoute(request.method ?? "", url.pathname);
    if (!route) {
      request.resume();
      return sendReply(response, notFound());
    }
    // XW-03: only a token this mock issued for a live run is accepted; a real token is not.
    const token = bearerToken(request);
    const issued = token ? tokens.get(token) : undefined;
    const run = issued ? manager.getRun(issued.runId) : undefined;
    const store = run ? storeOf(run.runId) : undefined;
    if (!issued || !run || !store) {
      request.resume();
      return sendReply(response, graphError(401, "InvalidAuthenticationToken", "The access token is missing or was not issued by this mock."));
    }
    const requestId = requestIdOf(request);
    const finish = (reply: WorkbookReply): void => {
      if (!request.readableEnded) request.resume();
      log(run, { requestId, operation: route.operation, userId: issued.userId, outcome: String(reply.status), ...(reply.writtenHeaders ? { writtenHeaders: reply.writtenHeaders } : {}) });
      sendReply(response, reply);
    };
    if (!isDelegatedKind(request.headers["x-mock-token-kind"])) return finish(graphError(403, "ErrorAccessDenied", "The token kind is not delegated."));
    // XW-06: the mock's own throttle, per run and user, on the run's own clock.
    if (!throttle.allow(`${run.runId}|${issued.userId}`, run.time.now().getTime())) {
      return finish(graphError(429, "ApplicationThrottled", "Too many requests.", { "Retry-After": String(SELF_THROTTLE.retryAfterSeconds) }));
    }
    const faultReply = replyForFault(run.faultMode, retryAfter);
    if (faultReply) return finish(faultReply);
    if (run.faultMode === "slow") await sleep(slowDelay);
    return finish(await operate(route, request, url, run, store, issued.userId));
  }

  return {
    createRun(settings = {}) {
      // The seed is checked against the pack version first, so a stale seed stops the run (SYN-SEED-04, FR-048).
      loadMockSeed(SEED_NAME, { seedsFolder: options.seedsFolder });
      const run = manager.create(OUTLOOK_RUN_PERSONA, SEED_NAME, settings.simulationNow ?? new Date());
      extras.set(run.runId, { log: [] });
      const issuedTokens: Record<string, string> = {};
      for (const userId of seededUserIds()) {
        const credential = issueMockCredential(userId, run.runId).credential;
        tokens.set(credential, { runId: run.runId, userId });
        issuedTokens[userId] = credential;
      }
      return { runId: run.runId, tokens: issuedTokens };
    },
    endRun(runId) {
      for (const [token, issued] of tokens) if (issued.runId === runId) tokens.delete(token);
      extras.delete(runId);
      throttle.clearRun(runId);
      return manager.end(runId);
    },
    resetRun(runId) {
      const run = manager.getRun(runId);
      return run ? manager.reset(runId, run.personaId) : false;
    },
    listen: (port) => listenOnLoopback(port, handle, graphError(503, "ServiceUnavailable", "The workbooks mock failed.")),
    describe: describeWorkbooksMock,
    requestLog: (runId) => [...(extras.get(runId)?.log ?? [])],
    statusView(runId) {
      const requestCounts: Record<string, number> = {};
      for (const entry of extras.get(runId)?.log ?? []) {
        const key = `${entry.operation}:${entry.outcome}`;
        requestCounts[key] = (requestCounts[key] ?? 0) + 1;
      }
      const counts = storeOf(runId)?.counts();
      return { runId, faultMode: manager.getRun(runId)?.faultMode ?? "none", requestCounts, fileCount: counts?.fileCount ?? 0, tableCount: counts?.tableCount ?? 0 };
    },
    seedSummary(runId) {
      const store = storeOf(runId);
      return store ? { packVersion: store.seedPackVersion, ...store.counts() } : undefined;
    },
    drive: (runId, userId) => storeOf(runId)?.summaryOf(userId) ?? [],
    tableOf: (runId, userId, path, table) => storeOf(runId)?.tableOf(userId, path, table),
    placeTable(runId, userId, path, table) {
      const store = storeOf(runId);
      if (store === undefined) throw new Error("The workbooks mock has no such run.");
      store.placeTable(userId, path, table);
    },
  };
}
