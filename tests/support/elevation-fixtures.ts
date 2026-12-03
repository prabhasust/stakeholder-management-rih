// Small builders the elevation tests share (all values synthetic). A test changes only the part it is about.
import type { ElevationDependencies } from "../../packages/security-domain/src/elevation/elevation-events";
import type { SubmitSettings } from "../../packages/security-domain/src/elevation/submit-request";
import type {
  ElevationRecordStore,
  ElevationRequestRecord,
  ElevationStep,
  ElevationStepRecord,
  NewToolRequest,
  PrivilegedAccessPort,
  SecurityEventOutbox,
  SecurityEventOutboxEntry,
  StoreOnlyStep,
  ToolPage,
} from "../../packages/security-domain/src/ports";
import { createFakeClock, type FakeClock } from "./fake-clock";
import { createInMemoryElevationRecordStore, createInMemorySecurityEventOutbox } from "./in-memory-elevation-store";

export const REQUESTER = "STAFF-UST-SUPPORT-01";
export const LISTED_ROLE = "placeholder-support-role-a";
export const MAXIMUM_MINUTES = 240;

export const settingsFixture: SubmitSettings = {
  maxElevationMinutes: MAXIMUM_MINUTES,
  supportRoles: [
    { roleId: LISTED_ROLE, scopes: ["placeholder-scope-a"], levels: ["general", "sensitive"] },
    { roleId: "placeholder-support-role-b", scopes: ["placeholder-scope-b"], levels: ["restricted"] },
  ],
};

export const T0 = new Date("2026-12-01T09:00:00.000Z");

export interface Harness {
  deps: ElevationDependencies;
  clock: FakeClock;
  outbox: SecurityEventOutbox;
}

/** In-memory stores, a clock that stands still and ids that count up, so a test can name them. */
export function createHarness(): Harness {
  const clock = createFakeClock(T0);
  const outbox = createInMemorySecurityEventOutbox();
  let counter = 0;
  const newId = () => {
    counter += 1;
    return `00000000-0000-4000-8000-${String(counter).padStart(12, "0")}`;
  };
  return { clock, outbox, deps: { store: createInMemoryElevationRecordStore(), outbox, clock, newId } };
}

/** Every event waiting in the outbox, oldest first. */
export async function queuedEvents(outbox: SecurityEventOutbox): Promise<SecurityEventOutboxEntry[]> {
  const far = new Date("2100-01-01T00:00:00.000Z");
  return outbox.listDue(far);
}

export function detailsOf(entries: readonly SecurityEventOutboxEntry[]): string[] {
  return entries.map((entry) => entry.event.detail);
}

/** A privileged access port that accepts every request and says what it was asked. */
export function createFakePort(overrides: Partial<PrivilegedAccessPort> = {}): PrivilegedAccessPort & { created: NewToolRequest[] } {
  const created: NewToolRequest[] = [];
  const emptyPage = async (): Promise<ToolPage<never>> => ({ items: [], cursor: "c0" });
  return {
    created,
    async createRequest(request, _idempotencyKey) {
      created.push(request);
      return { toolRequestId: `tool-${created.length}` };
    },
    async readRequest() {
      throw { category: "not_found" };
    },
    listChangedAfter: emptyPage,
    async endElevation() {},
    listRefusedApprovalAttempts: emptyPage,
    ...overrides,
  };
}

// ---- Rows written straight into the store, for tests of what is derived from them ----

export function minutesAfterT0(minutes: number): string {
  return new Date(T0.getTime() + minutes * 60_000).toISOString();
}

let storedRowCounter = 0;

/** A request submitted at minute 0 unless the test says otherwise. */
export async function storeRequest(
  store: ElevationRecordStore,
  overrides: Partial<ElevationRequestRecord> = {},
): Promise<ElevationRequestRecord> {
  storedRowCounter += 1;
  const request: ElevationRequestRecord = {
    requestId: `10000000-0000-4000-8000-${String(storedRowCounter).padStart(12, "0")}`,
    requesterId: REQUESTER,
    role: LISTED_ROLE,
    scopesOpened: ["placeholder-scope-a"],
    levelsOpened: ["general", "sensitive"],
    reason: "Synthetic reason",
    requestedMinutes: 60,
    submittedAt: minutesAfterT0(0),
    ...overrides,
  };
  await store.appendRequest(request);
  return request;
}

/** A step recorded `atMinute` minutes after the start. */
export async function storeStep(
  store: ElevationRecordStore,
  requestId: string,
  step: ElevationStep | StoreOnlyStep,
  atMinute: number,
  extra: Partial<ElevationStepRecord> = {},
): Promise<ElevationStepRecord> {
  storedRowCounter += 1;
  const record: ElevationStepRecord = {
    stepId: `20000000-0000-4000-8000-${String(storedRowCounter).padStart(12, "0")}`,
    requestId,
    step,
    at: minutesAfterT0(atMinute),
    actorId: "hub-service",
    detailCode: null,
    ...extra,
  };
  await store.appendStep(record);
  return record;
}
