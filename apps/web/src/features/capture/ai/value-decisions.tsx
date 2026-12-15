// What deciding about an AI value does to the review form (F-020 T045; FR-010; UI contract section 3). Accepting a
// summary fills the summary, a role sets that person's role, a topic is ticked, a person is added; rejecting takes back what
// accepting put there. A later change of mind first takes back the earlier decision, so the form never holds a value the
// marks do not say. Plain data and functions: no React here (a `.tsx` file only because the row type it uses is declared
// beside its screen, as in review-values.tsx). Nothing is saved; the hub checks every outcome again at confirm.
import type { PersonRow } from "../../interactions/PeopleGrid";
import type { CaptureProposalView, ProposedValue } from "../capture-client";
import type { ReviewValues } from "../review-values";
import type { components } from "./ai-capture-types";
import type { Decision } from "./decision-types";
import { proposedPerson } from "./proposal-values";

type Schemas = components["schemas"];

/** Ids come back in either letter case, so they are compared in one. */
const same = (left: string, right: string): boolean => left.toLowerCase() === right.toLowerCase();

// ----- the people rows -----

/** The rows with the person on them: added as a row with no role yet when the proposal names them, else left as they are. */
function withPerson(rows: PersonRow[], view: CaptureProposalView, personId: string): PersonRow[] {
  if (rows.some((row) => same(row.personId, personId))) return rows;
  const person = proposedPerson(view, personId);
  if (person === undefined) return rows;
  return [...rows, { key: personId, personId, displayName: person.name, personType: person.personType, roleId: "" }];
}

/** Gives the person the role: on their row with no role if they have one, else as a second row (the role is on the link, D2). */
function withRole(rows: PersonRow[], personId: string, roleId: string): PersonRow[] {
  if (rows.some((row) => same(row.personId, personId) && same(row.roleId, roleId))) return rows;
  const empty = rows.findIndex((row) => same(row.personId, personId) && row.roleId === "");
  if (empty >= 0) return rows.map((row, at) => (at === empty ? { ...row, roleId } : row));
  const first = rows.find((row) => same(row.personId, personId));
  return first === undefined ? rows : [...rows, { ...first, key: `${personId}-${roleId}`, roleId }];
}

/** Takes that role off the person: the row goes if they have another, otherwise the row stays with no role. */
function withoutRole(rows: PersonRow[], personId: string, roleId: string): PersonRow[] {
  const isThatLink = (row: PersonRow) => same(row.personId, personId) && same(row.roleId, roleId);
  const hasOther = rows.some((row) => same(row.personId, personId) && !isThatLink(row));
  if (hasOther) return rows.filter((row) => !isThatLink(row));
  return rows.map((row) => (isThatLink(row) ? { ...row, roleId: "" } : row));
}

// ----- one decision, applied and taken back -----

function take(values: ReviewValues, shown: ProposedValue, decision: Decision, view: CaptureProposalView): ReviewValues {
  if (decision.state === "rejected") return values;
  switch (shown.field) {
    case "summary": return { ...values, texts: { ...values.texts, summary: decision.edit ?? (shown.value as Schemas["SummaryValue"]).text } };
    case "topics": {
      const topicId = (shown.value as Schemas["TopicValue"]).topicId;
      return values.topics.some((held) => same(held, topicId)) ? values : { ...values, topics: [...values.topics, topicId] };
    }
    case "people": return { ...values, rows: withPerson(values.rows, view, (shown.value as Schemas["PersonValue"]).personId) };
    // An organisation is the person's, so accepting it keeps that person on the interaction.
    case "organisations": return { ...values, rows: withPerson(values.rows, view, (shown.value as Schemas["OrganisationValue"]).personId) };
    case "roles": {
      const role = shown.value as Schemas["RoleValue"];
      return { ...values, rows: withRole(withPerson(values.rows, view, role.personId), role.personId, decision.edit ?? role.roleId) };
    }
    default: return values;
  }
}

function putBack(values: ReviewValues, shown: ProposedValue, decision: Decision): ReviewValues {
  if (decision.state === "rejected") return values;
  switch (shown.field) {
    case "summary": {
      const put = decision.edit ?? (shown.value as Schemas["SummaryValue"]).text;
      // Only what the AI's decision put there is taken back; words the person typed over it are theirs.
      return values.texts.summary === put ? { ...values, texts: { ...values.texts, summary: "" } } : values;
    }
    case "topics": {
      const topicId = (shown.value as Schemas["TopicValue"]).topicId;
      return { ...values, topics: values.topics.filter((held) => !same(held, topicId)) };
    }
    case "people": {
      const personId = (shown.value as Schemas["PersonValue"]).personId;
      return { ...values, rows: values.rows.filter((row) => !(same(row.personId, personId) && row.roleId === "")) };
    }
    case "roles": {
      const role = shown.value as Schemas["RoleValue"];
      return { ...values, rows: withoutRole(values.rows, role.personId, decision.edit ?? role.roleId) };
    }
    default: return values;
  }
}

/** Records the decision about one value, after taking back what an earlier decision about it put in the form. */
export function decide(values: ReviewValues, view: CaptureProposalView, shown: ProposedValue, decision: Decision): ReviewValues {
  const earlier = values.decisions[shown.valueId];
  const cleared = earlier === undefined ? values : putBack(values, shown, earlier);
  const taken = take(cleared, shown, decision, view);
  return { ...taken, decisions: { ...taken.decisions, [shown.valueId]: decision } };
}

// ----- "Accept all suggestions" -----

/** A person has to be on the interaction before their organisation or role can be, so these go in this order. */
const ORDER: ReadonlyArray<ProposedValue["field"]> = ["people", "organisations", "roles", "summary", "sentiment", "topics"];

/**
 * Accepts every value still waiting, except draft commitments: each of those needs a person's own look at its due date and
 * owner (FR-010). A value the person has already decided is left as they decided it.
 */
export function acceptAll(values: ReviewValues, view: CaptureProposalView): ReviewValues {
  const waiting = view.values.filter((shown) => shown.field !== "deadlines" && values.decisions[shown.valueId] === undefined);
  const inOrder = [...waiting].sort((left, right) => ORDER.indexOf(left.field) - ORDER.indexOf(right.field));
  return inOrder.reduce((current, shown) => decide(current, view, shown, { state: "accepted" }), values);
}
