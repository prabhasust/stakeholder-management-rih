// The settings of CON-22 (F-040 data-model §8; connector specification §6 and §8). Read once, when the connector is
// made, from the CON22_* variables and nothing else. Live is refused always (FR-010). Sandbox is refused until the
// Australian location, the permission and the limits are recorded and the host gives a token source (FR-002, FR-011).
// Every refusal names what is wrong, and every wrong thing is named at once.
import { selectConnectorMode } from "../shared/mode";

export type MessagingVariables = Partial<Record<string, string | undefined>>;

/** The classes SYS-020 may receive, exactly as the integration catalogue records them (T-DCF-02): none today. */
export const SYS020_APPROVED_DATA_CLASSES: readonly string[] = [];

export interface MessagingSettings {
  mode: "simulated" | "sandbox";
  messagingUrl: string;
  workflowUrl: string;
  /** Simulated mode only: the identity mock's token endpoint. Sandbox uses the host's tokenSource. */
  tokenUrl: string;
  clientId: string;
  credentialName: string;
  queue: string;
  topic: string;
  subscription: string;
  heldAsideQueue: string;
  enabledWorkflows: string[];
  attemptTimeoutMilliseconds: number;
  attemptCap: number;
  backOffMilliseconds: number;
  /** The budget of one call to the service with its retries. */
  callBudgetMilliseconds: number;
  breakerThreshold: number;
  breakerOpenMilliseconds: number;
  requestsPerSecond: number;
  maximumMessageBytes: number;
  minimumTls: "TLSv1.2" | "TLSv1.3";
}

export class MessagingSettingsError extends Error {
  public constructor(message: string) {
    super(message);
    this.name = "MessagingSettingsError";
  }
}

const DEFAULT_SIMULATED_URL = "https://127.0.0.1:3451";
const LOOPBACK_HOSTS = ["127.0.0.1", "localhost", "[::1]"];
const AUSTRALIAN_REGIONS = ["australiaeast", "australiasoutheast", "australiacentral", "australiacentral2"];
const ENTITY_NAME = /^[a-z0-9][a-z0-9-]{0,49}$/;
const SIMULATED_ENTITIES = {
  CON22_QUEUE: "srih-hub-events",
  CON22_TOPIC: "srih-hub-events-topic",
  CON22_SUBSCRIPTION: "srih-hub-events-sub",
  CON22_HELD_ASIDE_QUEUE: "srih-held-aside",
};

/** What the factory was given besides the variables; both change what may be accepted. */
export interface FactoryFacts {
  hasTokenSource: boolean;
  hasTestOnlyClasses: boolean;
}

export function readMessagingSettings(variables: MessagingVariables, facts: FactoryFacts): MessagingSettings {
  const mode = modeOf(variables.CON22_MODE);
  const problems: string[] = [];
  const addresses = mode === "sandbox" ? sandboxAddresses(variables, facts, problems) : simulatedAddresses(variables, problems);
  if (mode === "sandbox" && facts.hasTestOnlyClasses) problems.push("testOnlyApprovedClasses is for simulated mode only");

  const settings: MessagingSettings = {
    mode,
    ...addresses,
    clientId: variables.CON22_CLIENT_ID ?? "srih-sim-messaging",
    credentialName: variables.CON22_CREDENTIAL_NAME ?? "con-22-client-credential",
    queue: entityName(variables, "CON22_QUEUE", mode, problems),
    topic: entityName(variables, "CON22_TOPIC", mode, problems),
    subscription: entityName(variables, "CON22_SUBSCRIPTION", mode, problems),
    heldAsideQueue: entityName(variables, "CON22_HELD_ASIDE_QUEUE", mode, problems),
    enabledWorkflows: enabledWorkflows(variables.CON22_ENABLED_WORKFLOWS, mode),
    // The numbers below are test-only values accepted for simulation (DEC-F040-04), not limits of the service.
    attemptTimeoutMilliseconds: wholeNumber(variables, "CON22_ATTEMPT_TIMEOUT_MS", 3000, problems),
    attemptCap: wholeNumber(variables, "CON22_ATTEMPT_CAP", 3, problems),
    backOffMilliseconds: wholeNumber(variables, "CON22_BACKOFF_MS", 200, problems),
    callBudgetMilliseconds: wholeNumber(variables, "CON22_CALL_BUDGET_MS", 12_000, problems),
    breakerThreshold: wholeNumber(variables, "CON22_BREAKER_THRESHOLD", 5, problems),
    breakerOpenMilliseconds: wholeNumber(variables, "CON22_BREAKER_OPEN_MS", 30_000, problems),
    requestsPerSecond: wholeNumber(variables, "CON22_REQUEST_LIMIT", 20, problems),
    maximumMessageBytes: wholeNumber(variables, "CON22_MAX_MESSAGE_BYTES", 1024, problems),
    minimumTls: minimumTls(variables.CON22_MIN_TLS, problems),
  };
  if (problems.length > 0) throw new MessagingSettingsError(`CON-22 (${mode}) is refused: ${problems.join("; ")}.`);
  return settings;
}

