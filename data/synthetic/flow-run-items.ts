// Content type 26 (flow-run): the Power Automate runs the flows mock is seeded with (F-012, FR-017).
// Structured fields only: nothing here is written text, so no AI writing is involved (spec P-02).
import type { PackItem } from "./types";

export const FLOW_SCOPE = "flows:general";
export const FLOWS_SERVICE_PERSONA = "MOCK-BACKGROUND-SERVICE-PERSONA";

/** The two synthetic flows and their trigger names, as the copied interface names them. */
export const FLOW_DEFINITIONS = [
  { flowName: "synthetic-reminder-flow", manualTriggerName: "manual", recurrenceTriggerName: "Recurrence" },
  { flowName: "synthetic-digest-flow", manualTriggerName: "manual", recurrenceTriggerName: "Recurrence" },
] as const;

interface FlowRunSketch {
  flowName: string;
  status: "Succeeded" | "Failed";
  triggerName: "manual" | "Recurrence";
  startOffsetMinutes: number;
  attemptCount?: number;
  accessPlant?: true;
}

// Four succeeded, one succeeded on a second attempt (005), one failed (006). Offsets are minutes before T.
const FLOW_RUNS: readonly FlowRunSketch[] = [
  { flowName: "synthetic-reminder-flow", status: "Succeeded", triggerName: "manual", startOffsetMinutes: -300 },
  { flowName: "synthetic-reminder-flow", status: "Succeeded", triggerName: "Recurrence", startOffsetMinutes: -240 },
  { flowName: "synthetic-reminder-flow", status: "Succeeded", triggerName: "manual", startOffsetMinutes: -180 },
  { flowName: "synthetic-digest-flow", status: "Succeeded", triggerName: "Recurrence", startOffsetMinutes: -120, accessPlant: true },
  { flowName: "synthetic-digest-flow", status: "Succeeded", triggerName: "manual", startOffsetMinutes: -90, attemptCount: 2 },
  { flowName: "synthetic-digest-flow", status: "Failed", triggerName: "Recurrence", startOffsetMinutes: -60 },
];

/** Builds the pack's six flow-run items. */
export function createFlowRunItems(): PackItem[] {
  return FLOW_RUNS.map((sketch, index) => {
    const number = String(index + 1).padStart(3, "0");
    const form = (): Record<string, unknown> => ({
      flowName: sketch.flowName,
      name: `synthetic-run-${number}`,
      status: sketch.status,
      triggerName: sketch.triggerName,
      clientTrackingId: `${sketch.flowName}:seed-${number}`,
      ...(sketch.attemptCount === undefined ? {} : { attemptCount: sketch.attemptCount }),
    });
    return {
      itemId: `FLOW-RUN-${number}`,
      kind: "flow-run",
      scope: FLOW_SCOPE,
      sensitivity: "general",
      realInterfaceForm: form(),
      mockSeedForm: form(),
      simulatedMarking: true,
      rebasingRuleId: "rebasing-t",
      dataClass: "general",
      startOffsetMinutes: sketch.startOffsetMinutes,
      endOffsetMinutes: sketch.startOffsetMinutes + 2,
      accessPlant: sketch.accessPlant === true,
    };
  });
}

/** The two fault fixtures (SYN-CHK-19): one duplicate of a seeded run, one malformed run. Never part of the records. */
export function createFlowFaultFixtures(items: readonly PackItem[]): Array<Record<string, unknown>> {
  const first = items[0];
  return [
    {
      fixtureId: "FAULT-SYS-007-DUPLICATE",
      faultKind: "duplicate",
      duplicateOf: first.itemId,
      mockSeedForm: { ...first.mockSeedForm },
    },
    {
      fixtureId: "FAULT-SYS-007-MALFORMED",
      faultKind: "malformed",
      mockSeedForm: { name: "synthetic-run-malformed", status: "Unknown" },
    },
  ];
}

/** Renders faults.yaml. The mock forms are written as inline JSON, which is valid YAML. */
export function renderFaultsYaml(fixtures: ReadonlyArray<Record<string, unknown>>, toJson: (value: unknown) => string): string {
  const lines = [
    "# Fault fixtures for the flows seed (SYS-007), SYN-CHK-19.",
    "# Written by data/synthetic/generate-pack.ts. Do not edit by hand: run `npm run generate`.",
    "# They are kept out of the seed records, so volume counts leave them out.",
    "faultFixtures:",
  ];
  for (const fixture of fixtures) {
    lines.push(`  - fixtureId: ${fixture.fixtureId}`);
    lines.push(`    faultKind: ${fixture.faultKind}`);
    if (fixture.duplicateOf !== undefined) lines.push(`    duplicateOf: ${fixture.duplicateOf}`);
    lines.push(`    mockSeedForm: ${toJson(fixture.mockSeedForm)}`);
  }
  return `${lines.join("\n")}\n`;
}
