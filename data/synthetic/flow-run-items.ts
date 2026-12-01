// Content type 26 (flow-run): the Power Automate runs the flows mock is seeded with (F-012, FR-017).
// Structured fields only: nothing here is written text, so no AI writing is involved (spec P-02).
import type { PackItem } from "./types";

export const FLOW_SCOPE = "flows:general";
export const FLOWS_SERVICE_PERSONA = "MOCK-BACKGROUND-SERVICE-PERSONA";
const FLOWS_TARGET = "SYS-007";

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
}

// Four succeeded, one succeeded on a second attempt (005), one failed (006). Offsets are minutes before T.
const FLOW_RUNS: readonly FlowRunSketch[] = [
  { flowName: "synthetic-reminder-flow", status: "Succeeded", triggerName: "manual", startOffsetMinutes: -300 },
  { flowName: "synthetic-reminder-flow", status: "Succeeded", triggerName: "Recurrence", startOffsetMinutes: -240 },
  { flowName: "synthetic-reminder-flow", status: "Succeeded", triggerName: "manual", startOffsetMinutes: -180 },
  { flowName: "synthetic-digest-flow", status: "Succeeded", triggerName: "Recurrence", startOffsetMinutes: -120 },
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
      // An ordinary run: the one flows access plant is PLANT-ACCESS-017 (createFlowRunAccessPlantFields).
      accessPlant: false,
      // Routed to the flows seed alone; the access rule on the seed lets only the service identity see a run.
      dateOffsetDays: 0,
      seedTargets: [FLOWS_TARGET],
      permittedViewers: [FLOWS_SERVICE_PERSONA],
    };
  });
}

/**
 * The flow-run fields of the access plant for the flows connector (CON-09), so the flows mock can serve it
 * like any run (FR-017). One access plant per connector is the F-048 rule (PLANT-ACCESS-017 for CON-09).
 * Unlike an ordinary run, only the test persona may see it; the caller sets that.
 */
export function createFlowRunAccessPlantFields(plantId: string): Pick<PackItem, "kind" | "scope" | "sensitivity" | "dataClass" | "realInterfaceForm" | "mockSeedForm" | "startOffsetMinutes" | "endOffsetMinutes" | "accessPlant" | "dateOffsetDays"> {
  const flowName = "synthetic-digest-flow";
  const form = (): Record<string, unknown> => ({
    flowName,
    name: `synthetic-run-${plantId.toLowerCase()}`,
    status: "Succeeded",
    triggerName: "manual",
    clientTrackingId: `${flowName}:seed-${plantId.toLowerCase()}`,
  });
  return {
    kind: "flow-run",
    // CON-09 holds general data only, so the plant is general like every other run; access rests on the viewer list.
    scope: FLOW_SCOPE,
    sensitivity: "general",
    dataClass: "general",
    realInterfaceForm: form(),
    mockSeedForm: form(),
    startOffsetMinutes: -30,
    endOffsetMinutes: -28,
    accessPlant: true,
    dateOffsetDays: 0,
  };
}
