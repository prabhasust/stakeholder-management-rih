// Test-only in-memory adapters for the three stores (FR-008, FR-012, NFR-DAT-02).
// They keep the same promises as the Dataverse adapters will: the audit store only adds,
// the outbox changes four columns, the cursor store changes two. Rows are copied in and out,
// so a caller holding a row can never change what is stored.
import type {
  CursorUpdate,
  DeliveryUpdate,
  ElevationRecordStore,
  ElevationRequestRecord,
  ElevationStepRecord,
  PamFeed,
  ReadCursor,
  ReadCursorStore,
  SecurityEvent,
  SecurityEventOutbox,
  SecurityEventOutboxEntry,
} from "../../packages/security-domain/src/ports";

const DELIVERY_COLUMNS = ["status", "attempts", "nextAttemptAt", "lastErrorCategory"];
const CURSOR_COLUMNS = ["cursor", "updatedAt"];

function copyOf<T>(row: T): T {
  return structuredClone(row);
}

/** Refuses an update that names a column outside the allowed list, before anything is changed. */
function refuseOtherColumns(update: object, allowed: readonly string[], table: string): void {
  for (const column of Object.keys(update)) {
    if (!allowed.includes(column)) throw new Error(`${table}: ${column} cannot be updated`);
  }
}

/** The audit store: no update and no delete exist on it, so none can be called. */
export function createInMemoryElevationRecordStore(initial: { requests: readonly ElevationRequestRecord[]; steps: readonly ElevationStepRecord[] } = { requests: [], steps: [] }): ElevationRecordStore {
  // F-034 CR-08: a start in simulated mode begins with the pack's requests, so the store is filled before anyone can ask it.
  const requests = new Map<string, ElevationRequestRecord>(initial.requests.map((row) => [row.requestId, copyOf(row)]));
  const steps: ElevationStepRecord[] = initial.steps.map(copyOf);

  return {
    async appendRequest(record) {
      if (requests.has(record.requestId)) throw new Error("This request is already stored");
      requests.set(record.requestId, copyOf(record));
    },

    async appendStep(record) {
      if (!requests.has(record.requestId)) throw new Error("A step needs a stored request");
      if (steps.some((row) => row.stepId === record.stepId)) throw new Error("This step is already stored");
      steps.push(copyOf(record));
    },

    async readRequest(requestId) {
      const row = requests.get(requestId);
      return row === undefined ? undefined : copyOf(row);
    },

    async readSteps(requestId) {
      return steps.filter((row) => row.requestId === requestId).map(copyOf);
    },

    async listRequests() {
      return [...requests.values()].map(copyOf);
    },
  };
}

/** The outbox: the event and its key are fixed once inserted; only the delivery columns change. */
export function createInMemorySecurityEventOutbox(): SecurityEventOutbox {
  const entries = new Map<string, SecurityEventOutboxEntry>();

  return {
    async insert(eventKey: string, event: SecurityEvent, firstAttemptAt: string) {
      if (entries.has(eventKey)) return "duplicate";
      entries.set(eventKey, {
        eventKey,
        event: copyOf(event),
        status: "pending",
        attempts: 0,
        nextAttemptAt: firstAttemptAt,
        lastErrorCategory: null,
      });
      return "inserted";
    },

    async listDue(now: Date) {
      return [...entries.values()]
        .filter((entry) => entry.status === "pending" && new Date(entry.nextAttemptAt) <= now)
        .map(copyOf);
    },

    async recordDelivery(eventKey: string, update: DeliveryUpdate) {
      refuseOtherColumns(update, DELIVERY_COLUMNS, "outbox");
      const entry = entries.get(eventKey);
      if (entry === undefined) throw new Error("outbox: no entry with this key");
      Object.assign(entry, update);
    },
  };
}

/** The cursor store: one row per feed; the tool's string is kept exactly as given. */
export function createInMemoryReadCursorStore(): ReadCursorStore {
  const rows = new Map<PamFeed, ReadCursor>();

  return {
    async read(feed: PamFeed) {
      const row = rows.get(feed);
      return row === undefined ? undefined : copyOf(row);
    },

    async save(feed: PamFeed, update: CursorUpdate) {
      refuseOtherColumns(update, CURSOR_COLUMNS, "cursor");
      rows.set(feed, { feed, cursor: update.cursor, updatedAt: update.updatedAt });
    },
  };
}
