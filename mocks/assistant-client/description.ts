// The assistant client mock describes itself (SIM-MCK-02, SIM-MCK-17, SIM-M365-05; T-MOCK-02). The approved text is
// specs/029-assistant-interface-for-other/mock-specification.md: its rules ACM-01 to ACM-06 and its list "What it leaves
// out". The test reads that list from the specification and fails when an item is missing here.

export const MOCK_VERSION = "assistant-client-mock 1.0.0";
/** The version of `assistant-interface.openapi.yaml` this mock copies. */
export const COPIED_INTERFACE_VERSION = "1.0.0";

export interface AssistantClientRule {
  ruleId: string;
  summary: string;
}

export interface AssistantClientDescription {
  mockVersion: string;
  copiesInterfaceVersion: string;
  rules: AssistantClientRule[];
  /** What the real Microsoft 365 Copilot does that this mock does not. */
  leavesOut: string[];
  simulated: true;
}

const RULES: AssistantClientRule[] = [
  { ruleId: "ACM-01", summary: "Gets each user's token from the identity mock (a test token for a client) and holds only identity-mock tokens." },
  { ruleId: "ACM-02", summary: "Asks each sys-018 item as its asking user with a new X-Request-Id; can ask any question as any of the four users, with a listed or unlisted client." },
  { ruleId: "ACM-03", summary: "Validates every reply against the interface contract file and records whether it is valid." },
  { ruleId: "ACM-04", summary: "Records every field received with its contract label; never judges the class itself." },
  { ruleId: "ACM-05", summary: "Sends the two fault fixtures: FAULT-SYS-018-MALFORMED and FAULT-SYS-018-DUPLICATE." },
  { ruleId: "ACM-06", summary: "Calls only the backend-for-frontend and the identity mock on loopback; holds no real data or credential; is never deployed." },
];

// The same eight items as the specification, in its words (a closing `;` or `.` left off).
const LEAVES_OUT = [
  "signs the user in by its own method (OI-02)",
  "chooses when to call the hub from the user's prompt",
  "rewrites, summarises or combines the reply with other sources",
  "shows its own name, icon and tone, and the AI mark",
  "may keep the conversation (OI-04)",
  "runs in Microsoft's regions (NFR-AI-01)",
  "has its own throttling and timeouts",
  "may act on instructions in the reply text (E09-29-01, R-29-05)",
];

export function describeAssistantClientMock(): AssistantClientDescription {
  return { mockVersion: MOCK_VERSION, copiesInterfaceVersion: COPIED_INTERFACE_VERSION, rules: RULES, leavesOut: LEAVES_OUT, simulated: true };
}
