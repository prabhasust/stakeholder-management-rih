// The six fault fixtures, two for each mock: one duplicate and one malformed item (FR-036, SYN-CHK-19).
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

/** Returns the six fixtures, ordered by mock. */
export function createFaultFixtures(staff: readonly StaffAccount[], fixedSeed: string): FaultFixture[] {
  const userId = directoryIdOf(staff, FIXTURE_USER_PERSON_ID);
  const makeEvent = createEventFactory(fixedSeed);
  const validEvent = makeEvent({
    type: "record.read", user: userId, recordItemId: FIXTURE_OBJECT_ITEM_ID, detail: "action=read",
  });
  const validAuditRecord = {
    id: "AUDIT-FAULT-001",
    auditLogRecordType: "SimulatedAuditRecord",
    operation: "FileAccessed",
    service: "SharePoint",
    userId,
    objectId: FIXTURE_OBJECT_ITEM_ID,
    auditData: {},
  };
  const validPamRequest = {
    user: userId,
    role: "placeholder-support-role-a",
    reason: "SIMULATED DATA: fault fixture request",
    minutes: 60,
  };

  return [
    // SYS-010: a record the mock returns twice in one page, and one that breaks the declared record shape.
    { fixtureId: "FAULT-SYS-010-DUP", mock: "sys-010", kind: "duplicate", payload: { record: validAuditRecord, dateOffset: -5 } },
    {
      fixtureId: "FAULT-SYS-010-BAD",
      mock: "sys-010",
      kind: "malformed",
      payload: { record: { ...validAuditRecord, id: "AUDIT-FAULT-002", operation: "NotADeclaredOperation", userId: undefined }, dateOffset: -5 },
    },
    // SYS-011: an event sent twice under one key, and an event with a field the format does not declare.
    { fixtureId: "FAULT-SYS-011-DUP", mock: "sys-011", kind: "duplicate", payload: { idempotencyKey: "SIM-FAULT-KEY-001", events: [validEvent, validEvent] } },
    { fixtureId: "FAULT-SYS-011-BAD", mock: "sys-011", kind: "malformed", payload: { events: [{ ...validEvent, undeclaredField: "simulated" }] } },
    // SYS-012: the same request created twice with one key, and a request whose minutes is not a whole number.
    { fixtureId: "FAULT-SYS-012-DUP", mock: "sys-012", kind: "duplicate", payload: { idempotencyKey: "SIM-FAULT-KEY-002", requests: [validPamRequest, validPamRequest] } },
    { fixtureId: "FAULT-SYS-012-BAD", mock: "sys-012", kind: "malformed", payload: { request: { ...validPamRequest, minutes: "sixty" } } },
  ];
}
