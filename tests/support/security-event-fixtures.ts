// Small builders for security events in tests. Values are synthetic. The events are not checked here:
// the builder test (security-event.test.ts) is the one that checks the grammar.
import type { SecurityEvent } from "../../packages/security-domain/src/ports";

/** Time zero of a test sequence. Minutes and seconds in a test count from here. */
export const SEQUENCE_START = new Date("2026-12-01T09:00:00.000Z");

export function timeAfter(minutes: number, seconds = 0): string {
  return new Date(SEQUENCE_START.getTime() + (minutes * 60 + seconds) * 1000).toISOString();
}

/** A valid event; a test changes the fields it is about. */
export function eventOf(changes: Partial<SecurityEvent> = {}): SecurityEvent {
  return {
    time: timeAfter(0),
    source: "srih-hub",
    type: "record.read",
    user: "synthetic-user-1",
    scope: "hub",
    sensitivity: "general",
    record: { table: "pack_item", id: "PACK-ITEM-001" },
    result: "allowed",
    detail: "action=read",
    ...changes,
  };
}

/** One event of each of the ten types, each with a detail the grammar allows (SC-001: ten of ten arrive). */
export function oneEventOfEachType(): SecurityEvent[] {
  const typesAndDetails: [SecurityEvent["type"], string, SecurityEvent["result"]][] = [
    ["signin", "action=signin", "allowed"],
    ["record.read", "action=read", "allowed"],
    ["record.change", "action=change", "allowed"],
    ["record.export", "rows=10", "allowed"],
    ["access.denied", "door=bff;requestId=req-1", "denied"],
    ["permission.change", "action=permission_change", "allowed"],
    ["admin.action", "adminRole=hub_administrator", "allowed"],
    ["privilege.elevated", "step=requested", "allowed"],
    ["ai.query", "permissionTest=passed", "allowed"],
    ["flow.failed", "flowId=flow-1", "failed"],
  ];
  return typesAndDetails.map(([type, detail, result], index) => eventOf({ type, detail, result, time: timeAfter(index) }));
}

/** An `access.denied` event for `user`, `minutes` and `seconds` after the start. */
export function denialOf(user: string, minutes: number, seconds = 0): SecurityEvent {
  return eventOf({
    type: "access.denied",
    result: "denied",
    user,
    time: timeAfter(minutes, seconds),
    detail: `door=bff;requestId=req-${minutes}-${seconds}`,
  });
}
