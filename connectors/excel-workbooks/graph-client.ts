// The Graph client of the Excel workbooks connector, CON-07 (FR-002, NFR-INT-09; contracts/excel-graph.openapi.yaml).
// It sends one request on `node:https` with TLS 1.2 or higher, the signed-in user's token and the request identifier as
// `client-request-id`, and reads the reply. It also checks a reply body against the one contract file (`checkReply`):
// undeclared properties are dropped, and a body that still does not fit is bad data and is not passed on.
//
// It does not decide what a status means, retry or map fields; the connector does that. It sends GET, and the PUT, POST and
// PATCH of the export write (T072); it has no DELETE. It reaches only addresses under the configured one.
import { readFileSync } from "node:fs";
import { request as httpsRequest } from "node:https";
import { isIP } from "node:net";
import { connect as tlsConnect } from "node:tls";
import Ajv2020, { type ValidateFunction } from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { parse } from "yaml";
import type { WorkbooksSettings } from "./settings";
import { makeFailure, type VendorReply } from "./vendor-errors";

export const EXCEL_CONTRACT_PATH = "specs/033-migration-import-and-knowledge/contracts/excel-graph.openapi.yaml";

/**
 * The largest reply read. A page of 500 rows of 60 cells is far below this; a longer reply is cut off as bad data, so
 * no reply can fill the memory.
 */
const MAX_REPLY_BYTES = 16 * 1024 * 1024;

const WORKBOOK_CONTENT_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

export interface GraphRequest {
  /** There is no DELETE: this connector never removes a file, a sheet or a table (P-05). */
  method: "GET" | "PUT" | "POST" | "PATCH";
  /** A path under the configured address, already encoded, for example `/me/drive/items/{id}/workbook/tables/{t}/rows`. */
  path: string;
  query?: Record<string, string>;
  /** The body of a write: a JSON value, sent as JSON, or the blank workbook's bytes, sent as a workbook file. */
  body?: { json: unknown } | { bytes: Buffer };
  /** The workbook session a write belongs to, sent as `workbook-session-id`. */
  sessionId?: string;
  /** The signed-in user's delegated token. */
  token: string;
  /** Sent as `x-mock-token-kind` in simulated mode only (F-008 convention). */
  tokenKind: "delegated";
  requestIdentifier: string;
  attemptTimeoutMilliseconds: number;
}

export interface GraphReply extends VendorReply {
  /** The parsed JSON body; undefined for no body; `{ unreadable: true }` for a JSON body that does not parse. */
  body: unknown;
}

function queryString(query: Record<string, string> | undefined): string {
  const parts = Object.entries(query ?? {}).map(([name, value]) => `${encodeURIComponent(name)}=${encodeURIComponent(value)}`);
  return parts.length === 0 ? "" : `?${parts.join("&")}`;
}

function parseJson(bytes: Buffer, contentType: string | undefined): unknown {
  if (bytes.length === 0) return undefined;
  if (!contentType?.includes("json")) return { unreadable: true };
  try {
    return JSON.parse(bytes.toString("utf8"));
  } catch {
    // A body the connector cannot read is bad data.
    return { unreadable: true };
  }
}

export class GraphClient {
  private readonly base: URL;

  public constructor(private readonly settings: Pick<WorkbooksSettings, "baseUrl" | "caCertificatePem" | "minTlsVersion" | "mode">) {
    this.base = new URL(settings.baseUrl);
    if (this.base.protocol !== "https:") throw new Error("The Excel workbooks address must be https; plain http is refused.");
  }

  /** The full address of a path. Only a relative path under the configured address is accepted (same origin only). */
  private addressOf(request: GraphRequest): URL {
    if (!request.path.startsWith("/")) throw makeFailure("bad_data");
    const address = new URL(`${this.base.origin}${this.base.pathname}${request.path}${queryString(request.query)}`);
    if (address.origin !== this.base.origin) throw makeFailure("bad_data");
    return address;
  }

