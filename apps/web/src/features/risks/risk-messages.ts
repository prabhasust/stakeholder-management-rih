// F-023 T040 (FR-024; contracts/risk-screens-ui.md UI-06): the risk screens' words. A refusal is told apart by its
// problem kind, the field it names and the door that answered; anything with no words of its own gets F-013's save
// message, so the hub speaks alike everywhere.
import { problemMessage, type ProblemKind, type ProblemMessage } from "../../shared/records/problem-messages";

export type RiskWriteDoor =
  | "createRisk" | "updateRisk" | "changeRiskOwner" | "closeRisk" | "archiveRisk" | "escalateRisk" | "clearRiskEscalation"
  | "addRiskPersonLink" | "endRiskPersonLink" | "addRiskRelation" | "endRiskRelation" | "changeRiskMatrix" | "changeEscalationContacts";

/** What the screen knows about the change it sent, which the refusal alone does not say. */
export interface SaveSituation {
  /** The risk was escalated when the change was sent. */
  escalated?: boolean;
  /** The chosen role is of the other side from the chosen person: the side it should have been. */
  wrongSide?: "stakeholder" | "client";
}

export const LEVEL_WORDS = { elt: "ELT", board: "Board" } as const;

export const RISK_WORDS = {
  matrixNotSetUp: "The risk matrix is not set up yet. An administrator sets it.",
  noBand: "No band set",
  mayNotBeComplete: "This may not show every matching risk. Add a filter to narrow it.",
  // Home's card has no filter, so it sends the user to the register, which has them.
  mayNotBeCompleteOnHome: "This may not show every matching risk. Open the risk register to narrow it.",
  listsCutOff: "Some lists on this page show only the first 200 entries.",
  noneYet: "None yet.",
  ownerCannotOwn: "This person can't own this risk. The owner must be able to open the risk and update risks — an engager, an S&E lead or a data steward.",
  escalationNotAllowed: "Only the risk owner or an S&E lead can escalate this risk or clear its escalation.",
  closedCannotEscalate: "This risk is closed, so it can't be escalated.",
  noteRequired: "Add a note to say why the escalation is cleared.",
  clearFirst: "This risk is escalated. Clear the escalation with a note first.",
  recordNotFound: "We can't find that record. Choose another.",
  archived: "This risk is archived, so it can't be changed.",
  alreadyLinked: "That is already linked to this risk. Choose another.",
  notEscalated: "This risk is not escalated. Reload the page.",
} as const;

export const requiredWords = (field: string) => `Enter a ${field}.`;
export const tooLongWords = (field: string, most: number) => `The ${field} can be up to ${most.toLocaleString("en-AU")} characters. Shorten it.`;

const people = (count: number) => (count === 1 ? "1 person" : `${count} people`);

/** What an escalate did, with counts and never names (FR-014). */
export function escalationOutcomeWords(
  result: { changed: boolean; notified: number; notNotifiedCount: number; noContactsSet: boolean }, level: "elt" | "board",
): string {
  const name = LEVEL_WORDS[level];
  if (!result.changed) return `This risk is already escalated to ${name}. Nothing was changed.`;
  if (result.noContactsSet) return `Escalated to ${name}. No contact is set for ${name} yet, so nobody will be told. Ask your hub administrator to set one.`;
  const told = `Escalated to ${name}. ${people(result.notified)} will be told.`;
  if (result.notNotifiedCount === 0) return told;
  const left = result.notNotifiedCount === 1 ? "1 contact can't see this risk, so they won't be told." : `${result.notNotifiedCount} contacts can't see this risk, so they won't be told.`;
  return `${told} ${left}`;
}

const ACTION_WORDS: Record<RiskWriteDoor, string> = {
  createRisk: "create", updateRisk: "change", changeRiskOwner: "change the owner of", closeRisk: "close", archiveRisk: "archive",
  escalateRisk: "escalate", clearRiskEscalation: "clear the escalation of", addRiskPersonLink: "add a person to",
  endRiskPersonLink: "remove a person from", addRiskRelation: "link a record to", endRiskRelation: "unlink a record from",
  changeRiskMatrix: "change the matrix of", changeEscalationContacts: "change the contacts of",
};
const SETTING_DOORS: ReadonlySet<RiskWriteDoor> = new Set(["changeRiskMatrix", "changeEscalationContacts"]);

/** The words for a refusal that names a field, or undefined when the field has none of its own. */
function fieldMessage(door: RiskWriteDoor, field: string, situation: SaveSituation): string | undefined {
  if (SETTING_DOORS.has(door)) return `That setting could not be saved. Check the ${field} and try again.`;
  switch (field) {
    case "owner": return RISK_WORDS.ownerCannotOwn;
    case "level": return RISK_WORDS.closedCannotEscalate;
    case "status": return RISK_WORDS.clearFirst;
    case "state": return situation.escalated === true && door === "archiveRisk" ? RISK_WORDS.clearFirst : RISK_WORDS.archived;
    case "note": return RISK_WORDS.noteRequired;
    case "escalated": return RISK_WORDS.notEscalated;
    case "role": return situation.wrongSide === undefined
      ? "That role is no longer in use. Choose another."
      : `That role doesn't fit this person. Choose a ${situation.wrongSide} role.`;
    case "category": return "That category is no longer in use. Choose another.";
    case "person":
    case "record": return RISK_WORDS.recordNotFound;
    case "link":
    case "relation": return RISK_WORDS.alreadyLinked;
    case "likelihood":
    case "consequence": return `Choose a ${field} from 1 to 5.`;
    case "title": return requiredWords("title");
    default: return undefined;
  }
}

export function riskSaveMessage(problem: { kind: ProblemKind; field?: string }, door: RiskWriteDoor, situation: SaveSituation = {}): ProblemMessage {
  const { kind, field } = problem;
  if (kind === "not_allowed") {
    if (door === "escalateRisk" || door === "clearRiskEscalation") return { lines: [RISK_WORDS.escalationNotAllowed] };
    return { lines: [`You can't ${ACTION_WORDS[door]} this risk. Nothing was changed.`] };
  }
  if (kind === "not_found") return { ...problemMessage(kind, "save"), action: "reload" };
  const words = kind === "bad_request" && field !== undefined ? fieldMessage(door, field, situation) : undefined;
  return words === undefined ? problemMessage(kind, "save") : { lines: [words] };
}
