// Starts the backend: checks the settings file first, so a bad one stops the start with a plain message (FR-005, NFR-002).
// Listens on the loopback address unless the caller says otherwise; hosted addresses are set by F-011.
import { readFileSync } from "node:fs";
import type { Server } from "node:https";
import { loadEnvironmentProfile } from "./config/environment-profile";
import { createBackendServer } from "./server";

export interface StartBackendOptions {
  profilePath: string;
  port: number;
  certificatePath: string;
  keyPath: string;
  host?: string;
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
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(options.port, options.host ?? "127.0.0.1", resolve);
  });
  return server;
}