  /** Sends one request. A refused connection or a failed TLS handshake is `unavailable`; no reply in time is `timeout`. */
  public send(request: GraphRequest): Promise<GraphReply> {
    const address = this.addressOf(request);
    const headers: Record<string, string> = {
      accept: "application/json",
      authorization: `Bearer ${request.token}`,
      "client-request-id": request.requestIdentifier,
    };
    // The mock-only header that names the token kind; a real call never sends it.
    if (this.settings.mode === "simulated") headers["x-mock-token-kind"] = request.tokenKind;
    if (request.sessionId !== undefined) headers["workbook-session-id"] = request.sessionId;
    const payload = request.body === undefined ? undefined : "json" in request.body ? Buffer.from(JSON.stringify(request.body.json), "utf8") : request.body.bytes;
    if (payload !== undefined) {
      headers["content-type"] = request.body !== undefined && "json" in request.body ? "application/json" : WORKBOOK_CONTENT_TYPE;
      headers["content-length"] = String(payload.length);
    }

    return new Promise<GraphReply>((resolve, reject) => {
      const outgoing = httpsRequest(address, {
        method: request.method,
        headers,
        ca: this.settings.caCertificatePem,
        minVersion: this.settings.minTlsVersion,
      }, (response) => {
        const chunks: Buffer[] = [];
        let received = 0;
        response.on("data", (chunk: Buffer) => {
          received += chunk.length;
          if (received > MAX_REPLY_BYTES) {
            outgoing.destroy();
            finish(() => reject(makeFailure("bad_data")));
            return;
          }
          chunks.push(chunk);
        });
        response.on("end", () => {
          const bytes = Buffer.concat(chunks);
          finish(() => resolve({ status: response.statusCode ?? 0, headers: response.headers, body: parseJson(bytes, response.headers["content-type"]) }));
        });
        response.on("error", () => finish(() => reject(makeFailure("unavailable"))));
      });

      let settled = false;
      const finish = (settle: () => void): void => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        settle();
      };
      const timer = setTimeout(() => {
        outgoing.destroy();
        finish(() => reject(makeFailure("timeout")));
      }, request.attemptTimeoutMilliseconds);
      outgoing.on("error", () => finish(() => reject(makeFailure("unavailable"))));
      outgoing.end(payload);
    });
  }

  /**
   * True when a TLS connection to the configured address is made in time, with the same certificate check and lowest
   * version as a request. Nothing is sent over it: no token, no path, no drive read. (`health()` uses it from T092.)
   */
  public canConnect(timeoutMilliseconds: number): Promise<boolean> {
    return new Promise((resolve) => {
      const socket = tlsConnect({
        host: this.base.hostname,
        port: Number(this.base.port || 443),
        // An IP address is checked against the certificate's IP entries; a name is sent as the server name.
        servername: isIP(this.base.hostname) ? undefined : this.base.hostname,
        ca: this.settings.caCertificatePem,
        minVersion: this.settings.minTlsVersion,
      });
      const settle = (reachable: boolean): void => {
        clearTimeout(timer);
        socket.destroy();
        resolve(reachable);
      };
      const timer = setTimeout(() => settle(false), timeoutMilliseconds);
      socket.once("secureConnect", () => settle(socket.authorized));
      socket.once("error", () => settle(false));
    });
  }
}

// ----- the contract check -------------------------------------------------------------------------------------------

interface ResponseObject {
  $ref?: string;
  content?: Record<string, { schema?: Record<string, unknown> }>;
}
interface ContractFile {
  paths: Record<string, Record<string, { operationId?: string; responses?: Record<string, ResponseObject> }>>;
  components: { responses: Record<string, ResponseObject> } & Record<string, unknown>;
}

let contract: ContractFile | undefined;
let ajv: Ajv2020 | undefined;
const checks = new Map<string, ValidateFunction | null>();

function schemaFor(operationId: string, status: number): Record<string, unknown> | undefined {
  contract ??= parse(readFileSync(EXCEL_CONTRACT_PATH, "utf8")) as ContractFile;
  const operation = Object.values(contract.paths).flatMap((pathItem) => Object.values(pathItem)).find((entry) => entry?.operationId === operationId);
  let response = operation?.responses?.[String(status)];
  if (response?.$ref) response = contract.components.responses[response.$ref.split("/").pop() as string];
  return response?.content?.["application/json"]?.schema;
}

/**
 * Checks a success body against what the contract declares for the operation and status, and returns a copy holding
 * only the declared properties. Real Graph sends more than the contract lists; those extra properties are dropped here
 * and never passed on (`x-vendor-extra: ignore`). A body that still does not fit is bad data.
 */
export function checkReply(operationId: string, status: number, body: unknown): unknown {
  const key = `${operationId} ${status}`;
  if (!checks.has(key)) {
    const schema = schemaFor(operationId, status);
    if (!ajv) {
      ajv = new Ajv2020({ strict: false, allErrors: false, removeAdditional: "all" });
      addFormats(ajv);
    }
    checks.set(key, schema ? ajv.compile({ ...schema, components: contract?.components }) : null);
  }
  const check = checks.get(key);
  if (!check) throw makeFailure("bad_data");
  const copy = structuredClone(body);
  if (!check(copy)) throw makeFailure("bad_data");
  return copy;
}
