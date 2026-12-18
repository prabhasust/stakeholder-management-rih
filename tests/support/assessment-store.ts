// Test support for F-025's change to the record store (CR-F025-02): the fields of a new assessment. The stakeholder is
// a person from the pack's records seed, and the hub user who assesses is one of the seeded hub users, so no test
// hand-writes a business record that the pack holds. Values here are test inputs, never expected results.
import type { RecordFields } from "../../connectors/record-store/port";
import { seededExternalPerson, twoHubUsers } from "./register-store-harness";

export const [ASSESSOR, OTHER_ASSESSOR] = twoHubUsers();
export const ASSESSED_ON = "2026-12-08T01:00:00.000Z";

/** The seeded person every business persona of the network scope can read; assessments of it take its scope and level. */
export function assessedPersonId(): string {
  return seededExternalPerson().mockSeedForm.contactid as string;
}

/** A new assessment's fields. `stakeholder` is the `<table>:<id>` text the register tables use for a stakeholder. */
export function newAssessmentFields(overrides: RecordFields = {}, stakeholderId: string = assessedPersonId()): RecordFields {
  return {
    stakeholder: `person:${stakeholderId}`, statusRating: "steady", sentiment: "neutral",
    power: 3, proximity: 3, interest: 3, urgency: 3, comment: "Synthetic contract-test assessment.",
    assessedBy: ASSESSOR, assessedOn: ASSESSED_ON, ...overrides,
  };
}
