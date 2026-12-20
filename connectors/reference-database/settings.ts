// The settings of the reference database connector, CON-25 (data-model section 6; FR-017, FR-018, FR-020). Read once, from the
// CON25_* variables, when the connector is made. Live is refused always (F-002 `selectConnectorMode`). Sandbox is refused too: the
// database is a client's system and has no sandbox (DEC-F042-09). What the catalogue approves is read by `readiness()` on every
// check, not here.
import { selectConnectorMode } from "../shared/mode";

export type ReferenceDatabaseVariables = Partial<Record<string, string | undefined>>;

export interface ReferenceDatabaseSettings {
  mode: "simulated";
  /** Scheme, host and port of the database. Always https; in simulated mode always loopback. */
  baseUrl: string;
  /** One attempt is cut off after this (DEC-F042-08). The backend path tightens it to 1,000 ms per call (P-05). */
  attemptTimeoutMilliseconds: number;
  /** A reply body longer than this is bad_data; the read stops at the limit. */
  maxReplyBytes: number;
  minTlsVersion: "TLSv1.2";
}

/** A setting the connector cannot start with. The message names the variable and never a value that could be a secret. */
export class ReferenceDatabaseSettingsError extends Error {
  public constructor(message: string) {
    super(message);
    this.name = "ReferenceDatabaseSettingsError";
  }
}

export const DEFAULT_DATABASE_ADDRESS = "https://127.0.0.1:3456";
export const ATTEMPT_TIMEOUT_MILLISECONDS = 8000;
export const MAX_REPLY_BYTES = 1_000_000;
const LOOPBACK_HOSTS = ["127.0.0.1", "localhost", "[::1]"];

function modeOf(text: string | undefined): "simulated" | "sandbox" | "live" {
  const requested = text ?? "simulated";
  if (requested !== "simulated" && requested !== "sandbox" && requested !== "live") {
    throw new ReferenceDatabaseSettingsError(`CON25_MODE must be simulated, sandbox or live; it was "${requested}".`);
  }
  return requested;
}

/** Reads the settings, or throws ReferenceDatabaseSettingsError naming what is wrong. */
export function readReferenceDatabaseSettings(variables: ReferenceDatabaseVariables): ReferenceDatabaseSettings {
  const requested = modeOf(variables.CON25_MODE);
  try {
    selectConnectorMode("simulation", requested);
  } catch (error) {
    throw new ReferenceDatabaseSettingsError(`CON25_MODE: ${(error as Error).message}`);
  }
  if (requested === "sandbox") throw new ReferenceDatabaseSettingsError("CON25_MODE=sandbox is refused: the reference database has no sandbox (DEC-F042-09). Use simulated mode.");

  const address = variables.CON25_ADDRESS ?? DEFAULT_DATABASE_ADDRESS;
  let url: URL;
  try {
    url = new URL(address);
  } catch {
    throw new ReferenceDatabaseSettingsError("CON25_ADDRESS must be an https address.");
  }
  if (url.protocol !== "https:") throw new ReferenceDatabaseSettingsError("CON25_ADDRESS must be https; plain http is refused.");
  if (!LOOPBACK_HOSTS.includes(url.hostname === "::1" ? "[::1]" : url.hostname)) throw new ReferenceDatabaseSettingsError("CON25_ADDRESS must be a loopback address in simulated mode.");

  return { mode: "simulated", baseUrl: url.origin, attemptTimeoutMilliseconds: ATTEMPT_TIMEOUT_MILLISECONDS, maxReplyBytes: MAX_REPLY_BYTES, minTlsVersion: "TLSv1.2" };
}
