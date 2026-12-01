// A small HTTPS client for CON-01: one request, a status, the headers and the text of the reply (FR-006).
// In simulated mode the identity mock's local certificate is trusted in addition to the system's; it is given only
// then, so a real service is never trusted through it.
import { request } from "node:https";
import { rootCertificates } from "node:tls";

export interface HttpRequest {
  method: "GET" | "POST";
  url: string;
  headers: Record<string, string>;
  body?: string;
}

export interface HttpReply {
  status: number;
  headers: Record<string, string>;
  text: string;
}

export type HttpClient = (request: HttpRequest) => Promise<HttpReply>;

// Directory pages are at most a few hundred kilobytes; a reply larger than this is not a directory page.
const MAX_REPLY_BYTES = 4 * 1024 * 1024;

export function createHttpClient(trustedCertificate?: Buffer): HttpClient {
  const ca = trustedCertificate ? [...rootCertificates, trustedCertificate.toString("utf8")] : undefined;
  return (outgoing) =>
    new Promise((resolve, reject) => {
      const call = request(outgoing.url, { method: outgoing.method, headers: outgoing.headers, ca }, (incoming) => {
        const chunks: Buffer[] = [];
        let received = 0;
        incoming.on("data", (chunk: Buffer) => {
          received += chunk.length;
          if (received > MAX_REPLY_BYTES) { call.destroy(new Error("The reply is too large.")); return; }
          chunks.push(chunk);
        });
        incoming.on("end", () => {
          const headers: Record<string, string> = {};
          for (const [name, value] of Object.entries(incoming.headers)) if (typeof value === "string") headers[name] = value;
          resolve({ status: incoming.statusCode ?? 0, headers, text: Buffer.concat(chunks).toString("utf8") });
        });
      });
      call.on("error", reject);
      if (outgoing.body !== undefined) call.write(outgoing.body);
      call.end();
    });
}
