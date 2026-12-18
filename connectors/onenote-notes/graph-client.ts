// The Graph client of the OneNote notes connector, CON-06 (FR-017, NFR-INT-09; contracts/onenote-graph.openapi.yaml).
// It sends one GET on `node:https` with TLS 1.2 or higher, the signed-in user's token and the request identifier as
// `client-request-id`, and reads the reply. It also checks a JSON reply body against the one contract file
// (`checkReply`): undeclared properties are dropped, and a body that still does not fit is bad data and is not passed on.
//
// It only reads (FR-020): there is no other method. It does not decide what a status means, retry or map fields; the
// connector does that. A page's HTML comes back as text, cut off at the ceiling so no page can fill the memory.
import { readFileSync } from "node:fs";
import { request as httpsRequest } from "node:https";
import { isIP } from "node:net";
import { connect as tlsConnect } from "node:tls";
import Ajv2020, { type ValidateFunction } from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { parse } from "yaml";
import type { NotesSettings } from "./settings";
import { makeFailure, type VendorReply } from "./vendor-errors";

export const ONENOTE_CONTRACT_PATH = "specs/033-migration-import-and-knowledge/contracts/onenote-graph.openapi.yaml";

/** The largest JSON reply read. A page of 100 page summaries is far below this. */
const MAX_JSON_REPLY_BYTES = 8 * 1024 * 1024;

export interface GraphRequest {
  method: "GET";
  /** A path under the configured address, already encoded, for example `/me/onenote/pages/{id}`. */
  path: string;
  query?: Record<string, string>;
  /** The signed-in user's delegated token. */
  token: string;
  /** Sent as `x-mock-token-kind` in simulated mode only (F-008 convention). */
  tokenKind: "delegated";
  requestIdentifier: string;
  attemptTimeoutMilliseconds: number;
  /** `html` for a page's content; anything else is JSON. */
  expect: "json" | "html";
  /** For `html`: the most bytes read. A longer reply fails `too_large`. */
  maxHtmlBytes?: number;
}

export interface GraphReply extends VendorReply {
  /** The parsed JSON body; undefined for no body; `{ unreadable: true }` for a JSON body that does not parse. */
  body: unknown;
  /** The HTML body, only for an `html` request. */
  html?: string;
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

  public constructor(private readonly settings: Pick<NotesSettings, "baseUrl" | "caCertificatePem" | "minTlsVersion" | "mode">) {
    this.base = new URL(settings.baseUrl);
    if (this.base.protocol !== "https:") throw new Error("The OneNote notes address must be https; plain http is refused.");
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
      accept: request.expect === "html" ? "text/html" : "application/json",
      authorization: `Bearer ${request.token}`,
      "client-request-id": request.requestIdentifier,
    };
    // The mock-only header that names the token kind; a real call never sends it.
    if (this.settings.mode === "simulated") headers["x-mock-token-kind"] = request.tokenKind;
    const limit = request.expect === "html" ? request.maxHtmlBytes ?? MAX_JSON_REPLY_BYTES : MAX_JSON_REPLY_BYTES;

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
          if (received > limit) {
            outgoing.destroy();
            // An over-long page is a size refusal; an over-long JSON reply is not the contract's.
            finish(() => reject(makeFailure("bad_data", request.expect === "html" ? { ruleId: "too_large" } : {})));
            return;
          }
          chunks.push(chunk);
        });
        response.on("end", () => {
          const bytes = Buffer.concat(chunks);
          const status = response.statusCode ?? 0;
          const ok = status >= 200 && status < 300;
          if (request.expect === "html" && ok) {
            finish(() => resolve({ status, headers: response.headers, body: undefined, html: bytes.toString("utf8") }));
          } else {
            finish(() => resolve({ status, headers: response.headers, body: parseJson(bytes, response.headers["content-type"]) }));
          }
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
      outgoing.end();
    });
  }

  /**
   * True when a TLS connection to the configured address is made in time, with the same certificate check and lowest
   * version as a request. Nothing is sent over it: no token, no path, no notebook read. (`health()` uses it from T092.)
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
  contract ??= parse(readFileSync(ONENOTE_CONTRACT_PATH, "utf8")) as ContractFile;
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
