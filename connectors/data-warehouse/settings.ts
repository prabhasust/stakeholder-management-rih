// The settings of the warehouse connector, CON-24 (data-model section 6; FR-017, FR-018, FR-020). Read once, from the CON24_*
// variables, when the connector is made. Live is refused always (F-002 `selectConnectorMode`). Sandbox is refused too: the
// warehouse is a client's system and has no sandbox (DEC-F042-09). What the catalogue approves is read by `readiness()` on
// every check, not here.
import { selectConnectorMode } from "../shared/mode";

export type WarehouseVariables = Partial<Record<string, string | undefined>>;

export interface WarehouseSettings {
  mode: "simulated";
  /** Scheme, host and port of the warehouse. Always https; in simulated mode always loopback. */
  baseUrl: string;
  /** One attempt is cut off after this (DEC-F042-08). */
  attemptTimeoutMilliseconds: number;
  /** A reply body longer than this is bad_data; the read stops at the limit. */
  maxReplyBytes: number;
  minTlsVersion: "TLSv1.2";
}

/** A setting the connector cannot start with. The message names the variable and never a value that could be a secret. */
export class WarehouseSettingsError extends Error {
  public constructor(message: string) {
    super(message);
    this.name = "WarehouseSettingsError";
  }
}

export const DEFAULT_WAREHOUSE_ADDRESS = "https://127.0.0.1:3455";
export const ATTEMPT_TIMEOUT_MILLISECONDS = 8000;
export const MAX_REPLY_BYTES = 1_000_000;
const LOOPBACK_HOSTS = ["127.0.0.1", "localhost", "[::1]"];

function modeOf(text: string | undefined): "simulated" | "sandbox" | "live" {
  const requested = text ?? "simulated";
  if (requested !== "simulated" && requested !== "sandbox" && requested !== "live") {
    throw new WarehouseSettingsError(`CON24_MODE must be simulated, sandbox or live; it was "${requested}".`);
  }
  return requested;
}

/** Reads the settings, or throws WarehouseSettingsError naming what is wrong. */
export function readWarehouseSettings(variables: WarehouseVariables): WarehouseSettings {
  const requested = modeOf(variables.CON24_MODE);
  // `selectConnectorMode` refuses live with F-002's own words.
  try {
    selectConnectorMode("simulation", requested);
  } catch (error) {
    throw new WarehouseSettingsError(`CON24_MODE: ${(error as Error).message}`);
  }
  if (requested === "sandbox") throw new WarehouseSettingsError("CON24_MODE=sandbox is refused: the warehouse has no sandbox (DEC-F042-09). Use simulated mode.");

  const address = variables.CON24_ADDRESS ?? DEFAULT_WAREHOUSE_ADDRESS;
  let url: URL;
  try {
    url = new URL(address);
  } catch {
    throw new WarehouseSettingsError("CON24_ADDRESS must be an https address.");
  }
  if (url.protocol !== "https:") throw new WarehouseSettingsError("CON24_ADDRESS must be https; plain http is refused.");
  if (!LOOPBACK_HOSTS.includes(url.hostname === "::1" ? "[::1]" : url.hostname)) throw new WarehouseSettingsError("CON24_ADDRESS must be a loopback address in simulated mode.");

  return { mode: "simulated", baseUrl: url.origin, attemptTimeoutMilliseconds: ATTEMPT_TIMEOUT_MILLISECONDS, maxReplyBytes: MAX_REPLY_BYTES, minTlsVersion: "TLSv1.2" };
}
