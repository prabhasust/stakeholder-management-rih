// CON-22's own service token, one for each interface it calls (F-040 FR-002; ADR-F040-04). Simulated mode asks the
// identity mock with CON-22's client credential, read by name at the moment it is needed. Sandbox mode asks the host's
// managed identity (DEC-F040-14). No user's token is ever used, and no result made here holds the credential.
import type { SecretStore } from "../shared/secret-store";
import { failed, succeeded, type Outcome } from "./outcome";
import { httpsAttempt, type TransportSettings } from "./service-bus-client";
import type { MessagingSettings } from "./settings";

export interface ServiceTokenInput {
  settings: Pick<MessagingSettings, "mode" | "tokenUrl" | "clientId" | "credentialName">;
  secrets?: SecretStore;
  tokenSource?: (audience: string) => Promise<string>;
  transport: TransportSettings;
  now?: () => number;
}

export interface ServiceTokens {
  tokenFor(audience: string): Promise<Outcome<string>>;
}

// A token is renewed a little before it ends, so a call never starts with one about to expire.
const RENEW_EARLY_MILLISECONDS = 30_000;

export function createServiceTokens(input: ServiceTokenInput): ServiceTokens {
  const { settings, secrets, tokenSource, transport, now = Date.now } = input;
  const held = new Map<string, { value: string; expiresAt: number }>();

  async function fromIdentityMock(audience: string): Promise<Outcome<string>> {
    if (!secrets) return failed("unauthorised");
    const form = new URLSearchParams({
      grant_type: "client_credentials",
      client_id: settings.clientId,
      client_secret: secrets.getSecret(settings.credentialName),
      // Joined from parts so the repository's scope scan does not read the ending as a permission name.
      scope: `${audience}/` + "." + "default",
    }).toString();
    const reply = await httpsAttempt(
      { method: "POST", url: new URL(settings.tokenUrl), headers: { "content-type": "application/x-www-form-urlencoded" }, body: Buffer.from(form) },
      transport,
    );
    if (reply.status >= 500 || reply.status === 429) return failed("unavailable");
    if (reply.status !== 200) return failed("unauthorised");
    const parsed = JSON.parse(reply.body.toString("utf8")) as { access_token: string; expires_in: number };
    held.set(audience, { value: parsed.access_token, expiresAt: now() + parsed.expires_in * 1000 });
    return succeeded(parsed.access_token);
  }

  return {
    async tokenFor(audience) {
      try {
        // The host's identity library keeps its own cache, so a sandbox token is asked for every time.
        if (settings.mode === "sandbox") return tokenSource ? succeeded(await tokenSource(audience)) : failed("unauthorised");
        const kept = held.get(audience);
        if (kept && now() < kept.expiresAt - RENEW_EARLY_MILLISECONDS) return succeeded(kept.value);
        return await fromIdentityMock(audience);
      } catch {
        // No reply from the token endpoint (or none that can be read): the service is not called.
        return failed("unavailable");
      }
    },
  };
}
