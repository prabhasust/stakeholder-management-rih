// Starts the backend: checks the settings file first, so a bad one stops the start with a plain message (FR-005, NFR-002).
// Listens on the loopback address unless the caller says otherwise; hosted addresses are set by F-011.
// F-006 (T120, FR-011): the caller passes the access services it built for the profile's mode, or none.
import { readFileSync } from "node:fs";
import type { Server } from "node:https";
import type { BackendAccessServices } from "./api/me-access-route";
import { loadEnvironmentProfile } from "./config/environment-profile";
import { createBackendServer, type BackendOptions } from "./server";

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
  /** F-008's elevation services (F-013 DEC-F013-03), built by the caller for the profile's mode; absent, `/bff/` is 503. */
  elevation?: BackendOptions["elevation"];
  /** Test only (F-013 LS-08); `createBackendServer` refuses them outside a simulated test harness. */
  testRoutes?: BackendOptions["testRoutes"];
}

/** Resolves when the server is listening. Rejects with a ProfileError when the settings file is not acceptable. */
export async function startBackend(options: StartBackendOptions): Promise<Server> {
  const profile = loadEnvironmentProfile(options.profilePath);
  const certificate = readFileSync(options.certificatePath);
  const server = createBackendServer({
    profile,
    tls: { cert: certificate, key: readFileSync(options.keyPath) },
    // The local certificate is trusted for reading the identity mock's keys, in simulated mode only.
    trustedCertificate: certificate,
    access: options.access,
    elevation: options.elevation,
    testRoutes: options.testRoutes,
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(options.port, options.host ?? "127.0.0.1", resolve);
  });
  return server;
}
