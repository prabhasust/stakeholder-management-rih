// A read-only client for the Dataverse Web API, shared by CON-19 (Dynamics 365) and CON-21 (portal site submissions)
// (F-039 FR-001, FR-007, FR-011; ADR-F039-01). It sends GET and nothing else, on `node:https` with TLS 1.2 or higher,
// and follows `@odata.nextLink` only to the same origin. It does not map fields or decide what a status means:
// each connector does that. A client that cannot write cannot be made to write by a mistake in either connector.
import { request as httpsRequest } from "node:https";
import type { SharedErrorCategory } from "./types";

/** What the client throws. Same shape as the connectors' own failures, so `retryConnectorCall` can read it. */
export interface DataverseReadFailure {
  category: SharedErrorCategory;
  retryable: boolean;
}

export interface DataverseReadSettings {
  baseUrl: string;
  /** Anything but TLS 1.2 or 1.3 is refused when the client is built. */
  minTlsVersion: string;
  /** The most pages one `readAllPages` call reads. */
  maxPages: number;
  /** Sent as `Prefer: odata.maxpagesize`. */
  pageSize: number;
  attemptTimeoutMilliseconds: number;
  /** The certificate to trust for a local mock. Real services use the system's trusted authorities. */
  caCertificatePem?: string;
}

export interface ReadRequest {
  /** The path after the host, for example `/api/data/v9.2/accounts`. */
  path: string;
  query?: Record<string, string>;
  /** The caller's token. For CON-19 it is the signed-in user's own token. */
  accessToken: string;
  requestIdentifier: string;
  /** Sent as `Prefer: odata.maxpagesize` instead of the settings' page size, for a caller that asked for a smaller page. */
  pageSize?: number;
}

export interface TransportRequest {
  method: "GET";
  url: string;
  headers: Record<string, string>;
}

export interface TransportReply {
  status: number;
  headers: Record<string, string | string[] | undefined>;
  /** Parsed JSON, `undefined` for an empty body, or `{ unreadable: true }` for a body that was not JSON. */
  body: unknown;
}

export type Transport = (request: TransportRequest) => Promise<TransportReply>;

export interface AllPagesReply {
  status: number;
  rows: unknown[];
  /** The Dataverse error code of a non-2xx reply, if the body had one. */
  errorCode?: string;
}

const MAX_REPLY_BYTES = 4 * 1024 * 1024;
const TLS_VERSIONS_ALLOWED = ["TLSv1.2", "TLSv1.3"];

const RETRYABLE: readonly SharedErrorCategory[] = ["timeout", "unavailable", "throttled"];

function fail(category: SharedErrorCategory): DataverseReadFailure {
  return { category, retryable: RETRYABLE.includes(category) };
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

/** The real transport: one HTTPS GET with a time limit and a reply size cap. */
export function httpsTransport(settings: Pick<DataverseReadSettings, "minTlsVersion" | "attemptTimeoutMilliseconds" | "caCertificatePem">): Transport {
  return (request) => new Promise<TransportReply>((resolve, reject) => {
    const outgoing = httpsRequest(request.url, {
      method: request.method,
      ca: settings.caCertificatePem,
      minVersion: settings.minTlsVersion as "TLSv1.2" | "TLSv1.3",
      headers: request.headers,
    }, (response) => {
      const chunks: Buffer[] = [];
      let received = 0;
      response.on("data", (chunk: Buffer) => {
        received += chunk.length;
        if (received > MAX_REPLY_BYTES) {
          outgoing.destroy();
          clearTimeout(timer);
          reject(fail("unavailable"));
          return;
        }
        chunks.push(chunk);
      });
      response.on("end", () => {
        clearTimeout(timer);
        resolve({ status: response.statusCode ?? 0, headers: response.headers, body: parseBody(Buffer.concat(chunks).toString("utf8")) });
      });
      response.on("error", () => { clearTimeout(timer); reject(fail("unavailable")); });
    });
    const timer = setTimeout(() => {
      outgoing.destroy();
      reject(fail("timeout"));
    }, settings.attemptTimeoutMilliseconds);
    timer.unref();
    outgoing.on("error", () => { clearTimeout(timer); reject(fail("unavailable")); });
    outgoing.end();
  });
}

function errorCodeOf(body: unknown): string | undefined {
  const code = (body as { error?: { code?: unknown } } | undefined)?.error?.code;
  return typeof code === "string" ? code : undefined;
}

export function createDataverseReadClient(settings: DataverseReadSettings, transport: Transport = httpsTransport(settings)) {
  const origin = new URL(settings.baseUrl);
  if (origin.protocol !== "https:") throw new Error("The Dataverse address must be https; plain http is refused.");
  if (!TLS_VERSIONS_ALLOWED.includes(settings.minTlsVersion)) throw new Error("The Dataverse client needs TLS 1.2 or higher.");

  function headersFor(request: ReadRequest): Record<string, string> {
    return {
      accept: "application/json",
      authorization: `Bearer ${request.accessToken}`,
      "x-ms-client-request-id": request.requestIdentifier,
      "odata-version": "4.0",
      prefer: `odata.maxpagesize=${request.pageSize ?? settings.pageSize}`,
    };
  }

  /** The path and query of a next link, if it is on the base address's origin; otherwise bad data. */
  function sameOriginPath(link: string): string {
    let url: URL;
    try {
      url = new URL(link);
    } catch {
      throw fail("bad_data");
    }
    if (url.origin !== origin.origin) throw fail("bad_data");
    return `${url.pathname}${url.search}`;
  }

  /** One GET. `method` is checked at run time as well as by its type, so a caller that bypasses the type is still refused. */
  async function send(request: ReadRequest & { method?: string }): Promise<TransportReply> {
    if ((request.method ?? "GET") !== "GET") throw fail("bad_data");
    return transport({ method: "GET", url: `${origin.origin}${request.path}${queryString(request.query)}`, headers: headersFor(request) });
  }

  /** Reads page after page to the end. More pages than `maxPages` is bad data: a short list is never passed on as complete. */
  async function readAllPages(request: ReadRequest): Promise<AllPagesReply> {
    const rows: unknown[] = [];
    let next: ReadRequest | undefined = request;
    for (let page = 1; next !== undefined; page += 1) {
      if (page > settings.maxPages) throw fail("bad_data");
      const reply = await send(next);
      if (reply.status < 200 || reply.status > 299) {
        const errorCode = errorCodeOf(reply.body);
        return { status: reply.status, rows: [], ...(errorCode === undefined ? {} : { errorCode }) };
      }
      const body = reply.body as { value?: unknown; "@odata.nextLink"?: unknown } | undefined;
      if (!Array.isArray(body?.value)) throw fail("bad_data");
      rows.push(...body.value);
      const link = body["@odata.nextLink"];
      // A next link carries its own query, so it replaces the first request's path and query.
      next = typeof link === "string" ? { ...request, path: sameOriginPath(link), query: undefined } : undefined;
    }
    return { status: 200, rows };
  }

  return { send, readAllPages, sameOriginPath };
}

export type DataverseReadClient = ReturnType<typeof createDataverseReadClient>;
