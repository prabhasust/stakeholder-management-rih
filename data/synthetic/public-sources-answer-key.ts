// The F-037 part of the answer key (FR-026, SYN-KEY-01, SYN-KEY-04, SYN-KEY-06): for every item and fault fixture of the
// SYS-013 and SYS-023 seeds, which backends hold it and what each connector test should see. Built from the plan
// before any item is built (SYN-KEY-01). It is read by tests only: no mock, connector, service or app imports it.
import type { ConnectorExpectation } from "./pack-additions-types";
import type { PlannedChange, PlannedConsultation, PlannedItem, PlannedPolicyItem, PlannedSubmission } from "./public-sources-plan";

export interface PublicSourcesAnswerKeyEntry {
  itemId: string;
  seededBackends: string[];
  expectedConnectorResults: ConnectorExpectation[];
}

export interface PublicSourcesAnswerKey {
  marker: "SIMULATED DATA";
  packVersion: string;
  entries: PublicSourcesAnswerKeyEntry[];
}

const FEEDS = "SYS-013";
const PORTAL = "SYS-023";
const RECORDS = "SYS-006";

const expectation = (test: string, expected: string): ConnectorExpectation => ({ test, expected });

/** Which people read returns the change, and when. */
function directoryReadResult(change: PlannedChange): string {
  if (change.servedFrom === "engine") return "Not served from the start (servedFrom engine): returned only after a scenario step plays it";
  if (change.feedMode !== "normal") return `Returned only while the feed mode is ${change.feedMode}; not returned in normal mode`;
  return `Returned for ${change.organisationName} by a people read from a position before ${change.offsetDays} days from T; not returned from a position after it`;
}

function changeExpectations(change: PlannedChange): ConnectorExpectation[] {
  const results = [expectation("T-DIR-01", directoryReadResult(change))];
  if (change.servedFrom === "engine") {
    results.push(expectation("T-ENG-01", `Played by a ${change.changeKind} step for ${change.workEmail}; returned from the step time, in the engine run only`));
    results.push(expectation("T-ENG-05", `Validates, plays and is recorded with exactly the identifier ${change.itemId}`));
  }
  if (change.feedMode === "person_not_in_hub") results.push(expectation("T-DIR-05", `Returned unchanged in mode person_not_in_hub: ${change.personId} is in no records seed`));
  if (change.feedMode === "contradicts_confirmed_record") {
    results.push(expectation("T-DIR-06", `Returned unchanged in mode contradicts_confirmed_record: title ${change.positionTitle} differs from the verified record of ${change.personId}`));
  }
  if (change.changeKind === "role_change") results.push(expectation("T-DIR-02", `Change kind role_change, position title ${change.positionTitle}`));
  if (change.changeKind === "departure") results.push(expectation("T-DIR-04", "Departure returned as it is, with an empty position title"));
  if (change.changeKind === "acting_start" || change.changeKind === "acting_end") {
    results.push(expectation("T-DIR-04", `${change.changeKind} of ${change.personId} returned in time order with the other half of the acting pair`));
  }
  return results;
}

function policyExpectations(item: PlannedPolicyItem): ConnectorExpectation[] {
  return [expectation("T-POL-01", `Returned by a policy read from a position before ${item.offsetDays} days from T; not returned from a position after it`)];
}

function consultationExpectations(consultation: PlannedConsultation): ConnectorExpectation[] {
  const isEngine = consultation.servedFrom === "engine";
  const isOpenAtT = !isEngine && consultation.closesOffsetDays > 0;
  const closes = isEngine ? "from the scenario step" : `T plus ${consultation.closesOffsetDays} days`;
  const results = [
    expectation("T-CNS-01", `closesAt ${closes}; returned by an open read at T: ${isOpenAtT ? "yes" : "no"}`),
    expectation("T-CNS-02", `Returned in the policy-items read from opensAt (${consultation.offsetDays} days from T) as itemKind consultation with the same itemId`),
  ];
  if (isEngine) results.push(expectation("T-ENG-02", `Appears from the policy.publish step time with the step's closesAt, and leaves the open list after it`));
  return results;
}

function submissionExpectations(submission: PlannedSubmission): ConnectorExpectation[] {
  if (!submission.receipt) {
    return [
      expectation("T-RCP-01", `No receipt until the user-action step lodges it against ${submission.consultationItemId}; then status received`),
      expectation("T-ENG-03", `Played as the mapped seeded user; CON-16 reads the receipt with the run's grant`),
    ];
  }
  return [expectation("T-RCP-01", `Receipt ${submission.receipt.receiptId}, status ${submission.receipt.status}, consultation ${submission.consultationItemId}`)];
}

function entryOf(item: PlannedItem): PublicSourcesAnswerKeyEntry {
  if (item.kind === "directory-change") {
    return { itemId: item.itemId, seededBackends: item.isInRecordsSeed ? [FEEDS, RECORDS] : [FEEDS], expectedConnectorResults: changeExpectations(item) };
  }
  if (item.kind === "policy-item") return { itemId: item.itemId, seededBackends: [FEEDS], expectedConnectorResults: policyExpectations(item) };
  if (item.kind === "consultation") return { itemId: item.itemId, seededBackends: [FEEDS], expectedConnectorResults: consultationExpectations(item) };
  return { itemId: item.itemId, seededBackends: [PORTAL], expectedConnectorResults: submissionExpectations(item) };
}

/** The four fault fixtures, two for each seed (SIM-MCK-05). They are never served as items. */
function faultFixtureEntries(): PublicSourcesAnswerKeyEntry[] {
  return [
    { itemId: "FAULT-SYS-013-DUPLICATE", seededBackends: [FEEDS], expectedConnectorResults: [
      expectation("T-FLT-02", "In duplicate mode PACK-ITEM-710001 is sent twice on the people read and PACK-ITEM-730001 on the other two reads; each is returned once and listed in report.duplicates"),
    ] },
    { itemId: "FAULT-SYS-013-MALFORMED", seededBackends: [FEEDS], expectedConnectorResults: [
      expectation("T-FLT-03", "In bad_data mode this element is rejected as bad_data at position 1 (or the last); the other items are returned"),
    ] },
    { itemId: "FAULT-SYS-023-DUPLICATE", seededBackends: [PORTAL], expectedConnectorResults: [
      expectation("T-FLT-02", "In duplicate mode the lodging copies PACK-ITEM-740001 and is delivered twice; one submission is added"),
      expectation("T-FLT-06", "A receipt read in duplicate mode answers once"),
    ] },
    { itemId: "FAULT-SYS-023-MALFORMED", seededBackends: [PORTAL], expectedConnectorResults: [
      expectation("T-FLT-03", "In bad_data mode the reply is this unfinished JSON text and is rejected as bad_data with no receipt"),
    ] },
  ];
}

/** Builds the whole key: one entry per planned item, then the fault fixtures. */
export function createPublicSourcesAnswerKey(packVersion: string, items: readonly PlannedItem[]): PublicSourcesAnswerKey {
  return { marker: "SIMULATED DATA", packVersion, entries: [...items.map(entryOf), ...faultFixtureEntries()] };
}
