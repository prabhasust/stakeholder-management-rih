// Picks what the parity suite runs against (F-040 FR-016, FR-010; T-PAR-01): the two mocks, or a person's sandbox.
// The sandbox is used only when CON22_MODE=sandbox, and a sandbox that is refused fails the run: there is never a
// quiet fall back to the mocks, so a passing run cannot be mistaken for the other target.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { parse } from "yaml";
import { createMessagingConnectorFromEnvironment } from "../../connectors/azure-integration";
import type { MessagingPort } from "../../connectors/azure-integration/port";
import { SYS020_APPROVED_DATA_CLASSES, type MessagingVariables } from "../../connectors/azure-integration/settings";
import { blockOutboundNetwork } from "../support/block-outbound-network";
import { connectorFor } from "./con-22-connector";
import { startMessagingHarness } from "./con-22-harness";

export interface ParityTarget {
  /** `con-22 parity target: simulated`, or the sandbox with its location and never its address. */
  label: string;
  connector: MessagingPort;
  /** Whether `general` may be sent to this target. */
  sendingAllowed: boolean;
  /** The workflow the suite may start, when one is listed. */
  workflowName?: string;
  close(): Promise<void>;
}

/** Known before anything is started, so the suite's title can say it. The sandbox is named by its location only. */
export function parityLabel(environment: MessagingVariables): string {
  return environment.CON22_MODE === "sandbox"
    ? `con-22 parity target: sandbox (location ${environment.CON22_PROCESSING_LOCATION})`
    : "con-22 parity target: simulated";
}

async function simulatedTarget(startMocks: typeof startMessagingHarness): Promise<ParityTarget> {
  blockOutboundNetwork();
  const harness = await startMocks();
  harness.mock.emptyRun(harness.runId);
  return {
    label: parityLabel({}),
    connector: connectorFor(harness),
    sendingAllowed: true,
    workflowName: "srih-sim-event-relay",
    close: () => harness.close(),
  };
}

/** The sandbox takes its settings from the environment and its token from a module the person names. */
async function sandboxTarget(environment: MessagingVariables): Promise<ParityTarget> {
  // CON22_PARITY_TOKEN_SOURCE belongs to this suite, not to the connector; the module it names is never committed.
  const modulePath = environment.CON22_PARITY_TOKEN_SOURCE;
  if (!modulePath) throw new Error("CON22_PARITY_TOKEN_SOURCE must name a module whose default export gives a token for an audience.");
  const module = (await import(/* @vite-ignore */ pathToFileURL(modulePath).href)) as { default: (audience: string) => Promise<string> };
  const connector = createMessagingConnectorFromEnvironment(environment, { tokenSource: module.default });
  return {
    label: parityLabel(environment),
    connector,
    sendingAllowed: SYS020_APPROVED_DATA_CLASSES.includes("general") && catalogueClasses().includes("general"),
    workflowName: environment.CON22_ENABLED_WORKFLOWS?.split(",")[0]?.trim() || undefined,
    close: async () => {},
  };
}

function catalogueClasses(): string[] {
  const catalogue = parse(readFileSync("governance/semantics/integration-catalogue.yaml", "utf8")) as unknown;
  const find = (node: unknown): string[] | undefined => {
    if (node === null || typeof node !== "object") return undefined;
    if ((node as { id?: string }).id === "SYS-020") return (node as { data_classes: string[] }).data_classes;
    return Object.values(node).map(find).find((found) => found !== undefined);
  };
  return find(catalogue) ?? [];
}

export function parityTarget(
  environment: MessagingVariables,
  { startMocks = startMessagingHarness }: { startMocks?: typeof startMessagingHarness } = {},
): Promise<ParityTarget> {
  const mode = environment.CON22_MODE ?? "simulated";
  if (mode === "simulated") return simulatedTarget(startMocks);
  if (mode === "sandbox") return sandboxTarget(environment);
  return Promise.reject(new Error(`CON22_MODE must be simulated or sandbox for the parity suite, not "${mode}".`));
}
