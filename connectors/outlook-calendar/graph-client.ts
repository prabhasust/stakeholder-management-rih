// The Graph client of the Outlook calendar connector, CON-03 (FR-006, FR-015, NFR-001; contracts/outlook-calendar-graph.openapi.yaml).
// It sends one request on `node:https` with TLS 1.2 or higher, the signed-in user's token and the request identifier
// as `client-request-id`, and reads the reply. It also checks a reply body, or one event in it, against the one
// contract file: undeclared properties are dropped, and a value that still does not fit is bad data.
//
// It does not decide what a status means, retry, skip or map; the connector does that. A copy of the mail connector's
// client (one connector may not import another), with the methods the subscription operations need.
import { readFileSync } from "node:fs";
import { request as httpsRequest } from "node:https";
import { isIP } from "node:net";
import { connect as tlsConnect } from "node:tls";
import Ajv2020, { type ValidateFunction } from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { parse } from "yaml";
import type { OutlookCalendarSettings } from "./settings";
import { makeFailure, type VendorReply } from "./vendor-errors";

export const OUTLOOK_CALENDAR_CONTRACT_PATH = "specs/017-outlook-mail-and-calendar/contracts/outlook-calendar-graph.openapi.yaml";

/** A page holds at most 100 events of at most about 1 MiB each; a longer reply is cut off as bad data. */
const MAX_REPLY_BYTES = 8 * 1024 * 1024;

export interface GraphRequest {
  /** GET reads events; POST, PATCH and DELETE are for the caller's own subscriptions only. */
  method: "GET" | "POST" | "PATCH" | "DELETE";
  /** A path under the configured address, for example `/me/calendarView`. */
  path: string;
  query?: Record<string, string>;
  /** The signed-in user's delegated token. */
  token: string;
  /** Sent as `x-mock-token-kind` in simulated mode only (F-008 convention). */
  tokenKind: "delegated";
  requestIdentifier: string;
  attemptTimeoutMilliseconds: number;
  /** The `Prefer` header, for example `odata.maxpagesize=50`. */
  prefer?: string;
  json?: unknown;
}

export interface GraphReply extends VendorReply {
  /** The parsed JSON body; undefined for no body; `{ unreadable: true }` for a JSON body that does not parse. */
  body: unknown;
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
    return { unreadable: true };
  }
}

export class GraphClient {
  private readonly base: URL;

  public constructor(private readonly settings: Pick<OutlookCalendarSettings, "baseUrl" | "caCertificatePem" | "minTlsVersion" | "mode">) {
    this.base = new URL(settings.baseUrl);
    if (this.base.protocol !== "https:") throw new Error("The Outlook calendar address must be https; plain http is refused.");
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
    const payload = request.json === undefined ? undefined : Buffer.from(JSON.stringify(request.json), "utf8");
    const headers: Record<string, string> = {
      accept: "application/json",
      authorization: `Bearer ${request.token}`,
      "client-request-id": request.requestIdentifier,
    };
    if (request.prefer) headers.prefer = request.prefer;
    // The mock-only header that names the token kind; a real call never sends it.
    if (this.settings.mode === "simulated") headers["x-mock-token-kind"] = request.tokenKind;
    if (payload) {
      headers["content-type"] = "application/json";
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

  /**
   * True when a TLS connection to the configured address is made in time, with the same certificate check and lowest
   * version as a request (FR-011). Nothing is sent over it: no token, no path, no calendar read.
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
  components: { responses: Record<string, ResponseObject>; schemas: Record<string, unknown> } & Record<string, unknown>;
}

let contract: ContractFile | undefined;
let ajv: Ajv2020 | undefined;
const checks = new Map<string, ValidateFunction | null>();

function contractFile(): ContractFile {
  contract ??= parse(readFileSync(OUTLOOK_CALENDAR_CONTRACT_PATH, "utf8")) as ContractFile;
  return contract;
}

function responseSchemaFor(operationId: string, status: number): Record<string, unknown> | undefined {
  const file = contractFile();
  const operation = Object.values(file.paths).flatMap((pathItem) => Object.values(pathItem)).find((entry) => entry?.operationId === operationId);
  let response = operation?.responses?.[String(status)];
  if (response?.$ref) response = file.components.responses[response.$ref.split("/").pop() as string];
  return response?.content?.["application/json"]?.schema;
}

/** Checks a value against a schema and returns a copy holding only the declared properties; anything else is bad data. */
function checkAgainst(key: string, schema: () => Record<string, unknown> | undefined, value: unknown): unknown {
  if (!checks.has(key)) {
    const found = schema();
    if (!ajv) {
      ajv = new Ajv2020({ strict: false, allErrors: false, removeAdditional: "all" });
      addFormats(ajv);
    }
    checks.set(key, found ? ajv.compile({ ...found, components: contractFile().components }) : null);
  }
  const check = checks.get(key);
  if (!check) throw makeFailure("bad_data");
  const copy = structuredClone(value);
  if (!check(copy)) throw makeFailure("bad_data");
  return copy;
}

/**
 * Checks a success body against what the contract declares for the operation and status. Real Graph sends more than
 * the contract lists; those extra properties are dropped here and never passed on (`x-vendor-extra: ignore`).
 */
export function checkReply(operationId: string, status: number, body: unknown): unknown {
  return checkAgainst(`${operationId} ${status}`, () => responseSchemaFor(operationId, status), body);
}

/** Checks one value against a named schema of the contract (`Event`, `RemovedEvent`, ...), the same way. */
export function checkSchema(schemaName: string, value: unknown): unknown {
  return checkAgainst(`#${schemaName}`, () => ({ $ref: `#/components/schemas/${schemaName}` }), value);
}
