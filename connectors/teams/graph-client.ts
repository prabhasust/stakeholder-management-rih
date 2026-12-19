// The Graph client of the Teams connector, CON-04 (NFR-001; contracts/teams-activity-graph.openapi.yaml). It sends one POST on
// `node:https` with TLS 1.2 or higher, the service token and the request id as `client-request-id`, and reads the status and
// headers. It does not decide what a status means, retry or build the body; the connector does that.
import { request as httpsRequest } from "node:https";
import { isIP } from "node:net";
import { connect as tlsConnect } from "node:tls";
import type { TeamsSettings } from "./settings";
import { makeFailure, type VendorReply } from "./vendor-errors";

export interface GraphPost {
  /** A path under the configured address, for example `/users/{id}/teamwork/sendActivityNotification`. */
  path: string;
  body: unknown;
  token: string;
  requestIdentifier: string;
  attemptTimeoutMilliseconds: number;
}

export class TeamsGraphClient {
  private readonly base: URL;

  public constructor(private readonly settings: Pick<TeamsSettings, "baseUrl" | "caCertificatePem" | "minTlsVersion" | "mode">) {
    this.base = new URL(settings.baseUrl);
    if (this.base.protocol !== "https:") throw new Error("The Teams address must be https; plain http is refused.");
  }

  /** Sends one request. A refused connection is `unavailable`; no reply in time is `timeout`. */
  public send(request: GraphPost): Promise<VendorReply> {
    const address = new URL(`${this.base.origin}${this.base.pathname}${request.path}`);
    if (address.origin !== this.base.origin) throw makeFailure("bad_data");
    const payload = Buffer.from(JSON.stringify(request.body), "utf8");
    const headers: Record<string, string | number> = {
      accept: "application/json",
      "content-type": "application/json",
      "content-length": payload.length,
      authorization: `Bearer ${request.token}`,
      "client-request-id": request.requestIdentifier,
    };
    // The mock-only header that names the token kind; a real call never sends it.
    if (this.settings.mode === "simulated") headers["x-mock-token-kind"] = "service";

    return new Promise<VendorReply>((resolve, reject) => {
      let settled = false;
      const finish = (settle: () => void): void => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        settle();
      };
      const outgoing = httpsRequest(address, { method: "POST", headers, ca: this.settings.caCertificatePem, minVersion: this.settings.minTlsVersion }, (response) => {
        // The reply body is never read: the status and Retry-After are all the connector uses, so no text can leak.
        response.resume();
        response.on("end", () => finish(() => resolve({ status: response.statusCode ?? 0, headers: response.headers })));
        response.on("error", () => finish(() => reject(makeFailure("unavailable"))));
      });
      const timer = setTimeout(() => {
        outgoing.destroy();
        finish(() => reject(makeFailure("timeout")));
      }, request.attemptTimeoutMilliseconds);
      outgoing.on("error", () => finish(() => reject(makeFailure("unavailable"))));
      outgoing.end(payload);
    });
  }

  /** True when a TLS connection to the configured address is made in time. Nothing is sent over it. */
  public canConnect(timeoutMilliseconds: number): Promise<boolean> {
    return new Promise((resolve) => {
      const socket = tlsConnect({
        host: this.base.hostname,
        port: Number(this.base.port || 443),
        servername: isIP(this.base.hostname) ? undefined : this.base.hostname,
        ca: this.settings.caCertificatePem,
        minVersion: this.settings.minTlsVersion,
      });
      const settle = (reachable: boolean): void => {
        clearTimeout(timer);
        socket.destroy();
        resolve(reachable);
      };
      const timer = setTimeout(() => settle(false), timeoutMilliseconds);
      socket.once("secureConnect", () => settle(socket.authorized));
      socket.once("error", () => settle(false));
    });
  }
}
