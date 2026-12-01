// Live-mode guard for FR-006 and SC-004.
import type { ConnectorEnvironment, ConnectorMode } from "./types";

export interface LiveActivationEvidence {
  namedAuthority: string;
  approvalRecord: string;
}

/** Selects a mode and refuses live activation with an explicit reason. */
export function selectConnectorMode(
  environment: ConnectorEnvironment,
  requestedMode: ConnectorMode,
  evidence?: LiveActivationEvidence,
): ConnectorMode {
  void evidence;
  if (requestedMode !== "live") return requestedMode;
  if (environment === "developer" || environment === "simulation") {
    throw new Error(
      `Live mode is refused in the ${environment} environment. Use simulated or sandbox mode.`,
    );
  }
  if (environment === "sandbox") {
    throw new Error("Live mode is refused in the sandbox environment. Use simulated mode.");
  }
  if (!evidence?.namedAuthority || !evidence.approvalRecord) {
    throw new Error(
      "Live mode is refused: named authority and approval evidence are required.",
    );
  }
  throw new Error(
    "Live mode is refused: F-002 has no trusted D11 certification source.",
  );
}
