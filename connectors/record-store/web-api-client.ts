// The web API client of the record store connector (FR-001, FR-002, FR-007, NFR-002, NFR-SEC-D01).
// It sends one request on `node:https` as the signed-in user: TLS 1.2 or higher, the user's own token, the
// request identifier of the web app on every call, and reads the reply. It does not map fields or decide
// what a status means or whether a body fits the contract; the connector does that, so no content of a
// malformed body is passed on.
import { request as httpsRequest } from "node:https";
import { makeFailure } from "./failure";
import type { RecordStoreConnectorSettings } from "./settings";
import type { VendorReply } from "./vendor-errors";

export interface WebApiRequest {
  method: "GET" | "POST" | "PATCH" | "DELETE";
  /** The path after the host, for example `/api/data/v9.2/srih_interactions`. */
  path: string;
  query?: Record<string, string>;
  headers?: Record<string, string>;
  body?: unknown;
  userToken: string;
  requestIdentifier: string;
  /** This attempt is cut off after this long. */
  attemptTimeoutMilliseconds: number;
}

export const DATA_API_PATH = "/api/data/v9.2";
export const SEARCH_API_PATH = "/api/search/v2.0";

const MAX_REPLY_BYTES = 4 * 1024 * 1024;

/** Refuses a base address that is not https (NFR-002) before any request is made. */
export function assertHttps(baseUrl: string): URL {
  const url = new URL(baseUrl);
  if (url.protocol !== "https:") throw new Error("The record store address must be https; plain http is refused.");
  return url;
}

function queryString(query: Record<string, string> | undefined): string {
  const parts = Object.entries(query ?? {}).map(([name, value]) => `${name}=${encodeURIComponent(value)}`);
  return parts.length === 0 ? "" : `?${parts.join("&")}`;
}

function parseBody(text: string): unknown {
  if (text === "") return undefined;
  try {
    return JSON.parse(text);
  } catch {
    // Not JSON: the connector treats a reply it cannot read as bad data.
    return { unreadable: true };
  }
}

export class WebApiClient {
  private readonly origin: URL;

  public constructor(private readonly settings: RecordStoreConnectorSettings) {
    this.origin = assertHttps(settings.baseUrl);
  }

  /** The address of the store as a caller sees it, with no path. */
  public get originText(): string {
    return this.origin.origin;
  }

  /** Sends one request. A refused connection is `unavailable`; no reply in time is `timeout`. */
  public send(request: WebApiRequest): Promise<VendorReply> {
    const payload = request.body === undefined ? undefined : JSON.stringify(request.body);
    return new Promise<VendorReply>((resolve, reject) => {
      const outgoing = httpsRequest(`${this.origin.origin}${request.path}${queryString(request.query)}`, {
        method: request.method,
        ca: this.settings.caCertificatePem,
        minVersion: this.settings.minTlsVersion,
        headers: {
          accept: "application/json",
          authorization: `Bearer ${request.userToken}`,
          "x-ms-client-request-id": request.requestIdentifier,
          "odata-version": "4.0",
          ...(payload === undefined ? {} : { "content-type": "application/json", "content-length": String(Buffer.byteLength(payload)) }),
          ...request.headers,
        },
      }, (response) => {
        const chunks: Buffer[] = [];
        let received = 0;
        response.on("data", (chunk: Buffer) => {
          received += chunk.length;
          if (received > MAX_REPLY_BYTES) {
            outgoing.destroy();
            reject(makeFailure("unavailable"));
            return;
          }
          chunks.push(chunk);
        });
        response.on("end", () => {
          clearTimeout(timer);
          resolve({ status: response.statusCode ?? 0, headers: response.headers, body: parseBody(Buffer.concat(chunks).toString("utf8")) });
        });
        response.on("error", () => { clearTimeout(timer); reject(makeFailure("unavailable")); });
      });
      const timer = setTimeout(() => {
        outgoing.destroy();
        reject(makeFailure("timeout"));
      }, request.attemptTimeoutMilliseconds);
      timer.unref();
      outgoing.on("error", () => { clearTimeout(timer); reject(makeFailure("unavailable")); });
      if (payload !== undefined) outgoing.write(payload);
      outgoing.end();
    });
  }
}