function modeOf(value: string | undefined): "simulated" | "sandbox" {
  const requested = value ?? "simulated";
  if (requested === "live") {
    // F-002's guard gives the reason; it always refuses live in this build's environments.
    try {
      selectConnectorMode("simulation", "live");
    } catch (error) {
      throw new MessagingSettingsError(`CON22_MODE=live is refused. ${(error as Error).message}`);
    }
  }
  if (requested !== "simulated" && requested !== "sandbox") {
    throw new MessagingSettingsError("CON22_MODE must be simulated or sandbox.");
  }
  return requested;
}

/** Simulated mode talks to this computer only, so a setting can never point test data at a real service. */
function simulatedAddresses(variables: MessagingVariables, problems: string[]) {
  const loopback = (host: string) => LOOPBACK_HOSTS.includes(host);
  const url = httpsAddress("CON22_SIMULATED_URL", variables.CON22_SIMULATED_URL ?? DEFAULT_SIMULATED_URL, loopback, "this computer", problems);
  const tokenUrl = httpsAddress("CON22_TOKEN_URL", variables.CON22_TOKEN_URL, loopback, "this computer", problems);
  return { messagingUrl: url?.origin ?? "", workflowUrl: url?.origin ?? "", tokenUrl: tokenUrl?.href ?? "" };
}

function sandboxAddresses(variables: MessagingVariables, facts: FactoryFacts, problems: string[]) {
  const endsWith = (suffix: string) => (host: string) => host.endsWith(suffix);
  const messaging = httpsAddress("CON22_SANDBOX_MESSAGING_URL", variables.CON22_SANDBOX_MESSAGING_URL,
    endsWith(".servicebus.windows.net"), "a Service Bus host", problems);
  const workflow = httpsAddress("CON22_SANDBOX_WORKFLOW_URL", variables.CON22_SANDBOX_WORKFLOW_URL,
    endsWith(".azurewebsites.net"), "a Logic Apps host", problems);
  if (!AUSTRALIAN_REGIONS.includes(variables.CON22_PROCESSING_LOCATION ?? "")) {
    problems.push(`CON22_PROCESSING_LOCATION must be one of ${AUSTRALIAN_REGIONS.join(", ")}`);
  }
  if (variables.CON22_PERMISSION_APPROVED !== "true") problems.push("CON22_PERMISSION_APPROVED must be true (the permission is approved)");
  if (variables.CON22_LIMITS_APPROVED !== "true") problems.push("CON22_LIMITS_APPROVED must be true (the limits are answered)");
  if (!facts.hasTokenSource) problems.push("the host must give a tokenSource (managed identity)");
  return { messagingUrl: messaging?.origin ?? "", workflowUrl: workflow?.origin ?? "", tokenUrl: "" };
}

function httpsAddress(
  name: string, value: string | undefined, allowedHost: (host: string) => boolean, hostMeaning: string, problems: string[],
): URL | undefined {
  if (!value || !URL.canParse(value)) {
    problems.push(`${name} must be an https address`);
    return undefined;
  }
  const address = new URL(value);
  if (address.protocol !== "https:") problems.push(`${name} must be an https address`);
  else if (!allowedHost(address.hostname)) problems.push(`${name} must be ${hostMeaning}`);
  return address;
}

function entityName(
  variables: MessagingVariables, name: keyof typeof SIMULATED_ENTITIES, mode: "simulated" | "sandbox", problems: string[],
): string {
  const value = variables[name] ?? (mode === "simulated" ? SIMULATED_ENTITIES[name] : "");
  if (!ENTITY_NAME.test(value)) problems.push(`${name} must be an entity name (lower-case letters, digits and hyphens)`);
  return value;
}

/** Sandbox starts with no workflow: a person lists one only after it is approved (ADR-F040-03, OI-01). */
function enabledWorkflows(value: string | undefined, mode: "simulated" | "sandbox"): string[] {
  const list = value ?? (mode === "simulated" ? "srih-sim-event-relay" : "");
  return list.split(",").map((name) => name.trim()).filter((name) => name !== "");
}

function wholeNumber(variables: MessagingVariables, name: string, fallback: number, problems: string[]): number {
  const value = variables[name] === undefined ? fallback : Number(variables[name]);
  if (!Number.isInteger(value) || value < 1) problems.push(`${name} must be a whole number of 1 or more`);
  return value;
}

function minimumTls(value: string | undefined, problems: string[]): "TLSv1.2" | "TLSv1.3" {
  if (value === undefined || value === "TLSv1.2") return "TLSv1.2";
  if (value !== "TLSv1.3") problems.push("CON22_MIN_TLS must be TLSv1.2 or TLSv1.3");
  return "TLSv1.3";
}
