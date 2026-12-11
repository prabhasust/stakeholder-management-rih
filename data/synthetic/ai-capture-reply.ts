// F-020 T016, T017 (FR-034, FR-035; data-model sections 1.1, 6 and 10.4): the two things the answer key says about an AI
// proposal. First, the reply the assistant mock is scripted to give for a case: the truth, changed as the case's flag
// names (one wrong role, a missed soft commitment, and so on). Second, what the hub should show a user once it has run
// the checks PC-01 to PC-09 on that reply, and what each log row records when the scripted test path confirms.
// Generator side only (SYN-KEY-06).
import {
  CAPS, deadlineIsWellFormed, mayCreateCommitments, mayReadSentiment, SCALE, SUMMARY_LIMIT, userMaySee,
  type AiUser, type RuleFacts,
} from "./ai-capture-rules";

export type AiField = "summary" | "sentiment" | "topics" | "people" | "organisations" | "roles" | "deadlines";
export type ScriptedDifference = "none" | "wrong-role" | "missed-soft-commitment" | "sentiment-flipped" | "unsupported-values" | "out-of-rule-values";

/** A commitment of a case's truth. `dateAsWritten` is kept for the reply; the key's own commitment has no such field. */
export interface TruthCommitment {
  title: string;
  madeBy: "client" | "stakeholder";
  dueDate: string | null;
  dateAsWritten: string | null;
  strength: "hard" | "soft";
}

/** A case's ground truth in identifiers (SYN-KEY-02). */
export interface CaseTruth {
  people: Array<{ personId: string; name: string; organisationId: string }>;
  rolePerPerson: Array<{ personId: string; roleId: string }>;
  topics: string[];
  sentiment: "positive" | "neutral" | "negative" | "mixed";
  commitments: TruthCommitment[];
  nonStakeholder: boolean;
}

/** The value of the event `srih.captureProposal` (assistant-capture-proposal.schema.json, CaptureProposalReplyValue). */
export interface CaptureReply {
  summary?: { text: string; spans: Array<{ start: number; end: number }> };
  sentiment?: string;
  topics?: Array<{ topicId: string }>;
  people?: Array<{ personId?: string; name: string }>;
  organisations?: Array<{ organisationId: string; personId: string }>;
  roles?: Array<{ personId: string; roleId: string }>;
  deadlines?: Array<{ title: string; madeBy: "client" | "stakeholder"; dueDate?: string | null; dateAsWritten?: string | null; ownerPersonId?: string | null }>;
}

/** The ids a reply may be scripted with beyond the truth: other stakeholder roles and topics, and the out-of-rule values. */
export interface ReplyReference {
  stakeholderRoleIds: readonly string[];
  topicIds: readonly string[];
  clientRoleId: string;
  retiredRoleId: string;
  topicOutsideTaxonomyId: string;
}

const FLIPPED: Record<string, string> = { positive: "negative", negative: "positive", neutral: "negative", mixed: "negative" };

/** The next id of a list after one id, so a wrong value is always a different, valid one. */
function otherThan<T>(values: readonly T[], taken: readonly T[]): T {
  const found = values.find((value) => !taken.includes(value));
  if (found === undefined) throw new Error("pack-check-failed ai-capture-no-other-value");
  return found;
}

/** The reply as the truth gives it, before any scripted difference. */
function truthReply(truth: CaseTruth, subject: string): CaptureReply {
  if (truth.nonStakeholder) return {};
  const text = `Simulated summary of the message "${subject}".`;
  return {
    summary: { text, spans: [{ start: 0, end: Math.min(40, text.length) }] },
    sentiment: truth.sentiment,
    topics: truth.topics.map((topicId) => ({ topicId })),
    people: truth.people.map(({ personId, name }) => ({ personId, name })),
    organisations: truth.people.map(({ personId, organisationId }) => ({ organisationId, personId })),
    roles: truth.rolePerPerson.map(({ personId, roleId }) => ({ personId, roleId })),
    deadlines: truth.commitments.map(({ title, madeBy, dueDate, dateAsWritten }) => ({ title, madeBy, dueDate, dateAsWritten, ownerPersonId: null })),
  };
}

