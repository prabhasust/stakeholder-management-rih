// The settings of the reporting tool connector, CON-26 (data-model section 6; FR-017, FR-018, FR-020). Read once, from the CON26_*
// variables, when the connector is made. Live is refused always (F-002 `selectConnectorMode`). Sandbox is refused until a person
// names a vendor test system in CON26_SANDBOX_SYSTEM (OI-02). What the catalogue approves is read by `readiness()` on every check,
// not here.
import { selectConnectorMode } from "../shared/mode";

export type ReportingVariables = Partial<Record<string, string | undefined>>;

export interface ReportingSettings {
  mode: "simulated" | "sandbox";
  /** Scheme, host and port of the reporting tool. Always https; in simulated mode always loopback. */
  baseUrl: string;
  /** The vendor test system a person named (sandbox mode only; OI-02). */
  sandboxSystem?: string;
  /** One attempt is cut off after this (DEC-F042-08). */
  attemptTimeoutMilliseconds: number;
  /** A reply body longer than this is bad_data; the read stops at the limit. */
  maxReplyBytes: number;
  minTlsVersion: "TLSv1.2";
}

/** A setting the connector cannot start with. The message names the variable and never a value that could be a secret. */
export class ReportingSettingsError extends Error {
  public constructor(message: string) {
    super(message);
    this.name = "ReportingSettingsError";
  }
}

export const DEFAULT_REPORTING_ADDRESS = "https://127.0.0.1:3457";
export const ATTEMPT_TIMEOUT_MILLISECONDS = 8000;
export const MAX_REPLY_BYTES = 1_000_000;
const LOOPBACK_HOSTS = ["127.0.0.1", "localhost", "[::1]"];

function modeOf(text: string | undefined): "simulated" | "sandbox" | "live" {
  const requested = text ?? "simulated";
  if (requested !== "simulated" && requested !== "sandbox" && requested !== "live") {
    throw new ReportingSettingsError(`CON26_MODE must be simulated, sandbox or live; it was "${requested}".`);
  }
  return requested;
}

/** Reads the settings, or throws ReportingSettingsError naming what is wrong. */
export function readReportingSettings(variables: ReportingVariables): ReportingSettings {
  const requested = modeOf(variables.CON26_MODE);
  try {
    selectConnectorMode("simulation", requested);
  } catch (error) {
    throw new ReportingSettingsError(`CON26_MODE: ${(error as Error).message}`);
  }
  // `selectConnectorMode` has already thrown for live; this line is for the type, and refuses live should that ever change.
  if (requested === "live") throw new ReportingSettingsError("CON26_MODE=live is refused.");
  // Sandbox needs a vendor test system a person has named (OI-02). Until then CON-26 is simulated only; the address setting alone
  // then moves it to that system, with no package change (FR-017, SIM-SBX-01). A person runs sandbox mode; no test does.
  const sandboxSystem = variables.CON26_SANDBOX_SYSTEM?.trim() ?? "";
  if (requested === "sandbox" && sandboxSystem === "") {
    throw new ReportingSettingsError("CON26_MODE=sandbox is refused: no vendor test system is named in CON26_SANDBOX_SYSTEM (OI-02). Use simulated mode.");
  }

  const address = variables.CON26_ADDRESS ?? DEFAULT_REPORTING_ADDRESS;
  let url: URL;
  try {
    url = new URL(address);
  } catch {
    throw new ReportingSettingsError("CON26_ADDRESS must be an https address.");
  }
  if (url.protocol !== "https:") throw new ReportingSettingsError("CON26_ADDRESS must be https; plain http is refused.");
  if (requested === "simulated" && !LOOPBACK_HOSTS.includes(url.hostname === "::1" ? "[::1]" : url.hostname)) {
    throw new ReportingSettingsError("CON26_ADDRESS must be a loopback address in simulated mode.");
  }

  return {
    mode: requested, baseUrl: url.origin, attemptTimeoutMilliseconds: ATTEMPT_TIMEOUT_MILLISECONDS, maxReplyBytes: MAX_REPLY_BYTES, minTlsVersion: "TLSv1.2",
    ...(requested === "sandbox" ? { sandboxSystem } : {}),
  };
}
