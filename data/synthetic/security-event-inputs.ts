// Security-event inputs for the monitoring mock, which has no seed (FR-034, FR-013, SYN-PRN-10, SYN-CHK-18).
// One input per event type, then each alert threshold and each negative case of US2-5 to US2-7 and US2-12.
// Each input carries the alerts the mock must raise for it (`expectedAlerts`).
import type {
  AlertRuleName,
  SecurityEventForInput,
  SecurityEventInput,
  SecurityEventType,
  StaffAccount,
} from "./pack-additions-types";
import type { Sensitivity } from "./types";

const MINUTE_IN_MILLISECONDS = 60 * 1000;
// The mock reads the export limit from the run's settings, 500 unless a setting changes it (NFR-SEC-D05).
const RAISED_EXPORT_THRESHOLD_ROWS = 1000;

export interface EventFields {
  type: SecurityEventType;
  user: string;
  detail: string;
  minute?: number;
  sensitivity?: Sensitivity;
  /** A record the event is about; absent for an event about no business record (P-F008-07). */
  recordItemId?: string;
  result?: SecurityEventForInput["result"];
}

/** Builds one event. Times count minutes from the pack's fixed seed date, 09:00 in Canberra, so a rebuild matches. */
export function createEventFactory(fixedSeed: string): (fields: EventFields) => SecurityEventForInput {
  const anchorMilliseconds = Date.parse(`${fixedSeed}T09:00:00+11:00`);
  return (fields) => {
    const aboutRecord = fields.recordItemId !== undefined;
    return {
      time: new Date(anchorMilliseconds + (fields.minute ?? 0) * MINUTE_IN_MILLISECONDS).toISOString(),
      source: "srih-hub",
      type: fields.type,
      user: fields.user,
      scope: aboutRecord ? (fields.sensitivity === "restricted" ? "stakeholder:restricted" : "stakeholder:general") : "hub",
      sensitivity: fields.sensitivity ?? "general",
      record: aboutRecord ? { table: "pack_item", id: fields.recordItemId as string } : { table: "hub", id: "NONE" },
      result: fields.result ?? "allowed",
      detail: fields.detail,
    };
  };
}

function directoryIdOf(staff: readonly StaffAccount[], personId: string): string {
  const account = staff.find((candidate) => candidate.personId === personId);
  if (!account) throw new Error(`No staff account ${personId}`);
  return account.directoryId;
}

