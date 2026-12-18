// The eight fault fixtures listed in one place, two for each of four mocks: one duplicate and one malformed item (FR-036, SYN-CHK-19).
// Identifiers are the ones in mock-specifications.md. They are served only in duplicate and bad-data modes,
// so they are kept out of the seed, the inputs and every volume count.
import { createEventFactory } from "./security-event-inputs";
import type { FaultFixture, StaffAccount } from "./pack-additions-types";

const FIXTURE_USER_PERSON_ID = "STAFF-ENGAGER-01";
const FIXTURE_OBJECT_ITEM_ID = "PACK-ITEM-001";

function directoryIdOf(staff: readonly StaffAccount[], personId: string): string {
  const account = staff.find((candidate) => candidate.personId === personId);
  if (!account) throw new Error(`No staff account ${personId}`);
  return account.directoryId;
}

/** Returns the eight fixtures, ordered by mock. */
export function createFaultFixtures(staff: readonly StaffAccount[], fixedSeed: string): FaultFixture[] {
  const userId = directoryIdOf(staff, FIXTURE_USER_PERSON_ID);
  const makeEvent = createEventFactory(fixedSeed);
  const validEvent = makeEvent({
    type: "record.read", user: userId, recordItemId: FIXTURE_OBJECT_ITEM_ID, detail: "action=read",
  });
  const validPamRequest = {
    user: userId,
    role: "placeholder-support-role-a",
    reason: "SIMULATED DATA: fault fixture request",
    minutes: 60,
  };

  return [
    // SYS-010 is a seeded system, so the pack's routing rule R9 puts its two fixtures inside its seed records under the
    // names every seeded system uses. They are listed here so all are counted in one place; the records are in the seed.
    { fixtureId: "FAULT-SYS-010-DUPLICATE", mock: "sys-010", kind: "duplicate", payload: { heldIn: "data/synthetic/seeds/sys-010.json" } },
    { fixtureId: "FAULT-SYS-010-MALFORMED", mock: "sys-010", kind: "malformed", payload: { heldIn: "data/synthetic/seeds/sys-010.json" } },
    // SYS-011: an event sent twice under one key, and an event with a field the format does not declare.
    { fixtureId: "FAULT-SYS-011-DUP", mock: "sys-011", kind: "duplicate", payload: { idempotencyKey: "SIM-FAULT-KEY-001", events: [validEvent, validEvent] } },
    { fixtureId: "FAULT-SYS-011-BAD", mock: "sys-011", kind: "malformed", payload: { events: [{ ...validEvent, undeclaredField: "simulated" }] } },
    // SYS-012: the same request created twice with one key, and a request whose minutes is not a whole number.
    { fixtureId: "FAULT-SYS-012-DUP", mock: "sys-012", kind: "duplicate", payload: { idempotencyKey: "SIM-FAULT-KEY-002", requests: [validPamRequest, validPamRequest] } },
    { fixtureId: "FAULT-SYS-012-BAD", mock: "sys-012", kind: "malformed", payload: { request: { ...validPamRequest, minutes: "sixty" } } },
    // SYS-020 (F-040) is a seeded system, so its two records are in its seed, as SYS-010's are.
    { fixtureId: "FAULT-SYS-020-DUPLICATE", mock: "sys-020", kind: "duplicate", payload: { heldIn: "data/synthetic/seeds/sys-020.json" } },
    { fixtureId: "FAULT-SYS-020-MALFORMED", mock: "sys-020", kind: "malformed", payload: { heldIn: "data/synthetic/seeds/sys-020.json" } },
  ];
}
