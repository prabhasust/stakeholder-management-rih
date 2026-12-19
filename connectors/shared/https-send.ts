// One HTTPS call for the three wider-backend clients (F-042). It only sends and reads: it holds no mode check, reads no setting
// and never logs a token or a reply (CF-19; the factory in each connector's index.ts decides what goes in the headers). TLS 1.2
// or higher (FR-020). A reply body is read only up to a limit, and one call is cut off after the time it is given.
import { request as httpsRequest } from "node:https";
import type { Readable } from "node:stream";
import { rootCertificates } from "node:tls";
import type { WiderResponse } from "./wider-backend";

/** The mock's own run-credential header. Sent only in simulated mode, by the factory (index.ts). */
export const MOCK_RUN_HEADER = "x-srih-mock-run";

export interface HttpsSenderOptions {
  /** Scheme, host and port of the target. Must be https. */
  baseUrl: string;
  attemptTimeoutMilliseconds: number;
  /** A longer reply body is refused, and not read past this. */
  maxReplyBytes: number;
  minTlsVersion: "TLSv1.2";
  /** The loopback certificate of a mock, trusted beside the usual roots (simulated mode only; given by index.ts). */
  trustedCertificatePem?: string;
}

export interface HttpsSender {
  send(method: "GET" | "POST", path: string, headers: Record<string, string>, payload?: Buffer, timeoutMilliseconds?: number): Promise<WiderResponse>;
}

/** The body as text, or undefined once it passes `maxBytes`: reading stops there and the stream is closed. */
async function readBody(source: Readable, maxBytes: number): Promise<string | undefined> {
  const chunks: Buffer[] = [];
  let length = 0;
  for await (const chunk of source as AsyncIterable<Buffer>) {
    length += chunk.length;
    if (length > maxBytes) return undefined;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}

/** Header names in lower case, one value each. */
function headersOf(raw: Record<string, string | string[] | undefined>): Record<string, string | undefined> {
  return Object.fromEntries(Object.entries(raw).map(([name, value]) => [name.toLowerCase(), Array.isArray(value) ? value[0] : value]));
}

/** Builds the sender, or throws when the address is not https. */
export function createHttpsSender(options: HttpsSenderOptions): HttpsSender {
  const origin = new URL(options.baseUrl);
  if (origin.protocol !== "https:") throw new Error("The target address must be https; plain http is refused.");
  const ca = options.trustedCertificatePem ? [...rootCertificates, options.trustedCertificatePem] : undefined;

  return {
    send(method, path, headers, payload, timeoutMilliseconds) {
      return new Promise<WiderResponse>((resolve) => {
        let settled = false;
        const finish = (response: WiderResponse): void => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          resolve(response);
        };
        const outgoing = httpsRequest(new URL(path, origin), { method, headers, ca, minVersion: options.minTlsVersion }, (incoming) => {
          readBody(incoming, options.maxReplyBytes).then(
            (body) => finish(body === undefined ? { kind: "too_large" } : { kind: "reply", status: incoming.statusCode ?? 0, headers: headersOf(incoming.headers), body }),
            () => finish({ kind: "connection_failed" }),
          );
        });
        const timer = setTimeout(() => {
          outgoing.destroy();
          finish({ kind: "timeout" });
        }, Math.min(options.attemptTimeoutMilliseconds, timeoutMilliseconds ?? options.attemptTimeoutMilliseconds));
        outgoing.on("error", () => finish({ kind: "connection_failed" }));
        outgoing.end(payload);
      });
    },
  };
}
