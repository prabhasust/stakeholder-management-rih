// F-014 CR-F014-01 A (FR-010, FR-012, FR-014; ADR-F014-02): the records mock's `$batch`, one change set of 2 to 10
// writes applied all together or not at all, as the signed-in user. Each write is judged by the same rules as a
// single write (writeRecord). The run's store is copied before the first write and put back if any write fails, so
// none of a failed change set is kept. Node runs one request handler at a time and nothing here waits, so two
// change sets never interleave: that is the "one lock" a real store gives with its transaction.
import type { IncomingHttpHeaders } from "node:http";
import { isKnownEntitySet } from "./columns";
import { API_BASE, type OperationContext } from "./operation-context";
import { writeRecord } from "./operations";
import { badRequestReply, type Reply } from "./reply";
import type { ColumnValues } from "./store";

export const MIN_CHANGE_SET_WRITES = 2;
export const MAX_CHANGE_SET_WRITES = 10;

// A record's address, with or without the host, as a request of a change set names it.
const WRITE_ADDRESS = new RegExp(`^(?:https://[^/]+)?${API_BASE.replaceAll(".", "\\.")}/([a-z_]+)\\(([0-9a-fA-F-]{36})\\)$`);
const REQUEST_FIELDS = ["id", "atomicityGroup", "method", "url", "headers", "body"];
const HEADER_NAMES = ["If-Match", "If-None-Match"];

interface ChangeSetWrite {
  requestId: string;
  entitySet: string;
  id: string;
  headers: IncomingHttpHeaders;
  body: ColumnValues;
}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

/** One request of the change set, or nothing when it is not a PATCH of one record the contract declares. */
function readWrite(request: unknown): ChangeSetWrite | undefined {
  if (!isObject(request) || Object.keys(request).some((field) => !REQUEST_FIELDS.includes(field))) return undefined;
  const address = typeof request.url === "string" ? WRITE_ADDRESS.exec(request.url) : null;
  const headers = request.headers ?? {};
  if (request.method !== "PATCH" || !address || !isKnownEntitySet(address[1]) || !isObject(request.body) || !isObject(headers)) return undefined;
  if (Object.keys(headers).some((name) => !HEADER_NAMES.includes(name) || typeof headers[name] !== "string")) return undefined;
  // writeRecord reads headers the way Node gives them: lower case.
  const lowerCase = Object.fromEntries(Object.entries(headers).map(([name, value]) => [name.toLowerCase(), value as string]));
  return { requestId: String(request.id ?? ""), entitySet: address[1], id: address[2].toLowerCase(), headers: lowerCase, body: request.body };
}

/**
 * applyChangeSet: every write applied, or none. A malformed change set (not 2 to 10 PATCH writes) is 400 before any
 * write. A write that fails ends the change set with that write's status and error, and nothing is kept.
 * `onWrite` is told the status of each write tried, so the request log shows every store call (SIM-CON-08).
 */
export function applyChangeSet(context: OperationContext, body: ColumnValues, onWrite: (status: number) => void): Reply {
  const requests = body.requests;
  if (!Array.isArray(requests) || requests.length < MIN_CHANGE_SET_WRITES || requests.length > MAX_CHANGE_SET_WRITES) {
    return badRequestReply(`A change set holds ${MIN_CHANGE_SET_WRITES} to ${MAX_CHANGE_SET_WRITES} writes.`);
  }
  const writes = requests.map(readWrite);
  if (writes.some((write) => write === undefined)) return badRequestReply("Each write of a change set is a PATCH of one record.");
  // bad_data: the reply is malformed and nothing is applied, so the caller cannot be told a change set it never saw.
  if (context.faultMode === "bad_data") return { status: 200, body: context.store.malformedFixture() };

  const restore = context.store.snapshot();
  const responses: ColumnValues[] = [];
  for (const write of writes as ChangeSetWrite[]) {
    const reply = writeRecord({ ...context, headers: write.headers }, write.entitySet, write.id, write.body);
    onWrite(reply.status);
    if (reply.status >= 300) {
      restore();
      return reply;
    }
    responses.push({ id: write.requestId, status: reply.status, headers: reply.headers ?? {} });
  }
  return { status: 200, body: { responses } };
}
