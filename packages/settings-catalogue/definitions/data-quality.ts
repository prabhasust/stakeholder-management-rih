// F-031 CR-F031-07 (FR-012, FR-014; data-model section 2): which fields a record must hold to count as complete, one list per
// record type. A list holds field codes, each once, and only codes allowed for its type. "Owner" of an issue or a position is
// `responsiblePerson`. A field counts as filled when it holds a value that is not empty (Proposal, data-model section 2).
import type { SettingDefinition } from "../kinds";

interface CompletenessType {
  type: "person" | "organisation" | "issue" | "position";
  name: string;
  allowed: string[];
  fsDefault: string[];
}

const TYPES: CompletenessType[] = [
  {
    type: "person", name: "Complete person: fields that must be filled",
    allowed: ["organisation", "positionTitle", "branch", "workEmail", "workPhone", "steward", "nextReviewDate", "responsiblePerson"],
    fsDefault: ["organisation", "positionTitle", "workEmail", "steward", "nextReviewDate"],
  },
  {
    type: "organisation", name: "Complete organisation: fields that must be filled",
    allowed: ["organisationType", "status", "group", "parentOrganisation", "steward", "nextReviewDate", "responsiblePerson"],
    fsDefault: ["organisationType", "steward", "nextReviewDate"],
  },
  {
    type: "issue", name: "Complete issue: fields that must be filled",
    allowed: ["category", "status", "responsiblePerson", "steward"],
    fsDefault: ["responsiblePerson", "steward"],
  },
  {
    type: "position", name: "Complete position: fields that must be filled",
    allowed: ["positionType", "issue", "status", "approver", "responsiblePerson", "steward", "nextReviewDate"],
    fsDefault: ["responsiblePerson", "steward", "nextReviewDate"],
  },
];

function completenessDefinition({ type, name, allowed, fsDefault }: CompletenessType): SettingDefinition {
  return {
    key: `dataQuality.completeness.${type}`, name,
    description: `The fields of a ${type} that must hold a value for the record to count as complete on the Data quality page (FR-012, FR-014).`,
    kind: "list", unit: "field codes", fsDefault, change: "here", ownedBy: "F-031",
    limits: { allowed, minItems: 1, maxItems: 8, itemKind: "text", itemMin: 1, itemMax: 40 },
  };
}

export const DATA_QUALITY_DEFINITIONS: SettingDefinition[] = TYPES.map(completenessDefinition);
