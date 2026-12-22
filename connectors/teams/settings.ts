// The settings of the Teams connector, CON-04 (FR-018, NFR-001, NFR-004). The one mode setting picks the address and nothing
// else: the same code runs in simulated and sandbox mode. Live is refused, and so is a processing location that is not Australia.
import { GRAPH_CONNECTOR_LIMITS, limitsWithLowerValues, SIMULATION_ONLY_REQUEST_LIMIT, type GraphConnectorLimits } from "../shared/call-guard";
import { selectConnectorMode } from "../shared/mode";
import type { ConnectorDiagnostic } from "../shared/request-context";
import type { ConnectorEnvironment, ConnectorMode, TargetLimits } from "../shared/types";

/** The approved limits: 8,000 ms an attempt, 2 retries, 500 ms back-off, a breaker of 5 failures open 30,000 ms (SIM-CON-04). */
export const TEAMS_LIMITS = GRAPH_CONNECTOR_LIMITS;

/** The data classes SYS-003 may receive: the kind words only, which are general. Any other field is never sent. */
export const TEAMS_APPROVED_DATA_CLASSES = ["general"] as const;

export interface TeamsSettings {
  mode: Exclude<ConnectorMode, "live">;
  /** The Graph address with its version path, for example `https://127.0.0.1:3458/v1.0`. Always https. */
  baseUrl: string;
  caCertificatePem?: string;
  minTlsVersion: "TLSv1.2";
  processingLocation: "Australia";
  approvedDataClasses: readonly string[];
  requestLimit: TargetLimits["rateLimit"];
  limits: GraphConnectorLimits;
  /** The one fixed link every message carries: the hub's notification list. */
  listLink: string;
  /** The notification service's token, read at each call so it is never held. */
  serviceToken: () => string;
  /** The hub-user list (FR-019). It answers true only for a hub user; a throw is treated as no. */
  isHubUser: (userId: string) => boolean | Promise<boolean>;
  onDiagnostic?: (diagnostic: ConnectorDiagnostic) => void;
}

export interface TeamsOptions {
  environment: ConnectorEnvironment;
  /** simulated, sandbox or live (live is refused). */
  mode: string;
  simulatedUrl: string;
  sandboxUrl?: string;
  /** Must be recorded, and must be Australia. */
  processingLocation?: string;
  caCertificatePem?: string;
  listLink: string;
  serviceToken: () => string;
  isHubUser: TeamsSettings["isHubUser"];
  requestLimit?: TargetLimits["rateLimit"];
  /** Test only: lower limits so a fault test takes milliseconds. A value above the approved one is ignored. */
  lowerLimits?: Partial<GraphConnectorLimits>;
  onDiagnostic?: TeamsSettings["onDiagnostic"];
}

function parseMode(text: string): ConnectorMode {
  if (text === "simulated" || text === "sandbox" || text === "live") return text;
  throw new Error(`The Teams connector mode must be simulated, sandbox or live; it was "${text}".`);
}

function assertHttps(address: string, settingName: string): string {
  const url = new URL(address);
  if (url.protocol !== "https:") throw new Error(`${settingName} must be https; plain http is refused.`);
  return `${url.origin}${url.pathname.replace(/\/$/, "")}`;
}

/** Builds the settings for the mode, or refuses with an explicit error. */
export function buildTeamsSettings(options: TeamsOptions): TeamsSettings {
  const mode = selectConnectorMode(options.environment, parseMode(options.mode));
  if (mode === "live") throw new Error("Live mode is refused for the Teams connector.");
  if (options.processingLocation !== "Australia") {
    throw new Error("CON-04 is not created: the processing location must be recorded as Australia.");
  }
  let address = options.simulatedUrl;
  if (mode === "sandbox") {
    if (!options.sandboxUrl) throw new Error("CON-04 in sandbox mode needs a sandbox address.");
    address = options.sandboxUrl;
  }
  return {
    mode,
    baseUrl: assertHttps(address, "The Teams address"),
    caCertificatePem: options.caCertificatePem,
    minTlsVersion: "TLSv1.2",
    processingLocation: "Australia",
    approvedDataClasses: [...TEAMS_APPROVED_DATA_CLASSES],
    requestLimit: options.requestLimit ?? SIMULATION_ONLY_REQUEST_LIMIT,
    limits: limitsWithLowerValues(options.lowerLimits),
    listLink: assertHttps(options.listLink, "The notification list link"),
    serviceToken: options.serviceToken,
    isHubUser: options.isHubUser,
    onDiagnostic: options.onDiagnostic,
  };
}
