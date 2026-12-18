// Settings the identity mock is started with. They come from the environment profile (see data-model.md),
// so the mock and the backend always agree on client ids, audience, scope and session lifetime.
import type { SecretStore } from "../../connectors/shared/secret-store";
import type { MockRunManager } from "../shared/run-manager";

export interface IdentityMockSettings {
  manager: MockRunManager;
  /** Certificate and key for HTTPS. The server refuses TLS older than 1.2 (NFR-002). */
  tls: { cert: string | Buffer; key: string | Buffer };
  seedPath: string;
  /** Tests point the review check at a temporary seeds folder and log. */
  seedChecks?: { seedsFolder?: string; logPath?: string };
  /** The simulation time. Seed offsets in days are counted from it at start and at reset (FR-027). Default: the clock. */
  now?: () => Date;
  /** The one client that may sign users in, and the addresses it may return to. */
  webClientId: string;
  redirectUris: string[];
  postLogoutRedirectUris: string[];
  /** `api://<bff-app-id>` and `api://<bff-app-id>/access_as_user`. */
  backendAudience: string;
  backendScope: string;
  /** A user token lives this long (CHK017, `session.timeoutMinutes`). */
  sessionTimeoutMinutes: number;
  /** The CON-01 service identity, authenticated by a credential read by name from the secret store. */
  connectorClientId: string;
  connectorCredentialName: string;
  secrets: SecretStore;
  /**
   * F-040 (ADR-F040-04): CON-22's own service identity. It gets an application token for one of `audiences` at a time,
   * with no role, so it can never read the directory. Absent: the mock does not know the client.
   */
  messagingClient?: { clientId: string; credentialName: string; audiences: string[] };
  /**
   * F-039 (ADR-F039-03): the client a Power App signs users in with. A test token may be issued to it (`clientApp: "power-app"`),
   * and its `azp` is then this id. Absent: the mock does not know the client and refuses such a request.
   */
  powerAppClientId?: string;
  /**
   * F-039 (ADR-F039-02): CON-21's own service identity, for the portal audience only, with no role. Same mechanism as
   * `messagingClient`. Absent: the mock does not know the client.
   */
  portalReaderClient?: { clientId: string; credentialName: string; audiences: string[] };
  /** F-009: the planned directory changes the engine intake may play. Absent: the pack's `sys-001-changes.json`. */
  changeRecordsPath?: string;
  /** Tests point the change records' review check at a temporary seeds folder and log. */
  changeRecordsChecks?: { seedsFolder?: string; logPath?: string };
  /** Tests shorten the `slow` fault's delay; the real value is 10 seconds (SIM-MCK-05). */
  slowDelayMilliseconds?: number;
  /** Tests shorten the `throttled` fault's Retry-After; the real value is 30 seconds (SIM-MCK-05). */
  throttleRetryAfterSeconds?: number;
}
