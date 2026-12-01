// Stand-ins for the F-008 audit log and for CON-13 (support alerts to SYS-011). TEST CODE ONLY (D-Q7).
import { randomUUID } from "node:crypto";
import type { AuditLog, AuditRecordInput } from "../../services/background/src/domain/ports/audit-log";
import type { AlertDelivery, AlertDeliveryResult, SupportAlert } from "../../services/background/src/domain/ports/support-alert-sink";

export interface StoredAuditRecord extends AuditRecordInput {
  auditRecordId: string;
  occurredAt: string;
}

export interface AuditLogDouble extends AuditLog {
  setDown(down: boolean): void;
  readonly records: StoredAuditRecord[];
}

export function createAuditLogDouble(): AuditLogDouble {
  const records: StoredAuditRecord[] = [];
  let down = false;
  return {
    records,
    setDown(value) {
      down = value;
    },
    isAvailable: () => !down,
    async write(record) {
      if (down) throw new Error("Audit log is unavailable");
      const auditRecordId = randomUUID();
      records.push({ ...record, auditRecordId, occurredAt: new Date().toISOString() });
      return { auditRecordId };
    },
  };
}

export interface Con13Double extends AlertDelivery {
  setDown(down: boolean): void;
  /** Alerts accepted, one per alertId. */
  readonly received: SupportAlert[];
  /** Every delivery attempt, including refused and repeated ones. */
  readonly calls: SupportAlert[];
}

/** `systemAcceptsGeneral` stands for whether SYS-011 lists `general` in the catalogue in use (OI-01, TS-09). */
export function createCon13Double(options: { systemAcceptsGeneral: boolean }): Con13Double {
  const received: SupportAlert[] = [];
  const calls: SupportAlert[] = [];
  let down = false;
  return {
    received,
    calls,
    setDown(value) {
      down = value;
    },
    async deliver(alert): Promise<AlertDeliveryResult> {
      calls.push({ ...alert });
      if (down) return { status: "unavailable" };
      if (!options.systemAcceptsGeneral) return { status: "refused" };
      // A second delivery of an alertId already held is acknowledged and not stored again.
      if (!received.some((held) => held.alertId === alert.alertId)) received.push({ ...alert });
      return { status: "accepted" };
    },
  };
}
