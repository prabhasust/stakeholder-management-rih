// Access-change and late pick-up events (FR-011, FR-025; data-model §5 and §6; PI-01, PI-02).
// Both go through F-008's enqueueSecurityEvent, whose builder refuses any field or detail key outside its fixed lists,
// so an event built wrongly fails loudly instead of leaving the hub. Events carry ids only: never a name, an email
// address or a token (NFR-SEC-L01).
//
// More than one replica (data-model §5, decision of 2026-12-04): F-008's outbox stores a repeated eventKey once. The key
// holds the read slot, so replicas that see a change in the same slot write one entry, and replicas that see it in
// different slots write at most one each. Never none.
import { enqueueSecurityEvent } from "../../../../packages/security-domain/src/events/outbox";
import type { Clock, SecurityEventOutbox } from "../../../../packages/security-domain/src/ports";
import type { SharedErrorCategory } from "../../../../connectors/shared/types";
import type { AccessChange } from "./membership-record";

/** Why the pick-up is late: the last failure's category, or `stopped` when no run has failed since the last success. */
export type LatePickupCause = SharedErrorCategory | "stopped";

export interface AccessChangeEvents {
  /** One permission.change per change (data-model §5). */
  recordChanges(changes: readonly AccessChange[], readSlot: Date): Promise<void>;
  /** One flow.failed per last-success slot (data-model §6). */
  recordLatePickup(outage: { lastSuccessSlot: Date; category: LatePickupCause }): Promise<void>;
}

const FLOW_ID = "directory-pickup";
// The pick-up acts as the service, not as a person, so its flow.failed names the flow as its user (PI-02).
const PICKUP_USER = "srih-directory-pickup";

/** The `action` detail value: the change kind, and the group for a group change. */
function actionOf(change: AccessChange): string {
  return change.groupId === undefined ? change.kind : `${change.kind}:${change.groupId}`;
}

/** An instant as `yyyyMMddTHHmmssZ`: the outage id every replica that succeeded in the same slot shares. */
function outageIdOf(slot: Date): string {
  return slot.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

export function createAccessChangeEvents(deps: { outbox: SecurityEventOutbox; clock: Clock }): AccessChangeEvents {
  const { outbox, clock } = deps;

  return {
    async recordChanges(changes, readSlot) {
      for (const change of changes) {
        const eventKey = `permission.change:${change.directoryObjectId}:${change.kind}:${change.groupId ?? "account"}:${readSlot.toISOString()}`;
        await enqueueSecurityEvent(outbox, clock, eventKey, {
          time: change.observedAt.toISOString(),
          source: "srih-hub",
          type: "permission.change",
          user: change.directoryObjectId,
          scope: "hub",
          sensitivity: "general",
          record: { table: "directory_membership", id: change.directoryObjectId },
          result: "allowed",
          detail: `flowId=${FLOW_ID};action=${actionOf(change)}`,
        });
      }
    },

    async recordLatePickup({ lastSuccessSlot, category }) {
      const outageId = outageIdOf(lastSuccessSlot);
      await enqueueSecurityEvent(outbox, clock, `flow.failed:${FLOW_ID}:${outageId}`, {
        time: clock.now().toISOString(),
        source: "srih-hub",
        type: "flow.failed",
        user: PICKUP_USER,
        scope: "hub",
        sensitivity: "general",
        record: { table: "directory_pickup", id: outageId },
        result: "failed",
        detail: `flowId=${FLOW_ID};step=read_members;refusal=${category}`,
      });
    },
  };
}
