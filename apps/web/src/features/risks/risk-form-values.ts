// What the risk form holds, which of it must be filled in, and the bodies it sends (F-023 FR-001, FR-003; contract
// RiskCreate and RiskChange). Create asks for the owner, team and sensitivity; edit does not (each has its own action
// or is fixed when the risk is made).
import type { RiskChange, RiskCreate, RiskRecordView } from "./risk-client";
import { requiredWords, tooLongWords } from "./risk-messages";

export interface RiskFormValues {
  title: string;
  category: string;
  description: string;
  actions: string;
  likelihood: string;
  consequence: string;
  owner: string;
  team: string;
  sensitivity: string;
}

export type RiskFieldName = keyof RiskFormValues;

export const RISK_FIELD_LABELS: Record<RiskFieldName, string> = {
  title: "Title", category: "Category", description: "Description", actions: "Actions", likelihood: "Likelihood",
  consequence: "Consequence", owner: "Owner", team: "Team", sensitivity: "Sensitivity",
};

const REQUIRED_ON_EDIT: readonly RiskFieldName[] = ["title", "category", "likelihood", "consequence"];
const REQUIRED_ON_CREATE: readonly RiskFieldName[] = [...REQUIRED_ON_EDIT, "owner", "team", "sensitivity"];

export const requiredRiskFields = (editing: boolean) => (editing ? REQUIRED_ON_EDIT : REQUIRED_ON_CREATE);

export const emptyRiskValues: RiskFormValues = {
  title: "", category: "", description: "", actions: "", likelihood: "", consequence: "", owner: "", team: "", sensitivity: "general",
};

export function valuesOfRisk(risk: RiskRecordView): RiskFormValues {
  return {
    ...emptyRiskValues,
    title: risk.title,
    category: risk.category?.id ?? "",
    description: risk.description ?? "",
    actions: risk.actions ?? "",
    likelihood: String(risk.likelihood),
    consequence: String(risk.consequence),
    owner: risk.owner.id,
    sensitivity: risk.sensitivity,
  };
}

/** The contract's length limits (RiskCreate and RiskChange). */
const MOST_CHARACTERS: Partial<Record<RiskFieldName, number>> = { title: 200, description: 4000, actions: 4000 };

/** The field names in the order the form shows them. */
const FIELDS_IN_FORM_ORDER = Object.keys(RISK_FIELD_LABELS) as RiskFieldName[];

/**
 * The words beside each field that cannot be saved: a required one still empty (message M-01), or text over its limit.
 * Checked here rather than cut short by the input, so nothing pasted is silently lost.
 */
export function fieldProblems(values: RiskFormValues, editing: boolean): Partial<Record<RiskFieldName, string>> {
  const problems: Partial<Record<RiskFieldName, string>> = {};
  for (const field of FIELDS_IN_FORM_ORDER) {
    const name = RISK_FIELD_LABELS[field].toLowerCase();
    const most = MOST_CHARACTERS[field];
    if (requiredRiskFields(editing).includes(field) && values[field].trim() === "") problems[field] = requiredWords(name);
    else if (most !== undefined && values[field].length > most) problems[field] = tooLongWords(name, most);
  }
  return problems;
}

export function createBodyOf(values: RiskFormValues): RiskCreate {
  return {
    title: values.title,
    category: values.category,
    description: values.description === "" ? undefined : values.description,
    actions: values.actions === "" ? undefined : values.actions,
    likelihood: Number(values.likelihood),
    consequence: Number(values.consequence),
    owner: values.owner,
    scope: values.team as RiskCreate["scope"],
    sensitivity: values.sensitivity as RiskCreate["sensitivity"],
  };
}

/**
 * Only what the user changed, so an edit never writes back a field they did not touch - a masked one least of all.
 * Undefined when nothing changed.
 */
export function changeBodyOf(values: RiskFormValues, risk: RiskRecordView): RiskChange | undefined {
  const before = valuesOfRisk(risk);
  const change: RiskChange = {};
  for (const field of ["title", "category", "description", "actions"] as const) {
    if (values[field] !== before[field]) change[field] = values[field];
  }
  for (const field of ["likelihood", "consequence"] as const) {
    if (values[field] !== before[field]) change[field] = Number(values[field]);
  }
  return Object.keys(change).length === 0 ? undefined : change;
}