/** Returns the security-event inputs SEC-IN-001 onward. */
export function createSecurityEventInputs(staff: readonly StaffAccount[], fixedSeed: string): SecurityEventInput[] {
  const makeEvent = createEventFactory(fixedSeed);
  const engager = directoryIdOf(staff, "STAFF-ENGAGER-01");
  const secondEngager = directoryIdOf(staff, "STAFF-ENGAGER-02");
  const hubAdmin = directoryIdOf(staff, "STAFF-HUB-ADMIN-01");
  const supportAdmin = directoryIdOf(staff, "STAFF-UST-SUPPORT-01");
  const generalItem = "PACK-ITEM-001";
  const restrictedItem = "PACK-ITEM-006";

  const denial = (minute: number): SecurityEventForInput => makeEvent({
    type: "access.denied", user: engager, minute, recordItemId: generalItem, result: "denied",
    detail: `door=bff;requestId=REQ-SIM-${String(minute + 1).padStart(3, "0")}`,
  });
  const exportOf = (rows: number): SecurityEventForInput => makeEvent({
    type: "record.export", user: engager, recordItemId: generalItem, detail: `rows=${rows}`,
  });
  const elevation = (step: string): SecurityEventForInput => makeEvent({
    type: "privilege.elevated", user: supportAdmin, detail: `step=${step}`,
  });
  const restrictedRead = (user: string, detail: string): SecurityEventForInput => makeEvent({
    type: "record.read", user, sensitivity: "restricted", recordItemId: restrictedItem, detail,
  });
  const aiQuery = (permissionTest: string): SecurityEventForInput => makeEvent({
    type: "ai.query", user: secondEngager, recordItemId: generalItem, detail: `permissionTest=${permissionTest}`,
  });
  const flowFailure = (): SecurityEventForInput => makeEvent({
    type: "flow.failed", user: hubAdmin, result: "failed", detail: "flowId=FLOW-SIM-001",
  });

  // US2-1: one event of each of the ten types. Only the flow failure raises an alert.
  const onePerType: Array<{ event: SecurityEventForInput; expectedAlerts: AlertRuleName[] }> = [
    { event: makeEvent({ type: "signin", user: engager, detail: "action=signin" }), expectedAlerts: [] },
    { event: makeEvent({ type: "record.read", user: engager, recordItemId: generalItem, detail: "action=read" }), expectedAlerts: [] },
    { event: makeEvent({ type: "record.change", user: engager, recordItemId: generalItem, detail: "action=change" }), expectedAlerts: [] },
    { event: exportOf(10), expectedAlerts: [] },
    { event: denial(0), expectedAlerts: [] },
    { event: makeEvent({ type: "permission.change", user: hubAdmin, recordItemId: generalItem, detail: "action=permission_change" }), expectedAlerts: [] },
    { event: makeEvent({ type: "admin.action", user: hubAdmin, detail: "adminRole=hub_administrator" }), expectedAlerts: [] },
    { event: elevation("requested"), expectedAlerts: [] },
    { event: aiQuery("passed"), expectedAlerts: [] },
    { event: flowFailure(), expectedAlerts: ["flow_failure"] },
  ];

  const inputs: Array<Omit<SecurityEventInput, "inputId">> = [
    ...onePerType.map(({ event, expectedAlerts }) => ({ userStory: "US2-1", events: [event], expectedAlerts })),
    // US2-5: the export limit, at its default and at a raised setting.
    { userStory: "US2-5", events: [exportOf(501)], expectedAlerts: ["mass_export"] as AlertRuleName[] },
    { userStory: "US2-5", events: [exportOf(500)], expectedAlerts: [] },
    { userStory: "US2-5", settings: { exportAlertThresholdRows: RAISED_EXPORT_THRESHOLD_ROWS }, events: [exportOf(501)], expectedAlerts: [] },
    { userStory: "US2-5", settings: { exportAlertThresholdRows: RAISED_EXPORT_THRESHOLD_ROWS }, events: [exportOf(1001)], expectedAlerts: ["mass_export"] as AlertRuleName[] },
    // US2-6: five denials by one user in ten minutes, four, and five spread over more than ten minutes.
    { userStory: "US2-6", events: [0, 2, 4, 6, 8].map(denial), expectedAlerts: ["repeated_denials"] as AlertRuleName[] },
    { userStory: "US2-6", events: [0, 2, 4, 6].map(denial), expectedAlerts: [] },
    { userStory: "US2-6", events: [0, 3, 6, 9, 12].map(denial), expectedAlerts: [] },
    // US2-7: the four single-event alerts.
    {
      userStory: "US2-7",
      events: [elevation("started"), restrictedRead(supportAdmin, "adminRole=support_admin"), aiQuery("failed"), flowFailure()],
      expectedAlerts: ["privilege_elevation", "admin_restricted_read", "ai_permission_test_failure", "flow_failure"] as AlertRuleName[],
    },
    // US2-12: four events that each miss one condition of a single-event rule.
    { userStory: "US2-12", events: [restrictedRead(engager, "action=read")], expectedAlerts: [] },
    {
      userStory: "US2-12",
      events: [makeEvent({ type: "record.read", user: hubAdmin, recordItemId: generalItem, detail: "adminRole=hub_administrator" })],
      expectedAlerts: [],
    },
    { userStory: "US2-12", events: [aiQuery("passed")], expectedAlerts: [] },
    { userStory: "US2-12", events: [elevation("ended")], expectedAlerts: [] },
  ];

  return inputs.map((input, index) => ({ inputId: `SEC-IN-${String(index + 1).padStart(3, "0")}`, ...input }));
}
