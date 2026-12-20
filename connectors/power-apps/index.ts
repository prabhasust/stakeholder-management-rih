// CON-20, the Power Apps door. This factory is the only place the mode is read (contracts/connector-ports.md). CON-20 is
// inbound: the app calls the hub, and the hub makes no call to Power Apps. The door holds the closed action list and the
// reply filter. Live mode, or no mode at all, gives a door that is off: the BFF answers 503 and reads nothing.
import { acceptTestOnlyCatalogueEntry, type CatalogueEntry } from "../shared/catalogue-entry";
import { selectConnectorMode } from "../shared/mode";
import { APP_ACTIONS } from "./offered-actions";
import { filterAppReply, type AppRecord, type AppReplyResult } from "./reply-filter";
import { powerAppsCatalogueEntry, type PowerAppsSettings } from "./settings";

export { APP_ACTIONS, isOfferedAction, offeredActionOf, type AppActionId } from "./offered-actions";
export type { AppRecord, AppReplyResult } from "./reply-filter";

export interface PowerAppsDoorOptions {
  /** Test only: stands in for the catalogue's entry (DEC-F039-03). Allowed in simulated mode under NODE_ENV=test. */
  testOnlyCatalogueEntry?: CatalogueEntry;
  /** Payload-free lines: one when the door is switched off. */
  diagnostics?: (line: { target: "CON-20"; event: "connector_disabled"; reason: "live_refused" }) => void;
}

export interface PowerAppsDoor {
  /** False when the door is off (live mode): the BFF reads nothing and answers 503. */
  enabled: boolean;
  /** PAR-01 to PAR-06 with the catalogue entry read now. */
  filter(input: { records: readonly AppRecord[]; fieldClasses: Readonly<Record<string, string>>; ringFencedScopes: readonly string[] }): AppReplyResult;
  /** CON-20 calls nothing, so it has nothing to be unavailable: `available` while on, `unknown` while off. */
  health(): Promise<{ state: "available" | "unknown"; mode: PowerAppsSettings["mode"] | "disabled" }>;
  capabilities(): { operations: string[]; actsAs: "signed-in user" };
}

function isRefusedMode(settings: PowerAppsSettings): boolean {
  try {
    // F-002 refuses live mode everywhere today: nothing certifies it.
    selectConnectorMode(settings.environment, settings.mode);
    return false;
  } catch {
    return true;
  }
}

export function createPowerAppsDoor(settings: PowerAppsSettings, options: PowerAppsDoorOptions = {}): PowerAppsDoor {
  const testOnlyEntry = acceptTestOnlyCatalogueEntry(options.testOnlyCatalogueEntry, settings.mode, process.env.NODE_ENV);
  const enabled = !isRefusedMode(settings);
  if (!enabled) options.diagnostics?.({ target: "CON-20", event: "connector_disabled", reason: "live_refused" });
  return {
    enabled,
    filter: (input) => filterAppReply({
      ...input,
      // The catalogue is read on every call, so a person's change to it is honoured on the next call.
      catalogueEntry: testOnlyEntry ?? powerAppsCatalogueEntry(),
    }),
    health: async () => (enabled ? { state: "available", mode: settings.mode } : { state: "unknown", mode: "disabled" }),
    capabilities: () => ({ operations: ["callAppAction", ...APP_ACTIONS.map((action) => action.id)], actsAs: "signed-in user" }),
  };
}