/** The scripted reply of a case: the truth changed as its flag names (data-model section 10.4). */
export function scriptedReply(truth: CaseTruth, subject: string, difference: ScriptedDifference, reference: ReplyReference): CaptureReply {
  const reply = truthReply(truth, subject);
  if (difference === "wrong-role" && reply.roles?.length) {
    const [first, ...rest] = reply.roles;
    const held = truth.rolePerPerson.filter((role) => role.personId === first.personId).map((role) => role.roleId);
    return { ...reply, roles: [{ personId: first.personId, roleId: otherThan(reference.stakeholderRoleIds, held) }, ...rest] };
  }
  if (difference === "missed-soft-commitment") {
    const hard = truth.commitments.filter((commitment) => commitment.strength === "hard");
    return { ...reply, deadlines: (reply.deadlines ?? []).filter((deadline) => hard.some((commitment) => commitment.title === deadline.title)) };
  }
  if (difference === "sentiment-flipped") return { ...reply, sentiment: FLIPPED[truth.sentiment] };
  if (difference === "unsupported-values") {
    return {
      ...reply,
      topics: [...(reply.topics ?? []), { topicId: otherThan(reference.topicIds, truth.topics) }],
      deadlines: [...(reply.deadlines ?? []), { title: "Confirm the arrangements", madeBy: "client", dueDate: null, dateAsWritten: null, ownerPersonId: null }],
    };
  }
  if (difference === "out-of-rule-values") return withOutOfRuleValues(reply, truth, reference);
  return reply;
}

/** SIM-DAT-07 item 12: a role on the wrong side, a retired role, a topic outside the taxonomy and a sentiment off the scale. */
function withOutOfRuleValues(reply: CaptureReply, truth: CaseTruth, reference: ReplyReference): CaptureReply {
  const person = truth.people[0]?.personId;
  if (person === undefined) throw new Error("pack-check-failed ai-capture-out-of-rule-needs-a-person");
  return {
    ...reply,
    sentiment: "mixed",
    topics: [...(reply.topics ?? []), { topicId: reference.topicOutsideTaxonomyId }],
    roles: [...(reply.roles ?? []), { personId: person, roleId: reference.clientRoleId }, { personId: person, roleId: reference.retiredRoleId }],
  };
}

// --- what the hub shows --------------------------------------------------------------------------------

export interface ExpectedRow { field: AiField; value: string }
export interface ExpectedLogRow { field: AiField; suggestedValue: string; actionOnConfirm: "accepted" | "edited" | "rejected"; actionOnDismiss: "rejected" }
export interface ExpectedProposal { rows: ExpectedRow[]; logRows: ExpectedLogRow[] }

type Action = ExpectedLogRow["actionOnConfirm"];
interface Shown { row: ExpectedRow; action: Action }

const rowOf = (field: AiField, value: string, action: Action): Shown => ({ row: { field, value }, action });
const isIn = <T>(list: readonly T[], value: T): boolean => list.includes(value);

/** PC-01: the person is a record the user may open. */
function personIsOpen(user: AiUser, facts: RuleFacts, personId: string): boolean {
  const person = facts.person(personId);
  return person !== undefined && userMaySee(user, person.scope, person.level);
}

/** The DraftCommitment of data-model section 4 as the log row stores it. */
function draftOf(deadline: NonNullable<CaptureReply["deadlines"]>[number]): string {
  return JSON.stringify({
    title: deadline.title, madeBy: deadline.madeBy, dueDate: deadline.dueDate ?? null, dateAsWritten: deadline.dateAsWritten ?? null,
    owner: deadline.ownerPersonId ?? null, status: "open",
  });
}

function summaryRows(reply: CaptureReply): Shown[] {
  const text = reply.summary?.text;
  return text !== undefined && text.length <= SUMMARY_LIMIT ? [rowOf("summary", text, "accepted")] : [];
}

/** PC-05 (on the scale) and PC-09 (the user holds the column profile). A value other than the truth is edited by the scripted path. */
function sentimentRows(reply: CaptureReply, truth: CaseTruth, user: AiUser): Shown[] {
  const value = reply.sentiment;
  if (value === undefined || !isIn(SCALE as readonly string[], value) || !mayReadSentiment(user)) return [];
  return [rowOf("sentiment", value, value === truth.sentiment ? "accepted" : "edited")];
}

