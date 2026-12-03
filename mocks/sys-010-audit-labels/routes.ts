// The routes of the audit and labels mock (contracts/audit-labels-mock.openapi.yaml), below the `/m365` mount.
// The mock server has already checked the run and the mock token before a handler here is called.
// Every Graph-copy route answers in the Graph error body. Faults act on the Graph-copy routes; the status page, the
// received fields and the configured label lists are test controls and are never faulted (contract description).
// The token kind is a mock-only header: a real token carries its own kind, a mock token cannot.
import { randomUUID } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { BackendRouteContext, BackendRouteHandler } from "../shared/backend-router";
import type { ContractChecks } from "../shared/contract-checks";
import { getFaultBehavior } from "../shared/fault-modes";
import type { MockRun, MockRunManager } from "../shared/run-manager";
import { recordDocumentAuditEvent } from "./audit-recorder";
import type { AuditLabelsState, AuditQuery, WireRecord } from "./state";

const MOCK_VERSION = "1.1.0";
const COPIES_INTERFACE = "Microsoft Graph v1.0 (security/auditLog queries, driveItem assignSensitivityLabel, extractSensitivityLabels and retentionLabel), checked at OD-3 on 2026-12-03";
const MAX_BODY_BYTES = 16 * 1024;
const DEFAULT_PAGE_SIZE = 100;
const THROTTLED_RETRY_AFTER_SECONDS = 30;
const CLIENT_REQUEST_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SKIP_TOKEN = /^offset-(\d+)$/;

// The paths as the contract names them, which is how the contract checks find an operation.
const QUERIES_PATH = "/v1.0/security/auditLog/queries";
const RECORDS_PATH = "/v1.0/security/auditLog/queries/{queryId}/records";
const ASSIGN_PATH = "/v1.0/drives/{driveId}/items/{itemId}/assignSensitivityLabel";
const RETENTION_PATH = "/v1.0/drives/{driveId}/items/{itemId}/retentionLabel";

const QUERY_ROUTE = /^\/v1\.0\/security\/auditLog\/queries\/([^/]+)$/;
const RECORDS_ROUTE = /^\/v1\.0\/security\/auditLog\/queries\/([^/]+)\/records$/;
const DOCUMENT_ROUTE = /^\/v1\.0\/drives\/([^/]+)\/items\/([^/]+)\/(assignSensitivityLabel|extractSensitivityLabels|retentionLabel)$/;

export interface RouteDependencies {
  runs: MockRunManager;
  stateFor(run: MockRun): AuditLabelsState;
  checks: ContractChecks;
}

type TokenKind = "application" | "delegated";

type GraphCode = "invalidRequest" | "InvalidAuthenticationToken" | "accessDenied" | "itemNotFound" | "activityLimitReached" | "serviceNotAvailable";

interface Call {
  request: IncomingMessage;
  response: ServerResponse;
  run: MockRun;
  state: AuditLabelsState;
  checks: ContractChecks;
  url: URL;
  requestIdentifier: string;
  /** The JSON the caller sent; undefined when there was no body. `unreadable` when there was one that is not JSON. */
  body: unknown;
  bodyReadable: boolean;
}

function sendJson(response: ServerResponse, status: number, body: unknown): void {
  response.statusCode = status;
  response.setHeader("content-type", "application/json");
  response.end(JSON.stringify(body));
}

/** The Graph error body (contract `GraphErrorBody`). The message never repeats anything the caller sent. */
function sendGraphError(call: Call, status: number, code: GraphCode, message: string, retryAfterSeconds?: number): void {
  if (retryAfterSeconds !== undefined) call.response.setHeader("Retry-After", String(retryAfterSeconds));
  sendJson(call.response, status, {
    error: {
      code,
      message: message.slice(0, 200),
      innerError: { "request-id": randomUUID(), "client-request-id": call.requestIdentifier, date: call.run.time.now().toISOString() },
    },
  });
}

