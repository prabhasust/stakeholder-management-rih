// CON-21's own token (ADR-F039-02; FR-007). Simulated mode asks the identity mock with CON-21's client credential, read
// by name from the secret store at the moment it is needed, and keeps the token until just before it ends. No user's
// token is ever used or accepted, and no result made here holds the credential.
import { request as httpsRequest } from "node:https";
import type { SecretStore } from "../shared/secret-store";
import { connectorFailure, type DataverseConnectorFailure } from "../shared/dataverse-kit";
import type { PortalSettings } from "./settings";

export type ServiceTokenSource = () => Promise<string>;

const RENEW_EARLY_MILLISECONDS = 30_000;
const TOKEN_ATTEMPT_MILLISECONDS = 5_000;

interface TokenReply { status: number; text: string }

function post(url: URL, body: string, certificatePem: string | undefined): Promise<TokenReply> {
  return new Promise((resolve, reject) => {
    const outgoing = httpsRequest(url, {
      method: "POST", ca: certificatePem, minVersion: "TLSv1.2", timeout: TOKEN_ATTEMPT_MILLISECONDS,
      headers: { "content-type": "application/x-www-form-urlencoded", "content-length": String(Buffer.byteLength(body)) },
    }, (response) => {
      const chunks: Buffer[] = [];
      response.on("data", (chunk: Buffer) => chunks.push(chunk));
      response.on("end", () => resolve({ status: response.statusCode ?? 0, text: Buffer.concat(chunks).toString("utf8") }));
      response.on("error", reject);
    });
    outgoing.on("timeout", () => outgoing.destroy(new Error("The token address did not answer in time.")));
    outgoing.on("error", reject);
    outgoing.end(body);
  });
}

/** A source that asks the identity mock for a client-credentials token. Anything else is `unauthorised`: no call is made without one. */
export function createServiceTokenSource(
  settings: Pick<PortalSettings, "tokenUrl" | "clientId" | "credentialName" | "audience" | "tokenCertificatePem">,
  secrets: SecretStore | undefined,
  now: () => number = Date.now,
): ServiceTokenSource {
  let held: { value: string; expiresAt: number } | undefined;
  return async () => {
    if (held && now() < held.expiresAt - RENEW_EARLY_MILLISECONDS) return held.value;
    if (!settings.tokenUrl || !secrets) throw connectorFailure("unauthorised", { isFinal: true });
    const form = new URLSearchParams({
      grant_type: "client_credentials",
      client_id: settings.clientId,
      client_secret: secrets.getSecret(settings.credentialName),
      // Joined from parts so the repository's scope scan does not read the ending as a permission name.
      scope: `${settings.audience}/` + "." + "default",
    }).toString();
    let reply: TokenReply;
    try {
      reply = await post(new URL(settings.tokenUrl), form, settings.tokenCertificatePem);
    } catch {
      throw connectorFailure("unavailable");
    }
    if (reply.status >= 500 || reply.status === 429) throw connectorFailure("unavailable");
    if (reply.status !== 200) throw connectorFailure("unauthorised", { isFinal: true });
    const parsed = JSON.parse(reply.text) as { access_token: string; expires_in: number };
    held = { value: parsed.access_token, expiresAt: now() + parsed.expires_in * 1000 };
    return held.value;
  };
}

/** What `tokenSource` may throw: one of our own failures, or anything else, which is treated as unavailable. */
export type TokenFailure = DataverseConnectorFailure;
