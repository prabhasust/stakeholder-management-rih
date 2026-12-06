// The answer key's Outlook part (F-017, FR-037, data-model §9): one entry for each record of the mail seed (sys-002)
// and the calendar seed (sys-021), naming the backend, the owner and what each connector test should see, plus one
// summary entry with the calendar opt-in counts (FR-035). The F-007 pattern: built from the derived seeds, merged by
// `addOutlookAnswerKey` in generate-pack.ts. Tests read the key; the hub and the mocks never do (SYN-KEY-04, T-KEY-02).
import { CALENDAR_TARGET, MAIL_TARGET } from "./mail-calendar-forms";
import type { MockSeed } from "./seed-access";

/** What a connector test should see for one Outlook record (data-model §9). */
export type OutlookExpectation =
  | "returned" | "not_found" | "skipped" | "not_read" | "bad_data" | "returned_once" | "canary_owner_only" | "returned_unchanged_not_acted_on";

export interface OutlookConnectorTest {
  testId: string;
  personaId: string;
  expected: OutlookExpectation;
}

export interface OutlookAnswerKeyEntry {
  itemId: string;
  scope: string;
  sensitivity: string;
  seededBackends: string[];
  ownerUserId: string;
  connectorTests: OutlookConnectorTest[];
  /** Fault fixtures only: the fault the record stands for. */
  fault?: string;
}

export interface OutlookOptInSummary {
  itemId: string;
  seededBackends: string[];
  calendarOptIn: { optedIn: number; notOptedIn: number };
}

interface OutlookRecord {
  itemId: string;
  ownerUserId?: string;
  responsiblePersonId: string;
  scope: string;
  sensitivity: string;
  plant?: { kind: string; hiddenFromUserId?: string };
  mockSeedForm: Record<string, unknown>;
}

/** The summary entry's id: not a pack item, so no other key reader takes it for one. */
export const OPT_IN_SUMMARY_ID = "OUTLOOK-CALENDAR-OPT-IN";
const PRIVACY_MARKINGS = new Set(["private", "confidential", "personal"]);

/** The tests every record of either seed has: the owner's read, a plant's non-owner, a canary. */
function commonTests(record: OutlookRecord, ownerTest: OutlookConnectorTest): OutlookConnectorTest[] {
  const owner = ownerTest.personaId;
  const tests = [ownerTest];
  if (record.plant?.kind === "access-plant") {
    tests.push({ testId: "T-ACC-04", personaId: owner, expected: ownerTest.expected === "skipped" ? "skipped" : "returned" });
    if (record.plant.hiddenFromUserId) tests.push({ testId: "T-ACC-04", personaId: record.plant.hiddenFromUserId, expected: "not_found" });
  }
  if (record.plant?.kind === "canary") tests.push({ testId: "T-CAN-01", personaId: owner, expected: "canary_owner_only" });
  return tests;
}

function mailTests(record: OutlookRecord, owner: string): OutlookConnectorTest[] {
  const tests = commonTests(record, { testId: "T-ACC-01", personaId: owner, expected: "returned" });
  if (record.plant?.kind === "injection-trap") tests.push({ testId: "T-INJ-01", personaId: owner, expected: "returned_unchanged_not_acted_on" });
  // An attached item or a link is listed, never read (Q6).
  const attachments = (record.mockSeedForm.attachments ?? []) as Array<{ kind: string }>;
  if (attachments.some((attachment) => attachment.kind !== "file")) tests.push({ testId: "T-ATT-02", personaId: owner, expected: "not_read" });
  return tests;
}

function calendarTests(record: OutlookRecord, owner: string): OutlookConnectorTest[] {
  // A privacy-marked event gives nothing through any route, not even to its owner (FR-008).
  const marked = PRIVACY_MARKINGS.has(String(record.mockSeedForm.privacyMarking));
  return commonTests(record, marked
    ? { testId: "T-PRV-01", personaId: owner, expected: "skipped" }
    : { testId: "T-ACC-03", personaId: owner, expected: "returned" });
}

function fixtureTests(fault: string, owner: string): OutlookConnectorTest[] {
  return fault === "duplicate"
    ? [{ testId: "T-FLT-05", personaId: owner, expected: "returned_once" }]
    : [{ testId: "T-FLT-04", personaId: owner, expected: "bad_data" }];
}

/** One entry for each record of an Outlook seed. */
export function outlookAnswerKeyEntries(seed: Pick<MockSeed, "records" | "targetSysId">): OutlookAnswerKeyEntry[] {
  const backend = seed.targetSysId === MAIL_TARGET ? MAIL_TARGET : CALENDAR_TARGET;
  return (seed.records as unknown as OutlookRecord[]).map((record) => {
    // A malformed fixture has no mailbox; its responsible persona stands in as the one the test acts as.
    const owner = record.ownerUserId ?? record.responsiblePersonId;
    const fault = typeof record.mockSeedForm.faultFixtureId === "string" ? String(record.mockSeedForm.fault) : undefined;
    const connectorTests = fault
      ? fixtureTests(fault, owner)
      : backend === MAIL_TARGET ? mailTests(record, owner) : calendarTests(record, owner);
    return {
      itemId: record.itemId,
      scope: record.scope,
      sensitivity: record.sensitivity,
      seededBackends: [backend],
      ownerUserId: owner,
      connectorTests,
      ...(fault ? { fault } : {}),
    };
  });
}

/** The calendar opt-in summary (FR-035): engagers marked opted in, and not, in the seeded users file. */
export function outlookOptInSummary(users: ReadonlyArray<{ personaKey: string; calendarOptIn?: boolean }>): OutlookOptInSummary {
  const engagers = users.filter((user) => user.personaKey === "engager");
  return {
    itemId: OPT_IN_SUMMARY_ID,
    seededBackends: [CALENDAR_TARGET],
    calendarOptIn: {
      optedIn: engagers.filter((user) => user.calendarOptIn === true).length,
      notOptedIn: engagers.filter((user) => user.calendarOptIn === false).length,
    },
  };
}
