// A small HTTPS GET that returns parsed JSON, with a hard time limit and a size limit (FR-005, FR-008, NFR-INT-03).
// The backend uses it only to read the trusted issuer's discovery document and signing keys.
import { request } from "node:https";
import { rootCertificates } from "node:tls";

export type FetchJson = (url: string, timeLimitMilliseconds: number) => Promise<unknown>;

const MAX_BODY_BYTES = 64 * 1024;

/**
 * Builds the default fetcher. `trustedCertificate` is the local certificate of the identity mock; it is added to the
 * system's trusted certificates and is given only when the profile mode is simulated, so a real issuer is never
 * trusted through it.
 */
export function createFetchJson(trustedCertificate?: Buffer): FetchJson {
  const ca = trustedCertificate ? [...rootCertificates, trustedCertificate.toString("utf8")] : undefined;
  return (url, timeLimitMilliseconds) =>
    new Promise((resolve, reject) => {
      const outgoing = request(url, { method: "GET", ca, headers: { accept: "application/json" } }, (incoming) => {
        if (incoming.statusCode !== 200) {
          incoming.resume();
          reject(new Error(`The identity service answered with status ${incoming.statusCode}.`));
          return;
        }
        const chunks: Buffer[] = [];
        let received = 0;
        incoming.on("data", (chunk: Buffer) => {
          received += chunk.length;
          if (received > MAX_BODY_BYTES) {
            outgoing.destroy(new Error("The identity service reply is too large."));
            return;
          }
          chunks.push(chunk);
        });
        incoming.on("end", () => {
          try {
            resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));
          } catch {
            reject(new Error("The identity service reply is not valid JSON."));
          }
        });
      });
      // One limit for the whole call, however slowly the other side answers.
      const timer = setTimeout(() => outgoing.destroy(new Error("The identity service did not answer in time.")), timeLimitMilliseconds);
      outgoing.on("close", () => clearTimeout(timer));
      outgoing.on("error", reject);
      outgoing.end();
    });
}
