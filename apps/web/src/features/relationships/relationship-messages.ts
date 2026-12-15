// F-025 T013 (FR-022, NFR-UX-09, NFR-002; contracts/relationship-screens-ui.md UI-06): the relationship screens' words.
// A refusal is told apart by its problem kind, the field it names and the door that answered; the screen never sees the
// refusal reason (the backend keeps it in the log, BE-12). Anything with no words of its own gets F-013's save message,
// so the hub speaks alike everywhere. Every message says what happened and what to do next.
import { problemMessage, type ProblemKind, type ProblemMessage } from "../../shared/records/problem-messages";

export type RelationshipWriteDoor =
  | "recordAssessment" | "refuseAssessmentChange" | "refuseAssessmentDelete"
  | "changePriorityWeights" | "changeAttentionStatuses" | "changeStaleDays";

/** UI-06, by message id. The ids are the contract's; a screen names a message by its id, never by its words. */
export const RELATIONSHIP_WORDS = {
  M01: "Assessments and sentiment about individuals must be professional and factual. Write only what you would be comfortable for the person to read.",
  M02: "Only a current relationship owner of this stakeholder can record an assessment. Nothing was saved.",
  M04: "Assessments are kept as they were saved. To record a change, add a new assessment.",
  M05: "This stakeholder has not been assessed yet.",
  M06: "You do not have access to relationship assessments.",
  M07: "The priority list, map and heat map need access to relationship assessments. Ask your S&E lead if your work needs it.",
  M08: "More assessments are needed to show a trend.",
  M09: "No assessed stakeholders match these filters. Clear a filter to see more.",
  M10: "Only the first 1,000 records were read, so this may be missing some. Narrow the filters to see the rest.",
  M11: "Nobody needs attention right now.",
  M12: "This view needs a setting the hub administrator has not set yet. Ask the hub administrator to set it.",
  M13: "Only the latest 200 assessments are shown.",
  M14: "This stakeholder is archived, so no new assessment can be recorded.",
  saved: "Assessment saved.",
} as const;

const SCORE_FIELDS = ["power", "proximity", "interest", "urgency"] as const;
/** Fields the backend sets itself. The form never sends them; if a request does, this is the words it gets. */
const HUB_SET_FIELDS = ["assessedBy", "assessedOn", "priorityScore", "scope", "sensitivity"] as const;

const scoreWords = (field: string) => `Choose a number from 1 to 5 for ${field}.`;
const NOT_SAVED_NOTE = "Nothing was saved; your entries are kept.";
const SETTING_WORDS = (what: string) => `That setting could not be saved. Check the ${what} and try again.`;

/** M-03 and the other field messages of the assessment form, by the field a 400 names. */
function assessmentFieldWords(field: string): string | undefined {
  if ((SCORE_FIELDS as readonly string[]).includes(field)) return scoreWords(field);
  if ((HUB_SET_FIELDS as readonly string[]).includes(field)) return "The hub sets this itself, so it can't be sent. Remove it and try again.";
  switch (field) {
    case "relationshipStatus": return "Choose a relationship status.";
    case "sentiment": return "Choose how the stakeholder feels, or leave it as not recorded.";
    case "comment": return "The comment can be at most 4,000 characters.";
    // The form never names the stakeholder, so a 400 on it means the stakeholder is archived (M-14).
    case "stakeholder": return RELATIONSHIP_WORDS.M14;
    default: return undefined;
  }
}

const SETTING_FIELD_WORDS: Record<string, string> = {
  weights: SETTING_WORDS("weights"), power: SETTING_WORDS("weights"), proximity: SETTING_WORDS("weights"),
  interest: SETTING_WORDS("weights"), urgency: SETTING_WORDS("weights"),
  statuses: SETTING_WORDS("statuses"), days: SETTING_WORDS("number of days"),
};

const SETTING_DOORS: ReadonlySet<RelationshipWriteDoor> = new Set(["changePriorityWeights", "changeAttentionStatuses", "changeStaleDays"]);

/** Every message of UI-06 and every field message, for the reading-level check (NFR-002). */
export const RELATIONSHIP_MESSAGE_TABLE: readonly string[] = [
  ...Object.values(RELATIONSHIP_WORDS),
  ...SCORE_FIELDS.map(scoreWords),
  "Choose a relationship status.",
  "Choose how the stakeholder feels, or leave it as not recorded.",
  "The comment can be at most 4,000 characters.",
  "The hub sets this itself, so it can't be sent. Remove it and try again.",
  ...new Set(Object.values(SETTING_FIELD_WORDS)),
  NOT_SAVED_NOTE,
];

/** The message for a refusal of one door. `not_allowed` is told by the door: the owner rule, the kept rule or the setting rule. */
export function relationshipSaveMessage(problem: { kind: ProblemKind; field?: string }, door: RelationshipWriteDoor): ProblemMessage {
  const { kind, field } = problem;
  if (kind === "not_allowed") {
    if (door === "recordAssessment") return { lines: [RELATIONSHIP_WORDS.M02] };
    if (door === "refuseAssessmentChange" || door === "refuseAssessmentDelete") return { lines: [RELATIONSHIP_WORDS.M04] };
    return { lines: ["Only the hub administrator can change this setting. Nothing was changed."] };
  }
  if (kind === "conflict") return { ...problemMessage(kind, "save"), action: "reload" };
  if (kind === "bad_request" && field !== undefined) {
    const isSetting = SETTING_DOORS.has(door);
    const words = isSetting ? SETTING_FIELD_WORDS[field] : assessmentFieldWords(field);
    // M-03: the form tells the person that nothing was saved and that their entries are kept.
    if (words !== undefined) return { lines: isSetting ? [words] : [words, NOT_SAVED_NOTE] };
  }
  return problemMessage(kind, "save");
}
