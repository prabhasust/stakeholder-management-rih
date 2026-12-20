// What the backend is given for the SaaS routes (data-model §7). The caller builds the connector for the profile's
// mode, so the backend imports none. Without these services every SaaS route answers 503 (fail closed).
import type { SecretStore } from "../../../../connectors/shared/secret-store";
import type {
  OutboundGate, SaasHealthCheck, SaasSender, SaasSendRequestStore, SaasWebhookInbox, SourceRecordReader,
} from "../../../../packages/saas-domain/ports";

export interface SaasBackendServices {
  gate: OutboundGate;
  product: SaasSender & SaasHealthCheck;
  sources: SourceRecordReader;
  requests: SaasSendRequestStore;
  webhook: SaasWebhookSettings;
}

export interface SaasWebhookSettings {
  inbox: SaasWebhookInbox;
  /** Holds `saas-webhook-secret`. Read for every delivery, so a rotated secret works at once. */
  secrets: SecretStore;
  windowSeconds?: number;
  requestsPerMinute?: number;
}

export const WEBHOOK_SECRET_NAME = "saas-webhook-secret";
const MAX_WINDOW_SECONDS = 300;
const DEFAULT_REQUESTS_PER_MINUTE = 60;

/** The entry point's two settings as the variables give them (data-model §7). A variable not set keeps the default. */
export function webhookSettingsFromVariables(
  variables: Record<string, string | undefined>,
): Pick<SaasWebhookSettings, "windowSeconds" | "requestsPerMinute"> {
  const numberOf = (text: string | undefined) => (text ? Number(text) : undefined);
  return {
    windowSeconds: numberOf(variables.SAAS_WEBHOOK_WINDOW_SECONDS),
    requestsPerMinute: numberOf(variables.SAAS_WEBHOOK_RATE_LIMIT),
  };
}

/** How many deliveries one address may send in a minute. */
export function webhookRequestsPerMinute(setting: number | undefined): number {
  if (setting === undefined) return DEFAULT_REQUESTS_PER_MINUTE;
  if (!Number.isInteger(setting) || setting < 1) {
    throw new Error("The webhook rate limit must be a whole number of deliveries a minute, at least 1.");
  }
  return setting;
}

/** How old, or how far ahead, a delivery's sending time may be. A setting may only narrow the window (FR-006). */
export function webhookWindowSeconds(setting: number | undefined): number {
  if (setting === undefined) return MAX_WINDOW_SECONDS;
  if (!Number.isInteger(setting) || setting < 1 || setting > MAX_WINDOW_SECONDS) {
    throw new Error(`The webhook window must be a whole number of seconds from 1 to ${MAX_WINDOW_SECONDS}.`);
  }
  return setting;
}
