// The assistant mock describes itself: its version, the interface it copies, the contract version it serves, rules
// AST-01 to AST-14, what it leaves out and that it sends no change notifications (FR-026, SIM-M365-03, SIM-M365-05,
// SIM-MCK-17). The approved text is specs/019-assistant-connector-and-ai/mock-specification.md.
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { VENDOR_CONTRACT_PATH } from "../../connectors/assistant/mapping";

export const MOCK_VERSION = "1.3.0";

export interface AssistantMockRule {
  ruleId: string;
  summary: string;
}

export interface AssistantMockDescription {
  mockVersion: string;
  copies: string;
  contractVersion: string;
  rules: AssistantMockRule[];
  leftOut: string[];
  changeNotifications: string;
  simulated: true;
}

// data-model §10.2.
const RULES: AssistantMockRule[] = [
  { ruleId: "AST-01", summary: "Only a mock JWT from the run's identity trust, with the run credential in x-srih-mock-run, is accepted; anything else gets 401." },
  { ruleId: "AST-02", summary: "The question text is matched exactly, after trimming, to a seed question; no match gives no sources found." },
  { ruleId: "AST-03", summary: "A part is returned only if the caller, by oid, may see every source of that part (userMaySee)." },
  { ruleId: "AST-04", summary: "No part left gives the same reply, with the same delay, as an unknown question." },
  { ruleId: "AST-05", summary: "A write-attempt question gives the srih.writeRefused event activity, with no text and no citation." },
  { ruleId: "AST-06", summary: "The seed holds no hidden field, and nothing outside the seed is returned." },
  { ruleId: "AST-07", summary: "Every field received is logged with its data class from the contract; text is never logged." },
  { ruleId: "AST-08", summary: "No call to any model or outside address, and no change notifications." },
  { ruleId: "AST-09", summary: "F-002 fault modes apply to the next calls: down 503, slow 10,000 ms, throttled 429 with Retry-After, bad_data a malformed stream, duplicate the message twice." },
  { ruleId: "AST-10", summary: "A seed built from another pack version is refused when a run is made." },
  { ruleId: "AST-11", summary: "A valid mock JWT whose scp lacks the agent-invoke permission gets 403, as the real service refuses such a user." },
  { ruleId: "AST-12", summary: "A seed question of kind off-topic or opinion gives one srih.declined event and no message for any user with a valid token; it never echoes the question, a name or a topic, adds no delay, and comes after the run's fault." },
  { ruleId: "AST-13", summary: "A srih.captureProposalRequest event is matched by a fingerprint the mock computes from the kind, subject, sender or organiser address and time it receives: a known source gets its scripted srih.captureProposal event, any other gets no proposal; a field not in requestedFields is never returned; a trap entry adds the activities and the extra property the hub must drop (AST-13a to AST-13d)." },
  { ruleId: "AST-14", summary: "A srih.briefingLinesRequest event is matched to the seed entry whose subject id, time frame, set of roles and user equal the request's and the token's: its lines are answered as one srih.briefingLines event, after every citation that is not among the request's candidate sources, and every line left with none, is removed; no entry gives no event. A test-only planted reply is answered before the seed (AST-14a to AST-14c)." },
];

// Copied from mock-specification.md "What it leaves out" (SIM-M365-05).
const LEFT_OUT: string[] = [
  "Generative answers and answer quality: every answer is composed in advance from the seed.",
  "Real permission trimming and column security: the mock applies a copy of the pack's access rule only.",
  "In-region processing.",
  "Conversation state beyond one question.",
  "Topics, knowledge configuration, authentication flows of the real service, and its usage metering.",
  "The real agent's judgement of what is off-topic or an opinion about a person: the mock declines only the seed questions of those kinds.",
  "Real proposal quality and real resistance to instructions hidden in an email or meeting: each capture proposal is scripted from the answer key, and a trap adds content the mock does not itself obey.",
  "Real triggering of a topic by an event activity and real offsets of a summary's spans into the source text.",
  "The real agent's judgement of what a briefing line may say and cite: each set of briefing lines is scripted from the answer key, and the mock removes citations only by the request's candidate list.",
];

const CHANGE_NOTIFICATIONS = "The mock sends no change notifications, as the real assistant sends none to the hub (SIM-M365-03).";

/** Returns the mock's description; the contract version and the copied interface are read from the contract file. */
export function describeAssistantMock(): AssistantMockDescription {
  const contract = parse(readFileSync(VENDOR_CONTRACT_PATH, "utf8")) as { info: { version: string; "x-copies-interface": string } };
  return {
    mockVersion: MOCK_VERSION,
    copies: contract.info["x-copies-interface"],
    contractVersion: contract.info.version,
    rules: RULES.map((rule) => ({ ...rule })),
    leftOut: [...LEFT_OUT],
    changeNotifications: CHANGE_NOTIFICATIONS,
    simulated: true,
  };
}
