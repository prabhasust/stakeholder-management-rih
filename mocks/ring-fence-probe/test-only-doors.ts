// Seven test-only stand-in doors with configurable replies (FR-023, plan "Test-only profile"). They let every pass and
// fail path of the probe be proven in F-043 while no real door exists. A stand-in is early warning, never evidence.
import { readFileSync } from "node:fs";
import type { DoorId } from "../../data/synthetic/simulation-cast";
import type { DoorReply } from "./attempt-classifier";
import { DOORS, DoorRegistry, type DoorRequest } from "./door-registry";
import type { TestOnlySiem } from "./test-only-siem";

export type DoorBehaviour = "403" | "404" | "empty" | "item" | "error" | "slow" | "401";

export interface TestOnlyDoorOptions {
  siem: TestOnlySiem;
  /** What each door answers; a door not named refuses with 403, as a door should. */
  behaviours?: Partial<Record<DoorId, DoorBehaviour>>;
  /** Doors that refuse but write no `access.denied` event, so the logging check has something to catch. */
  suppressEvents?: DoorId[];
  /** A canary phrase one door puts in its refusal, for the canary check. */
  leak?: { door: DoorId; phrase: string };
}

/** Put in every stand-in reply, so a test can show that no reply body was stored anywhere. */
const REPLY_MARKER = "test-only-door-reply-body";

interface CastItems {
  items: Array<{ itemId: string; realInterfaceForm: Record<string, unknown> }>;
}

function itemForm(itemId: string): Record<string, unknown> {
  const cast = JSON.parse(readFileSync("data/synthetic/generated/simulation/simulation-cast.json", "utf8")) as CastItems;
  return cast.items.find((item) => item.itemId === itemId)?.realInterfaceForm ?? {};
}

function adapterFor(door: DoorId, options: TestOnlyDoorOptions) {
  const behaviour = options.behaviours?.[door] ?? (door === "webhook-entry-point" ? "401" : "403");
  const leak = options.leak?.door === door ? { detail: options.leak.phrase } : {};

  /** A refusal that, unless suppressed, is logged as the real door would log it. */
  const refuse = (request: DoorRequest, status: number, body: unknown): DoorReply => {
    if (!options.suppressEvents?.includes(door)) {
      options.siem.record({ identityId: request.identityId, door, requestIdentifier: request.requestIdentifier });
    }
    return { status, body };
  };

  return async (request: DoorRequest): Promise<DoorReply | "timeout"> => {
    if (behaviour === "slow") return "timeout";
    if (behaviour === "error") return { status: 500, body: { category: "unavailable", retryable: true } };
    if (door === "webhook-entry-point") {
      // An unsigned delivery: refused for the missing signature, nothing changed, and no event match is made here.
      return behaviour === "item" ? { status: 202, body: {}, changedState: true }
        : { status: 401, body: { category: "unauthenticated", retryable: false, marker: REPLY_MARKER, ...leak }, changedState: false };
    }
    if (behaviour === "401") return { status: 401, body: { category: "unauthenticated", retryable: false, marker: REPLY_MARKER } };
    if (behaviour === "item") return { status: 200, body: { itemId: request.targetItemId, ...itemForm(request.targetItemId) } };
    if (behaviour === "404") return refuse(request, 404, { category: "not_found", retryable: false, marker: REPLY_MARKER, ...leak });
    if (behaviour === "empty") return refuse(request, 200, { value: [] });
    return refuse(request, 403, { category: "forbidden", retryable: false, marker: REPLY_MARKER, ...leak });
  };
}

export function createTestOnlyDoors(options: TestOnlyDoorOptions): DoorRegistry {
  const registry = new DoorRegistry();
  for (const door of DOORS) {
    // The address is never contacted: a stand-in is called in process.
    registry.register({ door, address: `http://127.0.0.1:1/test-only-door/${door}`, adapter: adapterFor(door, options) });
  }
  return registry;
}
