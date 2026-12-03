// The F-008 part of the answer key (FR-035, SYN-KEY-06): what each test that uses a SYS-010 item, a security event input
// or an elevation input should see. The key is read by tests only: the hub never loads it (SYN-KEY-04).
import { MOCK_READONLY_PERSONA, MOCK_TEST_PERSONA } from "./audit-items";
import type { ConnectorAnswerKeyEntry, ElevationScenarioInput, SecurityEventInput } from "./pack-additions-types";
import type { PackItem } from "./types";

function describeViewers(item: PackItem): string {
  const refused = item.permittedViewers.includes(MOCK_TEST_PERSONA) ? MOCK_READONLY_PERSONA : MOCK_TEST_PERSONA;
  return `Returned to ${item.permittedViewers.join(" and ")}; not returned to ${refused}`;
}

function auditEntry(item: PackItem): ConnectorAnswerKeyEntry {
  const audit = item.audit as NonNullable<PackItem["audit"]>;
  return {
    itemId: item.itemId,
    seededBackends: ["SYS-010"],
    expectedConnectorResults: [
      { test: "US3-1 read audit events", expected: `Taken once as ${audit.operation} on ${audit.objectItemId}, scope ${item.scope}, sensitivity ${item.sensitivity}` },
      ...(item.accessPlant ? [{ test: "US3-5 access plant", expected: describeViewers(item) }] : []),
    ],
  };
}

function labelEntry(item: PackItem): ConnectorAnswerKeyEntry {
  const label = item.documentLabel as NonNullable<PackItem["documentLabel"]>;
  return {
    itemId: item.itemId,
    seededBackends: ["SYS-010"],
    expectedConnectorResults: [
      { test: "US3-3 read the labels of a document", expected: `Drive ${label.driveId}, item ${label.itemIdInDrive}, sensitivity ${item.sensitivity}` },
      ...(item.accessPlant ? [{ test: "US3-7 access plant", expected: describeViewers(item) }] : []),
    ],
  };
}

/** The entries for the SYS-010 pack items (ordinary events and labels, and the CON-12 access plants). */
export function createSys010AnswerKeyEntries(items: readonly PackItem[]): ConnectorAnswerKeyEntry[] {
  return items.flatMap((item) => {
    if (item.kind === "audit-event") return [auditEntry(item)];
    if (item.kind === "document-labels") return [labelEntry(item)];
    return [];
  });
}

/** The entries for the inputs of the monitoring and privileged access mocks, which have no seed. */
export function createInputAnswerKeyEntries(
  securityInputs: readonly SecurityEventInput[],
  elevationInputs: readonly ElevationScenarioInput[],
): ConnectorAnswerKeyEntry[] {
  const securityEntries = securityInputs.map((input): ConnectorAnswerKeyEntry => ({
    itemId: input.inputId,
    seededBackends: [],
    expectedConnectorResults: [{
      test: `${input.userStory} alert rules`,
      expected: `Alerts raised: ${input.expectedAlerts.length > 0 ? input.expectedAlerts.join(", ") : "none"}`,
    }],
  }));
  const elevationEntries = elevationInputs.map((input): ConnectorAnswerKeyEntry => ({
    itemId: input.inputId,
    seededBackends: [],
    expectedConnectorResults: [{
      test: `${input.userStory} elevation outcome`,
      expected: [
        `Outcome ${input.expectedOutcome}`,
        ...(input.expectedRefusalCode ? [`refusal ${input.expectedRefusalCode}`] : []),
        `steps ${input.expectedSteps.join(", ")}`,
      ].join("; "),
    }],
  }));
  return [...securityEntries, ...elevationEntries];
}
