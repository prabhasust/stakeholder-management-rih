// The feeds mock describes itself: its version, the interface it copies, when it is reviewed, the rules PF-01 to
// PF-10 and what it leaves out (FR-022, SIM-MCK-17). The approved text is
// specs/037-public-feeds-and-consultation/mock-specifications/feeds-mock.md.

export const MOCK_VERSION = "1.0.0";

/** The one contract file of the mock and of CON-15 (SIM-MCK-01): both read this path. */
export const contractPath = "specs/037-public-feeds-and-consultation/contracts/public-feeds-mock.openapi.yaml";

const COPIES = "SIM v1.5 section 5.4 (staff directory, policy items, consultations), because no real public source is approved (SIM Q7)";
const REVIEW_TRIGGER = "Reviewed when a real public source is approved (SIM-MCK-17).";

export interface FeedsMockRule {
  ruleId: string;
  summary: string;
}

export interface FeedsMockDescription {
  mockVersion: string;
  copies: string;
  reviewTrigger: string;
  contractPath: string;
  rules: FeedsMockRule[];
  leftOut: string[];
}

const RULES: FeedsMockRule[] = [
  { ruleId: "PF-01", summary: "Only MOCK-FEEDS-SERVICE-PERSONA reads; another persona of a sys-013 run gets 403 and no item; any other token gets 401." },
  { ruleId: "PF-02", summary: "People read: changes of the organisation from changedSince up to the simulated now, by time then item id, at most limit, with hasMore." },
  { ruleId: "PF-03", summary: "Policy read: policy items and consultations published from since up to the simulated now." },
  { ruleId: "PF-04", summary: "Consultations read: only those open now (opensAt <= now < closesAt)." },
  { ruleId: "PF-05", summary: "A changedSince or since after the simulated now gets 400." },
  { ruleId: "PF-06", summary: "An organisation the source does not know gets 200 and no item." },
  { ruleId: "PF-07", summary: "Feed mode person_not_in_hub or contradicts_confirmed_record adds its one seeded change while on; normal adds neither." },
  { ruleId: "PF-08", summary: "The feed mode and /status only for a MOCK-TEST-PERSONA token of the run; never faulted." },
  { ruleId: "PF-09", summary: "Text is returned as stored; the mock never interprets item text." },
  { ruleId: "PF-10", summary: "A missing or non-UUID-v4 x-request-id, or an undeclared query parameter or body field, gets 400 after it is logged." },
];

const LEFT_OUT = [
  "Search and filters other than those of SIM 5.4.",
  "Paper file bodies: only the reference.",
  "Any write interface.",
];

export function describePublicFeedsMock(): FeedsMockDescription {
  return {
    mockVersion: MOCK_VERSION,
    copies: COPIES,
    reviewTrigger: REVIEW_TRIGGER,
    contractPath,
    rules: RULES.map((rule) => ({ ...rule })),
    leftOut: [...LEFT_OUT],
  };
}
