// The three vendor reads over HTTPS, and the reachability check (contracts/reports-powerbi.openapi.yaml; FR-029,
// FR-033). This file only sends and reads. It holds no mode check and imports no settings (CF-19): it sends every
// header of the extra-headers map it is given, and the factory in index.ts decides what goes in that map. It never logs
// a token or a reply. A reply body is read only up to a limit.
import { request as httpsRequest } from "node:https";
import type { Readable } from "node:stream";
import { rootCertificates } from "node:tls";
import type { ReportTable } from "./mapping";

export interface PowerBiClientOptions {
  /** Scheme, host and port of the reporting service. Must be https. */
  baseUrl: string;
  workspaceId: string;
  reportId: string;
  datasetId: string;
  /** One call is cut off after this. */
  attemptTimeoutMilliseconds: number;
  /** A longer reply body is refused, and not read past this. */
  maxReplyBytes: number;
  minTlsVersion: "TLSv1.2";
  /** The loopback certificate of the mock, trusted beside the usual roots (simulated mode only; given by index.ts). */
  trustedCertificatePem?: string;
  /** Headers sent on every call, exactly as given (in simulated mode, the mock's run credential). */
  extraHeaders: Readonly<Record<string, string>>;
}

/** Who is asking, for one call. */
export interface PowerBiAttempt {
  /** The viewer's delegated token; never logged. */
  userToken: string;
  /** Sent as x-ms-client-request-id (FR-033). */
  requestIdentifier: string;
}

/** What one call came back with: a reply (any status), a reply over the size limit, no reply in time, or no connection. */
export type PowerBiResponse =
  | { kind: "reply"; status: number; headers: Readonly<Record<string, string | undefined>>; body: string }
  | { kind: "too_large" }
  | { kind: "timeout" }
  | { kind: "connection_failed" };

export interface PowerBiClient {
  getReport(attempt: PowerBiAttempt): Promise<PowerBiResponse>;
  executeQuery(attempt: PowerBiAttempt, table: ReportTable): Promise<PowerBiResponse>;
  getRefreshHistory(attempt: PowerBiAttempt): Promise<PowerBiResponse>;
  /** A GET with no token, so it can return no report and no row; the caller judges the status. */
  checkReachable(path: string): Promise<PowerBiResponse>;
}

export function reportPath(workspaceId: string, reportId: string): string {
  return `/v1.0/myorg/groups/${encodeURIComponent(workspaceId)}/reports/${encodeURIComponent(reportId)}`;
}

/** The one query the hub sends: a whole table, with no filter value in it (ADR-F027-02). */
export function queryBodyFor(table: ReportTable) {
  return { queries: [{ query: `EVALUATE '${table}'` }], serializerSettings: { includeNulls: true } };
}

/** The body as text, or undefined once it passes `maxBytes`: reading stops there and the stream is closed. */
export async function readReplyBody(source: Readable, maxBytes: number): Promise<string | undefined> {
  const chunks: Buffer[] = [];
  let length = 0;
  for await (const chunk of source as AsyncIterable<Buffer>) {
    length += chunk.length;
    // Returning from inside the loop closes the stream.
    if (length > maxBytes) return undefined;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}

/** Builds the client, or throws when the address is not https. */
export function createPowerBiClient(options: PowerBiClientOptions): PowerBiClient {
  const origin = new URL(options.baseUrl);
  if (origin.protocol !== "https:") throw new Error("The reporting service address must be https; plain http is refused.");
  const dataset = `/v1.0/myorg/groups/${encodeURIComponent(options.workspaceId)}/datasets/${encodeURIComponent(options.datasetId)}`;
  const ca = options.trustedCertificatePem ? [...rootCertificates, options.trustedCertificatePem] : undefined;

  function send(method: "GET" | "POST", path: string, headers: Record<string, string>, payload?: Buffer): Promise<PowerBiResponse> {
    return new Promise<PowerBiResponse>((resolve) => {
      let settled = false;
      const finish = (response: PowerBiResponse): void => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(response);
      };
      const outgoing = httpsRequest(new URL(path, origin), { method, headers, ca, minVersion: options.minTlsVersion }, (incoming) => {
        readReplyBody(incoming, options.maxReplyBytes).then(
          (body) => finish(body === undefined ? { kind: "too_large" } : { kind: "reply", status: incoming.statusCode ?? 0, headers: headersOf(incoming.headers), body }),
          () => finish({ kind: "connection_failed" }),
        );
      });
      const timer = setTimeout(() => {
        outgoing.destroy();
        finish({ kind: "timeout" });
      }, options.attemptTimeoutMilliseconds);
      outgoing.on("error", () => finish({ kind: "connection_failed" }));
      outgoing.end(payload);
    });
  }

  /** The fixed headers come last, so an extra header can never replace the token or the request id. */
  function headersFor(attempt: PowerBiAttempt): Record<string, string> {
    return { ...options.extraHeaders, accept: "application/json", authorization: `Bearer ${attempt.userToken}`, "x-ms-client-request-id": attempt.requestIdentifier };
  }

  return {
    getReport: (attempt) => send("GET", reportPath(options.workspaceId, options.reportId), headersFor(attempt)),
    executeQuery(attempt, table) {
      const payload = Buffer.from(JSON.stringify(queryBodyFor(table)), "utf8");
      return send("POST", `${dataset}/executeQueries`, { ...headersFor(attempt), "content-type": "application/json", "content-length": String(payload.length) }, payload);
    },
    getRefreshHistory: (attempt) => send("GET", `${dataset}/refreshes?$top=1`, headersFor(attempt)),
    checkReachable: (path) => send("GET", path, { ...options.extraHeaders }),
  };
}

/** Header names in lower case, one value each. */
function headersOf(raw: Record<string, string | string[] | undefined>): Record<string, string | undefined> {
  return Object.fromEntries(Object.entries(raw).map(([name, value]) => [name.toLowerCase(), Array.isArray(value) ? value[0] : value]));
}
