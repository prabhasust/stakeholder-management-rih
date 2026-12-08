// The create and edit form of a risk (F-023 UI-02; FR-001, FR-003, FR-024, FR-030). It follows F-014's forms: an empty
// required field, or text over its limit, is named beside the field and the first such field takes focus, a refusal that names a field is shown there, any other is said
// above the buttons, and nothing the user typed is lost.
import { useRef, useState } from "react";
import { MaskedValue } from "../../shared/components/MaskedValue";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { NotFoundRecord } from "../../shared/records/NotFoundRecord";
import { useNarrowScreen } from "../../shared/records/RecordPage";
import { navigate } from "../../shared/shell/routing";
import { ActionBar } from "../../shared/theme-components/ActionBar";
import { Card } from "../../shared/theme-components/Card";
import { SelectField, TextArea, TextInput, type Choice } from "../../shared/theme-components/form-fields";
import { FormSection } from "../../shared/theme-components/FormSection";
import { Page } from "../../shared/theme-components/Page";
import { ReadStateView } from "../register/ReadStateView";
import { FieldGrid, FormProblem, SaveButton, SENSITIVITY_CHOICES, TEAM_CHOICES } from "../register/register-form-parts";
import { useRegisterRead } from "../register/useRegisterRead";
import type { RiskRecordView, RiskSettingsView } from "./risk-client";
import {
  changeBodyOf, createBodyOf, emptyRiskValues, fieldProblems, RISK_FIELD_LABELS, requiredRiskFields, valuesOfRisk,
  type RiskFieldName, type RiskFormValues,
} from "./risk-form-values";
import { riskSaveMessage } from "./risk-messages";
import { riskPathOf, RISKS_PATH } from "./risk-paths";
import { SCALE_CHOICES } from "./risk-scale";
import { useRiskClient } from "./risk-session";
import { RiskOwnerField } from "./RiskOwnerField";
import { RiskRatingPreview } from "./RiskRatingPreview";
import { useRiskWrite } from "./useRiskWrite";
import "./risks.css";

/** What a field of this form can put focus on. */
type FieldControl = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

/** A refusal names the body's field; the form's own name for `scope` is Team. */
const formFieldOf = (field: string | undefined): RiskFieldName | undefined => {
  if (field === "scope") return "team";
  return field !== undefined && field in RISK_FIELD_LABELS ? field as RiskFieldName : undefined;
};

/** The active categories, plus the risk's own when it has since been retired, so the choice still shows it. */
function categoryChoices(settings: RiskSettingsView, current: RiskRecordView["category"] | undefined): Choice[] {
  const active = settings.categories.flatMap((each) => (each === null || each.retired ? [] : [{ value: each.id, label: each.name }]));
  if (!current?.retired) return active;
  return [...active, { value: current.id, label: `${current.name} (no longer in use)` }];
}