/** PC-04: the topic is in the taxonomy and active. */
function topicRows(reply: CaptureReply, truth: CaseTruth, facts: RuleFacts): Shown[] {
  return (reply.topics ?? []).filter(({ topicId }) => facts.topic(topicId)?.active === true).slice(0, CAPS.topics)
    .map(({ topicId }) => rowOf("topics", topicId, isIn(truth.topics, topicId) ? "accepted" : "rejected"));
}

/** PC-01, and no row for a person F-018 already matched by work email (data-model section 6, "Matched by work email"). */
function peopleRows(reply: CaptureReply, truth: CaseTruth, user: AiUser, facts: RuleFacts, matched: ReadonlySet<string>): Shown[] {
  return (reply.people ?? []).flatMap(({ personId }) => (personId !== undefined && !matched.has(personId) && personIsOpen(user, facts, personId) ? [personId] : []))
    .slice(0, CAPS.people).map((personId) => rowOf("people", personId, truth.people.some((person) => person.personId === personId) ? "accepted" : "rejected"));
}

/** PC-01 for the organisation and its person, and PC-02: the organisation is the person's own. */
function organisationRows(reply: CaptureReply, truth: CaseTruth, user: AiUser, facts: RuleFacts): Shown[] {
  return (reply.organisations ?? []).filter(({ organisationId, personId }) => {
    const organisation = facts.organisation(organisationId);
    return organisation !== undefined && userMaySee(user, organisation.scope, organisation.level)
      && personIsOpen(user, facts, personId) && facts.person(personId)?.organisationId === organisationId;
  }).slice(0, CAPS.organisations)
    .map(({ organisationId, personId }) => rowOf("organisations", organisationId, truth.people.some((person) => person.personId === personId && person.organisationId === organisationId) ? "accepted" : "rejected"));
}

/** PC-03: the role is active and on the stakeholder side, since the person is outside the client. */
function roleRows(reply: CaptureReply, truth: CaseTruth, user: AiUser, facts: RuleFacts): Shown[] {
  return (reply.roles ?? []).filter(({ personId, roleId }) => {
    const role = facts.role(roleId);
    return personIsOpen(user, facts, personId) && role !== undefined && role.active && role.side === "stakeholder";
  }).slice(0, CAPS.roles)
    .map(({ personId, roleId }) => rowOf("roles", JSON.stringify({ person: personId, role: roleId }), truth.rolePerPerson.some((held) => held.personId === personId && held.roleId === roleId) ? "accepted" : "edited"));
}

/**
 * PC-06, and FR-020: a draft is well formed or it is dropped. The owner is not known, so a draft is never complete as
 * proposed: a user who may create commitments completes it (`edited`), and a user who may not has it recorded `rejected`.
 * A draft the truth does not hold is rejected by anyone.
 */
function deadlineRows(reply: CaptureReply, truth: CaseTruth, user: AiUser): Shown[] {
  return (reply.deadlines ?? []).filter(deadlineIsWellFormed).slice(0, CAPS.deadlines).map((deadline) => {
    const supported = truth.commitments.some((commitment) => commitment.title === deadline.title);
    return rowOf("deadlines", draftOf(deadline), supported && mayCreateCommitments(user) ? "edited" : "rejected");
  });
}

/** What the hub shows `user` for a reply once PC-01 to PC-09 have run, in the field order of data-model section 1.1. */
export function expectedProposal(reply: CaptureReply, truth: CaseTruth, user: AiUser, facts: RuleFacts, matchedPeople: ReadonlySet<string>): ExpectedProposal {
  const shown = [
    ...summaryRows(reply), ...sentimentRows(reply, truth, user), ...topicRows(reply, truth, facts), ...peopleRows(reply, truth, user, facts, matchedPeople),
    ...organisationRows(reply, truth, user, facts), ...roleRows(reply, truth, user, facts), ...deadlineRows(reply, truth, user),
  ];
  return {
    rows: shown.map(({ row }) => row),
    logRows: shown.map(({ row, action }) => ({ field: row.field, suggestedValue: row.value, actionOnConfirm: action, actionOnDismiss: "rejected" as const })),
  };
}
