// The security event outbox in Dataverse, through CON-08 (T106; FR-012, NFR-INT-03, NFR-DAT-02).
// Working state, not an audit record: the event and its key are fixed once written; only the four delivery
// columns change, and nothing is deleted. The store refuses a change of any other column as well (RS-14).
import type { StoredRecord } from "../../../../connectors/record-store/port";
import type {
  DeliveryUpdate,
  ErrorCategory,
  SecurityEvent,
  SecurityEventOutbox,
  SecurityEventOutboxEntry,
} from "../../../../packages/security-domain/src/ports";
import { createdOrAlreadyThere, findOne, listAll, refuseOtherColumns, unwrap, type DataverseAdapterDependencies } from "./dataverse-store-call";

const DELIVERY_COLUMNS = ["status", "attempts", "nextAttemptAt", "lastErrorCategory"];
const FIELDS = ["eventKey", "event", "status", "attempts", "nextAttemptAt", "lastErrorCategory"];

function entryFromRow(row: StoredRecord): SecurityEventOutboxEntry {
  return {
    eventKey: row.eventKey as string,
    event: JSON.parse(row.event as string) as SecurityEvent,
    status: row.status as SecurityEventOutboxEntry["status"],
    attempts: row.attempts as number,
    nextAttemptAt: row.nextAttemptAt as string,
    lastErrorCategory: (row.lastErrorCategory as ErrorCategory | null | undefined) ?? null,
  };
}

export function createDataverseSecurityEventOutbox(deps: DataverseAdapterDependencies): SecurityEventOutbox {
  return {
    async insert(eventKey, event, firstAttemptAt) {
      // Looking first saves a write in the usual case. Two writers can both look before either writes, so the
      // store's alternate key on `eventKey` decides: its refusal of the second create means "already written".
      if (await findOne(deps, "security-event-outbox", { eventKey }, FIELDS)) return "duplicate";
      const created = createdOrAlreadyThere(await deps.port.createRecord(deps.callContext(), "security-event-outbox", {
        eventKey, event: JSON.stringify(event), status: "pending", attempts: 0, nextAttemptAt: firstAttemptAt,
      }));
      return created ? "inserted" : "duplicate";
    },

    async listDue(now) {
      // The store returns rows in the order they were saved, which is the oldest insert first.
      const pending = await listAll(deps, "security-event-outbox", { status: "pending" }, FIELDS);
      return pending.map(entryFromRow).filter((entry) => new Date(entry.nextAttemptAt) <= now);
    },

    async recordDelivery(eventKey, update: DeliveryUpdate) {
      refuseOtherColumns(update, DELIVERY_COLUMNS, "outbox");
      const row = await findOne(deps, "security-event-outbox", { eventKey }, FIELDS);
      if (row === undefined) throw new Error("outbox: no entry with this key");
      unwrap(await deps.port.updateRecord(deps.callContext(), "security-event-outbox", row.id, row.version, { ...update }));
    },
  };
}
