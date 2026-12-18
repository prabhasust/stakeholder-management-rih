// F-014 CR-F014-01 A (FR-010, FR-012, FR-014; ADR-F014-02) and F-016 CR-F016-01 F (FR-013, FR-017): the records mock's
// `$batch`, one change set of 2 to 200 writes applied all together or not at all, as the signed-in user. A write is a
// PATCH of one record (a create or a change), or, for F-016, a POST that associates two records or a DELETE that
// disassociates them. Each write is judged by the same rules as the single call (writeRecord, associateRecords,
// disassociateRecords). The run's store is copied before the first write and put back if any write fails, so none of
// a failed change set is kept. Node runs one request handler at a time and nothing here waits, so two change sets
// never interleave: that is the "one lock" a real store gives with its transaction.
import type { IncomingHttpHeaders } from "node:http";
import { isKnownEntitySet } from "./columns";
import { API_BASE, type OperationContext } from "./operation-context";
import { associateRecords, disassociateRecords, writeRecord } from "./operations";
import { badRequestReply, type Reply } from "./reply";
import type { ColumnValues } from "./store";

export const MIN_CHANGE_SET_WRITES = 2;
// F-034 CR-06: 200, so a migration or a reorder of a long list is one all-or-none change (F-016 allowed 60).
export const MAX_CHANGE_SET_WRITES = 200;

const ID = "[0-9a-fA-F-]{36}";
// A record's address as a request of a change set names it, as a path (the host is dropped before this is applied).
const RECORD_PATH = new RegExp(`^${API_BASE.replaceAll(".", "\\.")}/([a-z_]+)\\((${ID})\\)$`);
const ASSOCIATION_PATH = new RegExp(`^${API_BASE.replaceAll(".", "\\.")}/([a-z_]+)\\((${ID})\\)/([a-z_]+)/\\$ref$`);
const REQUEST_FIELDS = ["id", "atomicityGroup", "method", "url", "headers", "body"];
const HEADER_NAMES = ["If-Match", "If-None-Match"];

type WriteKind = "record" | "associate" | "disassociate";

export interface ChangeSetWrite {
  requestId: string;
  kind: WriteKind;
  entitySet: string;
  id: string;
  /** The relationship, for an association. */
  navigation?: string;
  /** The `$id` of a disassociation. */
  target: string | null;
  headers: IncomingHttpHeaders;
  body: ColumnValues;
}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

function addressOf(url: unknown): URL | undefined {
  try {
    return typeof url === "string" ? new URL(url, "https://mock.invalid") : undefined;
  } catch {
    return undefined;
  }
}

/** What kind of write a method and path make, with the table, id and relationship they name; nothing for any other. */
function kindOf(method: unknown, address: URL): Pick<ChangeSetWrite, "kind" | "entitySet" | "id" | "navigation"> | undefined {
  const record = RECORD_PATH.exec(address.pathname);
  const association = ASSOCIATION_PATH.exec(address.pathname);
  if (method === "PATCH" && record) return { kind: "record", entitySet: record[1], id: record[2].toLowerCase() };
  if (method === "POST" && association) return { kind: "associate", entitySet: association[1], id: association[2].toLowerCase(), navigation: association[3] };
  if (method === "DELETE" && association) return { kind: "disassociate", entitySet: association[1], id: association[2].toLowerCase(), navigation: association[3] };
  return undefined;
}

/** One request of the change set, or nothing when it is not a write the contract declares. */
function readWrite(request: unknown): ChangeSetWrite | undefined {
  if (!isObject(request) || Object.keys(request).some((field) => !REQUEST_FIELDS.includes(field))) return undefined;
  const address = addressOf(request.url);
  const headers = request.headers ?? {};
  if (!address || !isObject(headers)) return undefined;
  const found = kindOf(request.method, address);
  if (!found || !isKnownEntitySet(found.entitySet)) return undefined;
  // A delete carries no body; every other write carries one object.
  if (found.kind !== "disassociate" && !isObject(request.body)) return undefined;
  if (Object.keys(headers).some((name) => !HEADER_NAMES.includes(name) || typeof headers[name] !== "string")) return undefined;
  // writeRecord reads headers the way Node gives them: lower case.
  const lowerCase = Object.fromEntries(Object.entries(headers).map(([name, value]) => [name.toLowerCase(), value as string]));
  return {
    requestId: String(request.id ?? ""), ...found, target: address.searchParams.get("$id"),
    headers: lowerCase, body: isObject(request.body) ? request.body : {},
  };
}

/** One write, judged by the rules of the single call of the same kind. */
function runWrite(context: OperationContext, write: ChangeSetWrite): Reply {  const writeContext = { ...context, headers: write.headers };
  if (write.kind === "associate") return associateRecords(writeContext, write.entitySet, write.id, write.navigation as string, write.body);
  if (write.kind === "disassociate") return disassociateRecords(writeContext, write.entitySet, write.id, write.navigation as string, write.target);
  return writeRecord(writeContext, write.entitySet, write.id, write.body);
}

/**
 * applyChangeSet: every write applied, or none. A malformed change set (not 2 to 200 writes of the three kinds) is 400
 * before any write. A write that fails ends the change set with that write's status and error, and nothing is kept.
 * `onWrite` is told the status of each write tried, so the request log shows every store call (SIM-CON-08).
 */
export function applyChangeSet(context: OperationContext, body: ColumnValues, onWrite: (status: number) => void): Reply {
  return applyChangeSetWith(context, body, onWrite, runWrite, MAX_CHANGE_SET_WRITES);
}

/** The part of the context a change set needs; the AI Suggestion log writer has no signed-in user to put in the rest. */
type ChangeSetStore = Pick<OperationContext, "store" | "faultMode" | "headers">;

/**
 * The change set's whole run, with the judge of each write given: the signed-in user's rules (`runWrite`), or the AI
 * Suggestion log writer's (RS-28). `most` is the largest set the caller may send (the writer's is 52, data-model 5.1).
 */
export function applyChangeSetWith<C extends ChangeSetStore>(
  context: C, body: ColumnValues, onWrite: (status: number) => void,
  judge: (context: C & { atCommit: NonNullable<OperationContext["atCommit"]> }, write: ChangeSetWrite) => Reply, most: number,
): Reply {
  const requests = body.requests;
  if (!Array.isArray(requests) || requests.length < MIN_CHANGE_SET_WRITES || requests.length > most) {
    return badRequestReply(`A change set holds ${MIN_CHANGE_SET_WRITES} to ${most} writes.`);
  }
  const writes = requests.map(readWrite);
  if (writes.some((write) => write === undefined)) return badRequestReply("Each write of a change set is a PATCH of one record, or a POST or DELETE of one association.");
  // bad_data: the reply is malformed and nothing is applied, so the caller cannot be told a change set it never saw.
  if (context.faultMode === "bad_data") return { status: 200, body: context.store.malformedFixture() };

  const restore = context.store.snapshot();
  const responses: ColumnValues[] = [];
  const atCommit: NonNullable<OperationContext["atCommit"]> = [];
  for (const write of writes as ChangeSetWrite[]) {
    const reply = judge({ ...context, atCommit }, write);
    onWrite(reply.status);
    if (reply.status >= 300) {
      restore();
      return reply;
    }
    responses.push({ id: write.requestId, status: reply.status, headers: reply.headers ?? {} });
  }
  const broken = atCommit.map((judgeAtCommit) => judgeAtCommit()).find((refusal) => refusal !== undefined);
  if (broken) {
    restore();
    return broken;
  }
  return { status: 200, body: { responses } };
}
