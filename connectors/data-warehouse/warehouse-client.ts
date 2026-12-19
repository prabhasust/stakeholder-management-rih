// The two warehouse calls over HTTPS (contracts/data-warehouse.openapi.yaml; FR-019, FR-020). This file only sends and reads.
// It holds no mode check and imports no settings (CF-19): it sends the extra headers it is given and the factory in index.ts
// decides what they are. It never logs a token or a reply.
import { createHttpsSender, type HttpsSender, type HttpsSenderOptions } from "../shared/https-send";
import type { WiderAttempt, WiderResponse } from "../shared/wider-backend";
import type { WarehouseRow } from "./mapping";

export interface LoadBody {
  loadId: string;
  loadTime: string;
  rows: WarehouseRow[];
}

/** What the connector needs of a client; a test gives a stand-in. */
export interface WarehouseClient {
  /** `POST /warehouse/loads` with `Idempotency-Key` = `idempotencyKey`. */
  submitLoad(attempt: WiderAttempt, body: LoadBody, idempotencyKey: string, timeoutMilliseconds?: number): Promise<WiderResponse>;
  /** `GET /warehouse/loads/{loadId}`. */
  readLoadStatus(attempt: WiderAttempt, loadId: string, timeoutMilliseconds?: number): Promise<WiderResponse>;
}

export interface WarehouseClientOptions extends HttpsSenderOptions {
  /** Headers sent on every call, exactly as given. */
  extraHeaders: Readonly<Record<string, string>>;
}

export function createWarehouseClient(options: WarehouseClientOptions, sender: HttpsSender = createHttpsSender(options)): WarehouseClient {
  /** The fixed headers come last, so an extra header can never replace the token or the request id. */
  const headersFor = (attempt: WiderAttempt): Record<string, string> => ({
    ...options.extraHeaders, accept: "application/json", authorization: `Bearer ${attempt.userToken}`, "x-ms-client-request-id": attempt.requestIdentifier,
  });
  return {
    submitLoad(attempt, body, idempotencyKey, timeoutMilliseconds) {
      const payload = Buffer.from(JSON.stringify(body), "utf8");
      return sender.send("POST", "/warehouse/loads", { ...headersFor(attempt), "content-type": "application/json", "content-length": String(payload.length), "idempotency-key": idempotencyKey }, payload, timeoutMilliseconds);
    },
    readLoadStatus: (attempt, loadId, timeoutMilliseconds) => sender.send("GET", `/warehouse/loads/${encodeURIComponent(loadId)}`, headersFor(attempt), undefined, timeoutMilliseconds),
  };
}