function RiskFields({ settings, risk }: { settings: RiskSettingsView; risk?: RiskRecordView }) {
  const editing = risk !== undefined;
  const narrow = useNarrowScreen();
  const write = useRiskWrite();
  const [values, setValues] = useState<RiskFormValues>(risk ? valuesOfRisk(risk) : emptyRiskValues);
  const [ownerName, setOwnerName] = useState(risk?.owner.displayName ?? "");
  const [problems, setProblems] = useState<Partial<Record<RiskFieldName, string>>>({});
  const controls = useRef<Partial<Record<RiskFieldName, FieldControl | null>>>({});
  const set = (name: RiskFieldName, value: string) => setValues((current) => ({ ...current, [name]: value }));

  async function save() {
    const found = fieldProblems(values, editing);
    setProblems(found);
    const first = Object.keys(found)[0] as RiskFieldName | undefined;
    if (first !== undefined) {
      controls.current[first]?.focus();
      return;
    }
    if (risk === undefined) {
      const created = await write.send({ method: "POST", path: "", body: createBodyOf(values) }) as RiskRecordView | undefined;
      if (created) navigate(riskPathOf(created.id));
      return;
    }
    const change = changeBodyOf(values, risk);
    if (change === undefined) {
      navigate(riskPathOf(risk.id));
      return;
    }
    const saved = await write.send({ method: "PATCH", path: `/${risk.id}`, body: change, ifMatch: risk.version });
    if (saved !== undefined) navigate(riskPathOf(risk.id));
  }

  const message = write.failure && riskSaveMessage(write.failure, editing ? "updateRisk" : "createRisk");
  const refusedField = write.failure?.kind === "bad_request" ? formFieldOf(write.failure.field) : undefined;
  const errorOf = (name: RiskFieldName) => problems[name] ?? (refusedField === name ? message?.lines[0] : undefined);
  const field = (name: RiskFieldName) => ({
    label: RISK_FIELD_LABELS[name], required: requiredRiskFields(editing).includes(name), error: errorOf(name), value: values[name],
    onChange: (value: string) => set(name, value),
    controlRef: (element: FieldControl | null) => { controls.current[name] = element; },
  });
  const longText = (name: "description" | "actions") => (risk?.maskedFields.includes(name)
    ? <div className="form-field"><span className="form-label">{RISK_FIELD_LABELS[name]}</span><MaskedValue /></div>
    : <TextArea {...field(name)} />);

  return (
    <form data-testid="risk-form" aria-label={editing ? "Edit risk" : "New risk"} noValidate className="risk-form"
      onSubmit={(event) => { event.preventDefault(); void save(); }}>
      <FormSection title="About the risk">
        <FieldGrid narrow={narrow}>
          <TextInput {...field("title")} />
          <SelectField {...field("category")} choices={categoryChoices(settings, risk?.category)} placeholder="Choose a category" />
        </FieldGrid>
        <div className="risk-long-text">
          {longText("description")}
          {longText("actions")}
        </div>
      </FormSection>
      <FormSection title="Rating">
        <FieldGrid narrow={narrow}>
          <SelectField {...field("likelihood")} choices={SCALE_CHOICES} placeholder="Choose a likelihood" />
          <SelectField {...field("consequence")} choices={SCALE_CHOICES} placeholder="Choose a consequence" />
          <RiskRatingPreview likelihood={values.likelihood} consequence={values.consequence} matrix={settings.matrix} />
        </FieldGrid>
      </FormSection>
      <FormSection title={editing ? "Who looks after it" : "Who can see it and who looks after it"}>
        <FieldGrid narrow={narrow}>
          <RiskOwnerField name={ownerName} error={errorOf("owner")}
            onChoose={editing ? undefined : (hubUser, displayName) => { set("owner", hubUser); setOwnerName(displayName); }} />
          {!editing && <SelectField {...field("team")} choices={TEAM_CHOICES} placeholder="Choose a team" />}
          {!editing && <SelectField {...field("sensitivity")} choices={SENSITIVITY_CHOICES} />}
        </FieldGrid>
      </FormSection>
      {!write.saving && message && refusedField === undefined && <FormProblem message={message} />}
      <ActionBar
        secondary={<SecondaryButton label="Cancel" onClick={() => navigate(risk ? riskPathOf(risk.id) : RISKS_PATH)} disabled={write.saving} />}
        primary={<SaveButton saving={write.saving} />}
      />
    </form>
  );
}

export function RiskForm({ id }: { id?: string }) {
  const client = useRiskClient();
  const { state, tryAgain } = useRegisterRead(`risk-form:${id ?? "new"}`, async () => ({
    settings: await client.getRiskSettings(),
    risk: id === undefined ? undefined : await client.getRisk(id),
  }));
  if (state.status === "failed" && state.kind === "not_found") return <NotFoundRecord />;
  return (
    <Page>
      <ReadStateView state={state} tryAgain={tryAgain}>
        {({ settings, risk }) => <Card><RiskFields settings={settings} risk={risk} /></Card>}
      </ReadStateView>
    </Page>
  );
}
