// The Graph client of the document store connector (FR-001, FR-012, FR-017, NFR-001; connector specification §4, §7).
// It sends one request on `node:https` with TLS 1.2 or higher, the caller's token, and the web app's request
// identifier as `client-request-id`, and reads the reply. It also checks a reply body against the one contract file
// (`checkReply`): a body that does not fit is bad data and is not passed on.
//
// It does not decide what a status means for an operation, retry, or map fields; the connector does that.
import { readFileSync } from "node:fs";
import { request as httpsRequest } from "node:https";
import Ajv2020, { type ValidateFunction } from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { parse } from "yaml";
import { makeFailure } from "./failure";
import type { DocumentStoreSettings } from "./settings";
import type { VendorReply } from "./vendor-errors";

export const DOCUMENT_STORE_CONTRACT_PATH = "specs/007-document-store-connector/contracts/document-store-graph.openapi.yaml";

/** A simple upload is at most 4 MiB (DEC-F007-07); a reply is read up to that and a little more for its JSON. */
const MAX_REPLY_BYTES = 4 * 1024 * 1024 + 64 * 1024;

export interface GraphRequest {
  method: "GET" | "PUT" | "POST" | "PATCH" | "DELETE";
  /** A path under the configured address (`/v1.0/...`), or a full https address SharePoint gave out (copy monitor, download). */
  path: string;
  query?: Record<string, string>;
  /** The caller's token. Left out for the two addresses that need none by design (copy monitor, download). */
  token?: string;
  /** Which identity the token is; sent as `x-mock-token-kind` in simulated mode only (connector specification §4). */
  tokenKind: "delegated" | "application" | "none";
  requestIdentifier: string;
  attemptTimeoutMilliseconds: number;
  json?: unknown;
  bytes?: Buffer;
}

export interface GraphReply extends VendorReply {
  /** The parsed JSON body; undefined for no body; `{ unreadable: true }` for a JSON body that does not parse. */
  body: unknown;
  /** The raw bytes of the reply (a download's content). */
  bytes: Buffer;
}

function queryString(query: Record<string, string> | undefined): string {
  const parts = Object.entries(query ?? {}).map(([name, value]) => `${encodeURIComponent(name)}=${encodeURIComponent(value)}`);
  return parts.length === 0 ? "" : `?${parts.join("&")}`;
}

function parseJson(bytes: Buffer, contentType: string | undefined): unknown {
  if (bytes.length === 0 || !contentType?.includes("json")) return undefined;
  try {
    return JSON.parse(bytes.toString("utf8"));
  } catch {
    // The connector treats a body it cannot read as bad data (Story 6 scenario 4).
    return { unreadable: true };
  }
}

export class GraphClient {
  private readonly origin: URL;

  public constructor(private readonly settings: Pick<DocumentStoreSettings, "baseUrl" | "caCertificatePem" | "minTlsVersion" | "mode">) {
    this.origin = new URL(settings.baseUrl);
    if (this.origin.protocol !== "https:") throw new Error("The document store address must be https; plain http is refused.");
  }

  private addressOf(request: GraphRequest): URL {
    const address = request.path.startsWith("https://") ? new URL(request.path) : new URL(`${this.origin.origin}${request.path}`);
    // A monitor or download address must be https too (NFR-001).
    if (address.protocol !== "https:") throw makeFailure("bad_data");
    return new URL(`${address.origin}${address.pathname}${address.search || queryString(request.query)}`);
  }

  /** Sends one request. A refused connection or a failed TLS handshake is `unavailable`; no reply in time is `timeout`. */
  public send(request: GraphRequest): Promise<GraphReply> {
    const address = this.addressOf(request);
    const payload = request.bytes ?? (request.json === undefined ? undefined : Buffer.from(JSON.stringify(request.json), "utf8"));
    const headers: Record<string, string> = {
      accept: "application/json",
      "client-request-id": request.requestIdentifier,
    };
    if (request.token) headers.authorization = `Bearer ${request.token}`;
    // The mock-only header that names the token kind; a real call never sends it.
    if (this.settings.mode === "simulated" && request.tokenKind !== "none") headers["x-mock-token-kind"] = request.tokenKind;
    if (payload) {
      headers["content-type"] = request.bytes ? "application/octet-stream" : "application/json";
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
          finish(() => resolve({ status: response.statusCode ?? 0, headers: response.headers, body: parseJson(bytes, response.headers["content-type"]), bytes }));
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
      if (payload) outgoing.write(payload);
      outgoing.end();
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
  contract ??= parse(readFileSync(DOCUMENT_STORE_CONTRACT_PATH, "utf8")) as ContractFile;
  const operation = Object.values(contract.paths).flatMap((pathItem) => Object.values(pathItem)).find((entry) => entry?.operationId === operationId);
  let response = operation?.responses?.[String(status)];
  if (response?.$ref) response = contract.components.responses[response.$ref.split("/").pop() as string];
  return response?.content?.["application/json"]?.schema;
}

/**
 * Checks a success body against what the contract declares for the operation and status, and returns a copy holding
 * only the declared properties. Real SharePoint sends more than the contract lists; those extra properties are dropped
 * here, never passed on (the contract's `x-vendor-extra: ignore`). A body that still does not fit, or a status the
 * contract does not declare, is bad data.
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
  if (check === null) {
    if (body === undefined) return undefined;
    throw makeFailure("bad_data");
  }
  const copy = structuredClone(body);
  if (!check || !check(copy)) throw makeFailure("bad_data");
  return copy;
}
