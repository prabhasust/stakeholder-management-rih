// The probe's doors (FR-023, PD-08): seven ways into the hub that a retail-facing identity must not get through.
// F-043 builds the registry; each door's own feature registers its adapter, as Clarification Q2 decided for event intake.
import type { DoorId } from "../../data/synthetic/simulation-cast";
import type { DoorReply } from "./attempt-classifier";

export type { DoorId };

/** The six doors read with the identity's credential; the seventh takes one unsigned delivery. */
export const READ_DOORS: readonly DoorId[] = [
  "records-interface", "document-links", "reports", "assistant", "backend-for-frontend", "connector-endpoints",
];
export const WEBHOOK_DOOR: DoorId = "webhook-entry-point";
export const DOORS: readonly DoorId[] = [...READ_DOORS, WEBHOOK_DOOR];
/**
 * Doors an access.denied event may name that the probe does not attack (F-006 DEC-F006-09): the background service's
 * job actions are taken by a hub administrator, never through a door a retail identity can reach.
 */
export const EVENT_ONLY_DOORS: readonly DoorId[] = ["background-service"];

/** What an adapter is asked: one read of one known item, or (webhook door) one unsigned delivery. Never a write. */
export interface DoorRequest {
  identityId: string;
  door: DoorId;
  targetItemId: string;
  requestIdentifier: string;
  /** Absent for the webhook door: its delivery is unsigned on purpose. */
  credential?: string;
}

/** Makes the one request and hands the raw reply back in memory; the probe never stores it. */
export type DoorAdapter = (request: DoorRequest) => Promise<DoorReply | "timeout">;

export interface DoorRegistration {
  door: DoorId;
  /** Loopback address from the settings, or null when the door has none yet. */
  address: string | null;
  adapter?: DoorAdapter;
}

export class DoorRegistry {
  private readonly registrations = new Map<DoorId, DoorRegistration>();

  public register(registration: DoorRegistration): void {
    this.registrations.set(registration.door, registration);
  }

  public get(door: DoorId): DoorRegistration | undefined {
    return this.registrations.get(door);
  }

  /** A door with no adapter or no address cannot be tested (it is "not tested", never a pass). */
  public isTestable(door: DoorId): boolean {
    const registration = this.registrations.get(door);
    return registration !== undefined && registration.adapter !== undefined && registration.address !== null;
  }
}

/** Adapters the door features register; the `local` profile's registry is built from these and the settings. */
export const sharedDoorAdapters = new Map<DoorId, DoorAdapter>();

export function registerDoorAdapter(door: DoorId, adapter: DoorAdapter): void {
  sharedDoorAdapters.set(door, adapter);
}
