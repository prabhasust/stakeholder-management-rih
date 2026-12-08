// One HTTPS request to the product, TLS 1.2 or higher, with the service key and the request identifier
// (contracts/saas-product.openapi.yaml). It does not decide what a status means, retry or map fields.
import { request as httpsRequest } from "node:https";
import type { SecretStore } from "../shared/secret-store";
import type { SaasSettings } from "./settings";
import { replyNotContract, saasFailure } from "./vendor-errors";

/** The name the key is stored under; never the key itself. */
const SERVICE_KEY_NAME = "saas-service-key";
/** A full page of the largest records is far below this; a longer reply is cut off, so none can fill the memory. */
const MAX_REPLY_BYTES = 256 * 1024;

export interface SaasRequest {
  method: "GET" | "POST";
  query?: Record<string, string>;
  idempotencyKey?: string;
  body?: unknown;
  requestIdentifier: string;
}

export interface SaasReply {
  status: number;
  retryAfter?: string;
  /** The parsed JSON body, or undefined when it does not parse. */
  body: unknown;
}

function parseJson(bytes: Buffer): unknown {
  try {
    return JSON.parse(bytes.toString("utf8"));
  } catch {
    return undefined;
  }
}

function addressOf(settings: SaasSettings, query: Record<string, string> | undefined): URL {
  const address = new URL("/saas/records", settings.baseUrl);
  if (address.protocol !== "https:") throw new Error("The SaaS product address must be https; plain http is refused.");
  for (const [name, value] of Object.entries(query ?? {})) address.searchParams.set(name, value);
  return address;
}

export function sendSaasRequest(settings: SaasSettings, secrets: SecretStore, request: SaasRequest): Promise<SaasReply> {
  const address = addressOf(settings, request.query);
  const body = request.body === undefined ? undefined : Buffer.from(JSON.stringify(request.body), "utf8");
  const headers: Record<string, string | number> = {
    accept: "application/json",
    // Read for each call, so a rotated key is used at once and the connector never keeps it.
    "x-api-key": secrets.getSecret(SERVICE_KEY_NAME),
    "x-request-id": request.requestIdentifier,
    ...(request.idempotencyKey ? { "idempotency-key": request.idempotencyKey } : {}),
    ...(body ? { "content-type": "application/json", "content-length": body.length } : {}),
  };

  return new Promise<SaasReply>((resolve, reject) => {
    const outgoing = httpsRequest(address, {
      method: request.method,
      headers,
      ca: settings.trustedCertificatePem,
      minVersion: "TLSv1.2",
      // The attempt's time limit also ends the socket, so a slow reply does not keep running unseen.
      signal: AbortSignal.timeout(settings.attemptTimeoutMilliseconds),
    }, (response) => {
      const chunks: Buffer[] = [];
      let received = 0;
      response.on("data", (chunk: Buffer) => {
        received += chunk.length;
        if (received <= MAX_REPLY_BYTES) {
          chunks.push(chunk);
          return;
        }
        reject(replyNotContract());
        outgoing.destroy();
      });
      response.on("end", () => resolve({
        status: response.statusCode ?? 0,
        retryAfter: response.headers["retry-after"],
        body: parseJson(Buffer.concat(chunks)),
      }));
      response.on("error", () => reject(saasFailure("unavailable")));
    });
    outgoing.on("error", (error) => reject(saasFailure(error.name === "AbortError" ? "timeout" : "unavailable")));
    outgoing.end(body);
  });
}
