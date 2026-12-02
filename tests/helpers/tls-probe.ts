// Probes for the transport tests (NFR-002, NFR-SEC-D01): try one TLS version, or plain HTTP, against a port.
import { readFileSync } from "node:fs";
import { request as httpRequest } from "node:http";
import { connect } from "node:tls";

/** Tries one handshake with exactly one TLS version and says whether it completed. */
export function handshake(version: "TLSv1.1" | "TLSv1.2", port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = connect(
      { host: "127.0.0.1", port, ca: readFileSync(".local/tls/cert.pem"), minVersion: version, maxVersion: version, servername: "localhost" },
      () => { socket.destroy(); resolve(true); },
    );
    socket.on("error", () => resolve(false));
  });
}

/** Sends one plain HTTP request. Resolves "refused" when the server does not answer it. */
export function plainHttp(port: number, path: string): Promise<string> {
  return new Promise((resolve) => {
    const outgoing = httpRequest({ host: "127.0.0.1", port, path, timeout: 2000 }, (reply) => resolve(`status ${reply.statusCode}`));
    outgoing.on("error", () => resolve("refused"));
    outgoing.on("timeout", () => { outgoing.destroy(); resolve("refused"); });
    outgoing.end();
  });
}
