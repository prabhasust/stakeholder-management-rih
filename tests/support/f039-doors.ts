// F-039: the operations of contracts/f039-bff.openapi.yaml whose door no task has built yet. T001 registered all five and each
// answers 501; the door inventory (tests/system/door-inventory.test.ts) lets exactly these through. T036 removed the four
// Dynamics ids and T048 removed callAppAction, so the list is now empty and only the guard remains.
// tests/system/f039-door-list.test.ts fails if a door that answers something other than 501 is listed.
export const F039_CONTRACT = "specs/039-dynamics-365-power-apps/contracts/f039-bff.openapi.yaml";

export const F039_DOORS_NOT_BUILT: readonly string[] = [];

/**
 * The four Dynamics operations, once built (T036). While OI-01 is open they answer 503 on purpose (fail-closed,
 * DEC-F039-F042-FAIL-CLOSED): no data class and no Australian location is recorded for SYS-015, so the connector is off.
 * The door inventory reports 503 as "unavailable with no fault set"; it lets these ids through, and only these.
 */
export const F039_DYNAMICS_DOORS_FAIL_CLOSED: readonly string[] = [
  "listDynamicsAccounts",
  "readDynamicsAccount",
  "listDynamicsContacts",
  "readDynamicsContact",
];