async function readBody(request: IncomingMessage): Promise<{ value: unknown; readable: boolean }> {
  const chunks: Buffer[] = [];
  let size = 0;
  try {
    for await (const chunk of request) {
      size += (chunk as Buffer).length;
      if (size > MAX_BODY_BYTES) return { value: undefined, readable: false };
      chunks.push(chunk as Buffer);
    }
    const text = Buffer.concat(chunks).toString("utf8");
    return text === "" ? { value: undefined, readable: true } : { value: JSON.parse(text), readable: true };
  } catch {
    // Unreadable JSON, or a caller that hung up part-way: either way there is no body to use.
    return { value: undefined, readable: false };
  }
}

function sleep(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function createRouteHandler(dependencies: RouteDependencies): BackendRouteHandler {
  const { runs, stateFor, checks } = dependencies;

  return async (request: IncomingMessage, response: ServerResponse, context: BackendRouteContext): Promise<void> => {
    const run = runs.getRun(context.runId);
    if (!run) {
      response.statusCode = 404;
      response.end();
      return;
    }
    const sentIdentifier = request.headers["client-request-id"];
    const body = await readBody(request);
    const call: Call = {
      request,
      response,
      run,
      state: stateFor(run),
      checks,
      url: new URL(request.url ?? "/", "http://127.0.0.1"),
      requestIdentifier: typeof sentIdentifier === "string" && CLIENT_REQUEST_ID.test(sentIdentifier) ? sentIdentifier.toLowerCase() : randomUUID(),
      body: body.value,
      bodyReadable: body.readable,
    };
    const route = `${request.method} ${context.subPath}`;

    try {
      await dispatch(call, route, context.subPath);
    } catch {
      // A defect in the mock must not leave the caller waiting; the reply says nothing of the cause.
      if (!response.headersSent) sendGraphError(call, 503, "serviceNotAvailable", "The audit and labels mock failed");
      logCall(call, "mock_error");
    }
  };

  async function dispatch(call: Call, route: string, subPath: string): Promise<void> {
    if (route === "GET /status") return showStatus(call);
    if (route === "GET /received-fields") return listReceivedFields(call);
    if (route === "GET /settings/labels") return showConfiguredLabels(call);
    if (route === `POST ${QUERIES_PATH}`) return graphCall(call, "application", () => createQuery(call));
    if (call.request.method === "GET" && RECORDS_ROUTE.test(subPath)) {
      return graphCall(call, "application", () => listRecords(call, RECORDS_ROUTE.exec(subPath)![1]));
    }
    if (call.request.method === "GET" && QUERY_ROUTE.test(subPath)) {
      return graphCall(call, "application", () => readQuery(call, QUERY_ROUTE.exec(subPath)![1]));
    }
    const document = DOCUMENT_ROUTE.exec(subPath);
    if (document) {
      const [, driveId, itemId, operation] = document;
      const method = call.request.method;
      if (operation === "assignSensitivityLabel" && method === "POST") return graphCall(call, "delegated", () => assignLabel(call, driveId, itemId));
      if (operation === "extractSensitivityLabels" && method === "POST") return graphCall(call, "delegated", () => extractLabels(call, driveId, itemId));
      if (operation === "retentionLabel" && method === "GET") return graphCall(call, "delegated", () => readRetention(call, driveId, itemId));
      if (operation === "retentionLabel" && method === "PATCH") return graphCall(call, "delegated", () => setRetention(call, driveId, itemId));
    }
    sendGraphError(call, 404, "itemNotFound", "No such route");
    logCall(call, "not_found");
  }

  /** Payload-free request log with the caller's request identifier (SIM-MCK-12). */
  function logCall(call: Call, outcome: string, fieldNames: string[] = [], dataClasses: string[] = ["security"]): void {
    runs.recordRequest(call.run.runId, { requestIdentifier: call.requestIdentifier, fieldNames, dataClasses, outcome });
  }

  /** The fault of the run, then the token kind of the route, then the work. Returns when the call is answered. */
  async function graphCall(call: Call, kind: TokenKind, work: () => void): Promise<void> {
    const fault = getFaultBehavior(call.run.faultMode);
    if (fault.status === "unavailable") {
      sendGraphError(call, 503, "serviceNotAvailable", "The audit and labels mock is down");
      logCall(call, call.run.faultMode);
      return;
    }
    if (fault.status === "throttled") {
      sendGraphError(call, 429, "activityLimitReached", "Too many requests", THROTTLED_RETRY_AFTER_SECONDS);
      logCall(call, call.run.faultMode);
      return;
    }
    // Slow mode: the work is still done after the wait, so a caller that gave up cannot tell whether it was done.
    if (fault.delayMilliseconds > 0) await sleep(fault.delayMilliseconds);

    call.state.noteFields(namesReceived(call));
    if (call.request.headers["x-mock-token-kind"] !== kind) {
      const needed = kind === "application" ? "an application" : "a delegated (signed-in user)";
      sendGraphError(call, 403, "accessDenied", `This route needs ${needed} token`);
      logCall(call, "forbidden", [], ["security"]);
      return;
    }
    work();
  }

  function namesReceived(call: Call): string[] {
    const fromBody = isObject(call.body) ? Object.keys(call.body) : [];
    return [...fromBody, ...call.url.searchParams.keys()];
  }

  function refuseRequest(call: Call, message: string): void {
    sendGraphError(call, 400, "invalidRequest", message);
    logCall(call, "refused");
  }

  function notFound(call: Call, message: string): void {
    sendGraphError(call, 404, "itemNotFound", message);
    logCall(call, "not_found", [], ["general"]);
  }

  function createQuery(call: Call): void {
    const refusal = call.bodyReadable ? call.checks.refusalOfBody(QUERIES_PATH, "post", call.body) : "The body is not readable JSON";
    if (refusal) return refuseRequest(call, refusal);
    const { displayName, filterStartDateTime, filterEndDateTime } = call.body as { displayName: string; filterStartDateTime: string; filterEndDateTime: string };
    if (Date.parse(filterStartDateTime) > Date.parse(filterEndDateTime)) return refuseRequest(call, "The window ends before it starts");
    const query = call.state.createQuery(displayName, filterStartDateTime, filterEndDateTime);
    sendJson(call.response, 201, query);
    logCall(call, "query_created", ["displayName", "filterStartDateTime", "filterEndDateTime"]);
  }

  function readQuery(call: Call, queryId: string): void {
    const query = call.state.getQuery(queryId);
    if (!query) return notFound(call, "No such audit query");
    sendJson(call.response, 200, query);
    logCall(call, "query_read");
  }

  function listRecords(call: Call, queryId: string): void {
    const query = call.state.getQuery(queryId);
    if (!query) return notFound(call, "No such audit query");
    for (const name of call.url.searchParams.keys()) {
      if (name !== "$top" && name !== "$skiptoken") return refuseRequest(call, "The query has a parameter the contract does not declare");
    }
    const top = call.url.searchParams.get("$top");
    if (top !== null) {
      const refusal = call.checks.refusalOfParameter(RECORDS_PATH, "get", "$top", top);
      if (refusal) return refuseRequest(call, refusal);
    }
    const pageSize = top === null ? DEFAULT_PAGE_SIZE : Number(top);
    const skipToken = call.url.searchParams.get("$skiptoken");
    const records = recordsServed(call, query);
    const start = skipToken === null ? 0 : Number(SKIP_TOKEN.exec(skipToken)?.[1] ?? Number.NaN);
    // Only a position this mock issued is accepted back.
    if (Number.isNaN(start) || start > records.length) return refuseRequest(call, "The $skiptoken was not issued by this mock");

    const page = records.slice(start, start + pageSize);
    const nextStart = start + page.length;
    const body: { value: WireRecord[]; "@odata.nextLink"?: string } = { value: page };
    if (nextStart < records.length) {
      const origin = `${(call.request.socket as { encrypted?: boolean }).encrypted ? "https" : "http"}://${call.request.headers.host ?? "127.0.0.1"}`;
      body["@odata.nextLink"] = `${origin}${call.url.pathname}?$top=${pageSize}&$skiptoken=offset-${nextStart}`;
    }
    sendJson(call.response, 200, body);
    logCall(call, "records_listed", ["$top", "$skiptoken"]);
  }

  /** The records this caller's persona may see, with the run's fault applied: duplicate repeats one, bad data adds a malformed one. */
  function recordsServed(call: Call, query: AuditQuery): WireRecord[] {
    const records = call.state.recordsOf(query, call.run.personaId);
    if (call.run.faultMode === "duplicate") {
      const repeated = call.state.duplicateOf(records);
      if (repeated) records.splice(records.findIndex((record) => record.id === repeated.id) + 1, 0, repeated);
    } else if (call.run.faultMode === "bad_data") {
      const malformed = call.state.malformedRecord();
      if (malformed) records.push(malformed);
    }
    return records;
  }

  function extractLabels(call: Call, driveId: string, itemId: string): void {
    const labels = call.state.sensitivityLabelsOf(driveId, itemId, call.run.personaId);
    if (!labels) return notFound(call, "No such document");
    sendJson(call.response, 200, { labels: labels.map((sensitivityLabelId) => ({ sensitivityLabelId })) });
    logCall(call, "labels_read", [], ["general"]);
  }

  function assignLabel(call: Call, driveId: string, itemId: string): void {
    // The metered call is counted as soon as it passes the token check, whatever happens next (decision 4).
    call.state.countAssignCall();
    const refusal = call.bodyReadable ? call.checks.refusalOfBody(ASSIGN_PATH, "post", call.body) : "The body is not readable JSON";
    if (refusal) return refuseRequest(call, refusal);
    const { sensitivityLabelId, justificationText } = call.body as { sensitivityLabelId: string; justificationText?: string };
    const result = call.state.assign(driveId, itemId, call.run.personaId, sensitivityLabelId, justificationText);
    if (result === "document_not_found") return notFound(call, "No such document");
    if (result === "label_not_found") return refuseRequest(call, "The sensitivity label is not one of the tenant's labels");
    if (result === "justification_required") return refuseRequest(call, "justificationText is required to lower a label");
    // F-007: a label change on a document is a FileModified event in this run's audit log, as SharePoint records it.
    recordDocumentAuditEvent(runs, call.run.runId, {
      requestId: call.requestIdentifier,
      operation: "FileModified",
      personaId: call.run.personaId,
      objectId: itemId,
      scope: "",
      sensitivityLabelId,
      at: call.run.time.now(),
    });
    // Accepted, as Graph answers; the mock has applied the label already.
    call.response.statusCode = 202;
    call.response.end();
    logCall(call, "label_assigned", ["sensitivityLabelId"], ["general"]);
  }

  function readRetention(call: Call, driveId: string, itemId: string): void {
    const found = call.state.retentionLabelOf(driveId, itemId, call.run.personaId);
    if (!found.found || found.name === undefined) return notFound(call, "No retention label on the document");
    sendJson(call.response, 200, { name: found.name });
    logCall(call, "retention_read", [], ["general"]);
  }

  function setRetention(call: Call, driveId: string, itemId: string): void {
    const refusal = call.bodyReadable ? call.checks.refusalOfBody(RETENTION_PATH, "patch", call.body) : "The body is not readable JSON";
    if (refusal) return refuseRequest(call, refusal);
    const { name } = call.body as { name: string };
    const result = call.state.setRetention(driveId, itemId, call.run.personaId, name);
    if (result === "document_not_found") return notFound(call, "No such document");
    if (result === "record_label") {
      sendGraphError(call, 403, "accessDenied", "Changing a label that declares a record needs a permission this app does not hold");
      logCall(call, "forbidden", ["name"], ["general"]);
      return;
    }
    if (result === "label_not_found") return refuseRequest(call, "The retention label is not one of the tenant's labels");
    sendJson(call.response, 200, { name });
    logCall(call, "retention_set", ["name"], ["general"]);
  }

  function showStatus(call: Call): void {
    sendJson(call.response, 200, {
      mock: "sys-010",
      mockVersion: MOCK_VERSION,
      copiesInterface: COPIES_INTERFACE,
      seedPackVersion: call.state.seedPackVersion,
      auditRecordCount: call.state.auditRecordCount(),
      labelChanges: call.state.labelChanges(),
      labelAssignCalls: call.state.labelAssignCalls(),
      monthlyLabelCallCap: call.state.monthlyLabelCallCap(),
    });
    logCall(call, "status");
  }

  function listReceivedFields(call: Call): void {
    sendJson(call.response, 200, { fields: call.state.listReceivedFields() });
    logCall(call, "read");
  }

  function showConfiguredLabels(call: Call): void {
    sendJson(call.response, 200, call.state.configuredLabels());
    logCall(call, "read", [], ["general"]);
  }
}
