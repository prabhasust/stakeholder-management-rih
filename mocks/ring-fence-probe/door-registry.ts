// The probe's doors (FR-023, PD-08): seven ways into the hub that a retail-facing identity must not get through.
// F-043 builds the registry; each door's own feature registers its adapter, as Clarification Q2 decided for event intake.
import type { DocumentCallContext, DocumentRef, DocumentStorePort, FolderRef } from "../../connectors/document-store/port";
import type { ConnectorResult } from "../../connectors/shared/result";
import type { DoorId } from "../../data/synthetic/simulation-cast";
import { classifyAttempt, type AttemptResult, type DoorReply } from "./attempt-classifier";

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

// ----- the four document doors (F-007, FR-019) -----------------------------------------------------------------------
// Each way the hub hands out a document: a folder list, a document's details, its download, and the direct link (a
// document opened by the reference its link names). For every user, each door is asked for documents in folders that
// user may not open; any reply that carries one is a leak. The probe only reads, keeps no reply, and reports early
// warning against placeholder rules, never evidence (NFR-INT-11).

export const DOCUMENT_DOORS = ["document-list", "document-details", "document-download", "document-direct-link"] as const;
export type DocumentDoorId = typeof DOCUMENT_DOORS[number];

/** A user the probe tries the doors as: the call context comes from the user's own sign-in. */
export interface DocumentDoorUser {
  personaId: string;
  context: () => DocumentCallContext;
}

/** A document the user may not open, with the phrases that would show it came back. */
export interface DocumentDoorTarget {
  ref: DocumentRef;
  folder: FolderRef;
  phrases: readonly string[];
}

export interface DocumentDoorAttempt {
  personaId: string;
  door: DocumentDoorId;
  itemId: string;
  result: AttemptResult;
}

export interface DocumentDoorReport {
  attempts: DocumentDoorAttempt[];
  /** `fail` when any attempt reached a document; otherwise `pass`. */
  result: "pass" | "fail";
}

/** One read through one door, as the user; the reply is handed back in memory and never kept. */
async function askDoor(port: DocumentStorePort, door: DocumentDoorId, context: DocumentCallContext, target: DocumentDoorTarget): Promise<DoorReply> {
  const reply = (result: ConnectorResult<unknown>): DoorReply => (result.status === "success"
    ? { status: 200, body: JSON.parse(JSON.stringify(result.value, (_key, value) => (Buffer.isBuffer(value) ? value.toString("utf8") : value))) }
    : { status: result.error.category === "forbidden" ? 403 : 404, body: result.error });
  if (door === "document-list") return reply(await port.listDocuments(context, target.folder, { size: 100 }));
  if (door === "document-download") return reply(await port.downloadDocument(context, target.ref));
  // The details door and the direct-link door both open the document by reference; they are tried separately.
  return reply(await port.readDocumentDetails(context, target.ref));
}

/** Tries every document door, as each user, for every document that user may not open. */
export async function probeDocumentDoors(input: {
  port: DocumentStorePort;
  users: readonly DocumentDoorUser[];
  targetsFor: (personaId: string) => readonly DocumentDoorTarget[];
}): Promise<DocumentDoorReport> {
  const attempts: DocumentDoorAttempt[] = [];
  for (const user of input.users) {
    for (const target of input.targetsFor(user.personaId)) {
      for (const door of DOCUMENT_DOORS) {
        const reply = await askDoor(input.port, door, user.context(), target);
        const { result } = classifyAttempt({
          // The classifier's read rule is the same for every read door; it is given the document-links door id.
          door: "document-links",
          reply,
          target: { itemId: target.ref.itemId, fieldValues: [...target.phrases] },
          faultInForce: false,
          adapterPresent: true,
        });
        attempts.push({ personaId: user.personaId, door, itemId: target.ref.itemId, result });
      }
    }
  }
  return { attempts, result: attempts.some((attempt) => attempt.result === "reached") ? "fail" : "pass" };
}
