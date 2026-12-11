// Calls F-013's three read doors on a started system, as a seeded user, and checks replies against the records
// contract (F-013 T016, T017; contracts/records-bff.openapi.yaml). Test code only.
import { randomUUID } from "node:crypto";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { seededUsers, type SeededUser } from "../../data/synthetic/seeded-users";
import { dereference, followRef, type Json } from "./openapi-refs";
import { sendRequest } from "./identity-mock-harness";

/**
 * What a call to the backend needs of a started system. Named here, not imported from started-system.ts, so this file does
 * not import the file that imports it back (dependency-cruiser rule no-circular-dependencies); a StartedSystem fits it.
 */
export interface StartedBackend {
  certificate: Buffer;
  addresses: Record<string, string>;
}

export const RECORDS_CONTRACT = "specs/013-record-screens-framework/contracts/records-bff.openapi.yaml";

/** The roles that give view on business records (F-006 ROLE_RIGHTS). */
const BUSINESS_VIEW_ROLES = ["engager", "relationship_owner", "executive", "approver", "data_steward", "se_lead"];

/** A seeded user who may view business records but does not hold the opinion column profile (FR-019, DC-08). */
export function userWithoutColumnProfile(): SeededUser {
  const user = seededUsers().find((candidate) => !candidate.holdsColumnProfile && candidate.roles.some((role) => BUSINESS_VIEW_ROLES.includes(role)));
  if (!user) throw new Error("No seeded user with business view lacks the column profile.");
  return user;
}

/** One record as the doors return it (contract schema RecordView). */
export interface RecordView {
  id: string;
  table: string;
  version: string;
  displayName: string | null;
  state: "active" | "archived";
  sensitivity: string;
  fields: Record<string, unknown>;
  maskedFields: string[];
  allowedActions: string[];
}

export interface DoorReply {
  status: number;
  headers: Record<string, string | string[] | undefined>;
  text: string;
  /**
   * The parsed body, or undefined when there is none. Left untyped on purpose: the tests read a page, a record or a
   * problem from it, and each is checked against the contract's schema by `contractErrors`, not by this type.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  body: any;
  requestId: string;
}

export interface ListParameters {
  fields: string[];
  sort?: string;
  order?: "asc" | "desc";
  filter?: Record<string, string>;
  includeArchived?: boolean;
  pageSize?: number;
  cursor?: string;
}

/** The query string of a list request, built the way the web app builds it. */
export function listQuery(parameters: ListParameters): string {
  const query = new URLSearchParams();
  query.set("fields", parameters.fields.join(","));
  for (const [field, value] of Object.entries(parameters.filter ?? {})) query.set(`filter[${field}]`, value);
  if (parameters.sort !== undefined) query.set("sort", parameters.sort);
  if (parameters.order !== undefined) query.set("order", parameters.order);
  if (parameters.includeArchived !== undefined) query.set("includeArchived", String(parameters.includeArchived));
  if (parameters.pageSize !== undefined) query.set("pageSize", String(parameters.pageSize));
  if (parameters.cursor !== undefined) query.set("cursor", parameters.cursor);
  return query.toString();
}

/** One call to the started backend. A new request id is sent unless the test gives one. */
export async function callBackend(
  system: StartedBackend, token: string | undefined, method: string, pathAndQuery: string,
  options: { body?: unknown; rawBody?: string; requestId?: string; headers?: Record<string, string> } = {},
): Promise<DoorReply> {
  const requestId = options.requestId ?? randomUUID();
  const body = options.rawBody ?? (options.body === undefined ? undefined : JSON.stringify(options.body));
  const headers: Record<string, string> = { ...options.headers, "x-request-id": requestId };
  if (token !== undefined) headers.authorization = `Bearer ${token}`;
  if (body !== undefined) headers["content-type"] = "application/json";
  const reply = await sendRequest(system.certificate, `${system.addresses.backend}${pathAndQuery}`, { method, headers, body });
  let parsed: unknown;
  try { parsed = reply.text === "" ? undefined : JSON.parse(reply.text); } catch { parsed = undefined; }
  return { status: reply.status, headers: reply.headers, text: reply.text, body: parsed, requestId };
}

export const listDoor = (system: StartedBackend, token: string, table: string, parameters: ListParameters, requestId?: string) =>
  callBackend(system, token, "GET", `/api/v1/records/${table}?${listQuery(parameters)}`, { requestId });

export const recordDoor = (system: StartedBackend, token: string, table: string, id: string, fields: string[], requestId?: string) =>
  callBackend(system, token, "GET", `/api/v1/records/${table}/${id}?fields=${fields.join(",")}`, { requestId });

export const searchDoor = (
  system: StartedBackend, token: string, table: string,
  body: { keyword: string; fields: string[]; pageSize?: number; cursor?: string }, requestId?: string,
) => callBackend(system, token, "POST", `/api/v1/records/${table}/search`, { body, requestId });

/** Every page of a list, in order, following nextCursor. Fails the test if a page is not 200. */
export async function allListPages(system: StartedBackend, token: string, table: string, parameters: ListParameters): Promise<RecordView[][]> {
  const pages: RecordView[][] = [];
  let cursor: string | undefined;
  do {
    const reply = await listDoor(system, token, table, { ...parameters, cursor });
    if (reply.status !== 200) throw new Error(`page ${pages.length + 1} answered ${reply.status}: ${reply.text}`);
    pages.push(reply.body.records as RecordView[]);
    cursor = reply.body.nextCursor as string | undefined;
  } while (cursor !== undefined && pages.length < 50);
  return pages;
}

const validators = new Map<string, (value: unknown) => boolean>();

/** Validates a body against one named schema of the records contract, F-006's references followed. */
export function contractErrors(schemaName: string, body: unknown): string[] {
  let validate = validators.get(schemaName);
  if (!validate) {
    const ajv = new Ajv2020({ strict: false, allErrors: true });
    addFormats(ajv);
    const schema = dereference(RECORDS_CONTRACT, followRef(RECORDS_CONTRACT, `#/components/schemas/${schemaName}`).node) as Json;
    const compiled = ajv.compile(schema);
    validate = (value: unknown) => {
      const ok = compiled(value) as boolean;
      lastErrors = ok ? [] : (compiled.errors ?? []).map((error) => `${error.instancePath} ${error.message}`);
      return ok;
    };
    validators.set(schemaName, validate);
  }
  return validate(body) ? [] : lastErrors;
}
let lastErrors: string[] = [];
