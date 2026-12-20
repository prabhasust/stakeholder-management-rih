// The two reporting tool calls over HTTPS (contracts/reporting-tool.openapi.yaml; FR-019, FR-020). This file only sends and reads.
// It holds no mode check and imports no settings (CF-19): it sends the extra headers it is given and the factory in index.ts
// decides what they are. It never logs a token or a reply.
import { createHttpsSender, type HttpsSender, type HttpsSenderOptions } from "../shared/https-send";
import type { WiderAttempt, WiderResponse } from "../shared/wider-backend";
import type { ReportRow } from "./mapping";

export interface PushBody {
  pushId: string;
  rows: ReportRow[];
}

/** What the connector needs of a client; a test gives a stand-in. */
export interface ReportingClient {
  /** `POST /reporting/datasets/{datasetId}/rows` with `Idempotency-Key` = `idempotencyKey` (equal to `body.pushId`). */
  pushRows(attempt: WiderAttempt, datasetId: string, body: PushBody, idempotencyKey: string, timeoutMilliseconds?: number): Promise<WiderResponse>;
  /** `GET /reporting/reports/{reportId}`. */
  readReportStatus(attempt: WiderAttempt, reportId: string, timeoutMilliseconds?: number): Promise<WiderResponse>;
}

export interface ReportingClientOptions extends HttpsSenderOptions {
  /** Headers sent on every call, exactly as given. */
  extraHeaders: Readonly<Record<string, string>>;
}

export function createReportingClient(options: ReportingClientOptions, sender: HttpsSender = createHttpsSender(options)): ReportingClient {
  /** The fixed headers come last, so an extra header can never replace the token or the request id. */
  const headersFor = (attempt: WiderAttempt): Record<string, string> => ({
    ...options.extraHeaders, accept: "application/json", authorization: `Bearer ${attempt.userToken}`, "x-ms-client-request-id": attempt.requestIdentifier,
  });
  return {
    pushRows(attempt, datasetId, body, idempotencyKey, timeoutMilliseconds) {
      const payload = Buffer.from(JSON.stringify(body), "utf8");
      return sender.send("POST", `/reporting/datasets/${encodeURIComponent(datasetId)}/rows`, { ...headersFor(attempt), "content-type": "application/json", "content-length": String(payload.length), "idempotency-key": idempotencyKey }, payload, timeoutMilliseconds);
    },
    readReportStatus: (attempt, reportId, timeoutMilliseconds) => sender.send("GET", `/reporting/reports/${encodeURIComponent(reportId)}`, headersFor(attempt), undefined, timeoutMilliseconds),
  };
}
