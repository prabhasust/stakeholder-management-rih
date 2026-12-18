// The portal mock describes itself: its version, the interface it copies, when it is reviewed, the rules PP-01 to
// PP-09 and what it leaves out (FR-022, SIM-MCK-17). The approved text is
// specs/037-public-feeds-and-consultation/mock-specifications/portal-mock.md.

export const MOCK_VERSION = "1.0.0";

/** The one contract file of the mock and of CON-16 (SIM-MCK-01): both read this path. */
export const contractPath = "specs/037-public-feeds-and-consultation/contracts/consultation-portal-mock.openapi.yaml";

const COPIES = "SIM v1.5 section 5.5 portal row (lodge a submission, read its receipt), because no real portal is approved (SIM Q7)";
const REVIEW_TRIGGER = "Reviewed when a real portal is approved (SIM-MCK-17).";

export interface PortalMockRule {
  ruleId: string;
  summary: string;
}

export interface PortalMockDescription {
  mockVersion: string;
  copies: string;
  reviewTrigger: string;
  contractPath: string;
  rules: PortalMockRule[];
  leftOut: string[];
}

const RULES: PortalMockRule[] = [
  { ruleId: "PP-01", summary: "The receipt read only for MOCK-PORTAL-SERVICE-PERSONA; another persona of a sys-023 run gets 403; any other token gets 401." },
  { ruleId: "PP-02", summary: "A lodging over HTTP only for a seeded hub user's token of the run; every other persona gets 403 hub_identity_lodging_refused, written to the log." },
  { ruleId: "PP-03", summary: "A lodging gets a RCPT- receipt, status received, the simulated now as lodgedAt, the lodger's scope, General, and the reading identity as its only viewer." },
  { ruleId: "PP-04", summary: "A lodging at a closed consultation is recorded as received." },
  { ruleId: "PP-05", summary: "A lodging for an unknown consultation gets 404." },
  { ruleId: "PP-06", summary: "The same Idempotency-Key twice in a run keeps one receipt and answers with it." },
  { ruleId: "PP-07", summary: "The status control and /status only for a MOCK-TEST-PERSONA token; a status moves forward only, else 409." },
  { ruleId: "PP-08", summary: "A text without the marking SIMULATED DATA – NOT A REAL COMMUNICATION gets 400." },
  { ruleId: "PP-09", summary: "A missing or non-UUID-v4 x-request-id or Idempotency-Key, or an undeclared query parameter or body field, gets 400 after it is logged." },
];

const LEFT_OUT = [
  "Drafts and review comments (content type 13).",
  "Attachments.",
  "A consultations interface: consultations are read from the feeds mock (Decision Q1).",
  "Withdrawal of a submission.",
];

export function describeConsultationPortalMock(): PortalMockDescription {
  return {
    mockVersion: MOCK_VERSION,
    copies: COPIES,
    reviewTrigger: REVIEW_TRIGGER,
    contractPath,
    rules: RULES.map((rule) => ({ ...rule })),
    leftOut: [...LEFT_OUT],
  };
}
