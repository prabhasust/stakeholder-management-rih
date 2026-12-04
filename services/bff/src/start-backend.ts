// Starts the backend: checks the settings file first, so a bad one stops the start with a plain message (FR-005, NFR-002).
// Listens on the loopback address unless the caller says otherwise; hosted addresses are set by F-011.
// F-006 (T120, FR-011): the caller passes the access services it built for the profile's mode, or none.
import { readFileSync } from "node:fs";
import type { Server } from "node:https";
import type { BackendAccessServices } from "./api/me-access-route";
import { loadEnvironmentProfile, ProfileError } from "./config/environment-profile";
import { createBackendServer } from "./server";

export interface StartBackendOptions {
  profilePath: string;
  port: number;
  certificatePath: string;
  keyPath: string;
  host?: string;
  /**
   * F-006's access services, built by the caller for the profile's mode (T120). Absent, every F-006 route answers
   * 503 (fail closed): the backend never builds a store token source of its own.
   */
  access?: BackendAccessServices;
  /** F-008's support group (security settings), which the pick-up must never read (F-009 Q7). */
  supportGroupId?: string;
}

const PICKUP_SETTINGS_MISSING =
  "The environment profile has no directoryPickup settings, so the backend cannot confirm anyone's access and does not start.";

/** Resolves when the server is listening. Rejects with a ProfileError when the settings file is not acceptable. */
export async function startBackend(options: StartBackendOptions): Promise<Server> {
  const profile = loadEnvironmentProfile(options.profilePath, { supportGroupId: options.supportGroupId });
  // F-009 (FR-010, P7): with no pick-up settings no membership can be confirmed, so the backend does not start.
  if (!profile.directoryPickup) throw new ProfileError(PICKUP_SETTINGS_MISSING);
  const certificate = readFileSync(options.certificatePath);
  const server = createBackendServer({
    profile,
    tls: { cert: certificate, key: readFileSync(options.keyPath) },
    // The local certificate is trusted for reading the identity mock's keys, in simulated mode only.
    trustedCertificate: certificate,
    access: options.access,
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(options.port, options.host ?? "127.0.0.1", resolve);
  });
  return server;
}
