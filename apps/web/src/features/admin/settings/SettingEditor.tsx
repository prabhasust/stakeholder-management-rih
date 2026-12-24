// The editor of one setting, chosen by its kind (F-034 FR-010, FR-011, FR-012; admin-area-ui.md section 3). It holds nothing of
// its own: the card keeps the draft, so what was typed survives a refused save. The kinds and limits come from the definition
// the backend sent, so a setting added later to the catalogue gets its editor with no change here.
import { FormField, SelectField } from "../../../shared/theme-components/form-fields";
import { SecondaryButton } from "../../../shared/components/SecondaryButton";
import { WEEKDAYS } from "../../../../../../packages/settings-catalogue/kinds";
import type { AdminSettingView } from "../api/admin-client";
import { CHANNEL_WORDS, type SettingDraft } from "./setting-rules";

interface EditorProps {
  setting: AdminSettingView;
  draft: SettingDraft;
  onChange: (draft: SettingDraft) => void;
  /** The words that say what to change, shown under the field. */
  error?: string;
  disabled?: boolean;
}

const weekdayChoices = WEEKDAYS.map((day) => ({ value: day, label: `${day[0]!.toUpperCase()}${day.slice(1)}` }));

/** A whole-number input with its limits (days, months, minutes, percentage, whole-number). */
function NumberEditor({ setting, draft, onChange, error }: EditorProps & { draft: Extract<SettingDraft, { type: "text" }> }) {
  return (
    <FormField label={`New value${setting.unit === "" ? "" : ` (${setting.unit})`}`} error={error}
      control={(control) => (
        <input {...control} className="form-control" type="number" inputMode="numeric" step={1} min={setting.limits.min} max={setting.limits.max}
          value={draft.text} onChange={(event) => onChange({ type: "text", text: event.target.value })} />
      )} />
  );
}

/** A radio group of the allowed channels, less any the definition refuses (Risk escalated has no None). */
function ChannelEditor({ setting, draft, onChange, error, disabled }: EditorProps & { draft: Extract<SettingDraft, { type: "channel" }> }) {
  const refused = setting.limits.refused ?? [];
  const offered = (setting.limits.allowed ?? []).filter((code) => !refused.some((channel) => channel === code));
  return (
    <fieldset className="form-choices" disabled={disabled}>
      <legend>New channel</legend>
      {offered.map((code) => (
        <label key={code} className="form-choice">
          <input type="radio" name={`channel-${setting.key}`} value={code} checked={draft.code === code} onChange={() => onChange({ type: "channel", code })} />
          {CHANNEL_WORDS[code] ?? code}
        </label>
      ))}
      {error && <p className="form-error">{error}</p>}
    </fieldset>
  );
}

/** A day select and a time input, in Canberra time. */
function DayAndTimeEditor({ draft, onChange, error }: EditorProps & { draft: Extract<SettingDraft, { type: "day-and-time" }> }) {
  return (
    <>
      <SelectField label="Day" value={draft.day} onChange={(day) => onChange({ ...draft, day })} choices={weekdayChoices} />
      <FormField label="Time (Canberra time)" error={error}
        control={(control) => (
          <input {...control} className="form-control" type="time" value={draft.time} onChange={(event) => onChange({ ...draft, time: event.target.value })} />
        )} />
    </>
  );
}

/** Up to the definition's most items: a number input each for days, a text area each for text. */
function ListEditor({ setting, draft, onChange, error }: EditorProps & { draft: Extract<SettingDraft, { type: "list" }> }) {
  const { minItems = 1, maxItems = 5, itemMin = 0, itemMax = 0, itemKind } = setting.limits;
  const noun = itemKind === "days" ? "Day" : "Question";
  const change = (index: number, text: string) => onChange({ type: "list", items: draft.items.map((item, at) => (at === index ? text : item)) });
  return (
    <div className="form-stack">
      {draft.items.map((item, index) => (
        // The list is edited in place and items have no identity of their own, so the position is the key.
        <div key={index} className="form-stack">
          <FormField label={`${noun} ${index + 1}`}
            control={(control) => (itemKind === "days"
              ? <input {...control} className="form-control" type="number" step={1} min={itemMin} max={itemMax} value={item} onChange={(event) => change(index, event.target.value)} />
              : <textarea {...control} className="form-control form-text-area" rows={2} maxLength={itemMax} value={item} onChange={(event) => change(index, event.target.value)} />)} />
          {draft.items.length > minItems && (
            <SecondaryButton label="Remove" name={`Remove ${noun.toLowerCase()} ${index + 1}`} onClick={() => onChange({ type: "list", items: draft.items.filter((_, at) => at !== index) })} />
          )}
        </div>
      ))}
      {draft.items.length < maxItems && (
        <SecondaryButton label={`Add ${noun.toLowerCase()}`} onClick={() => onChange({ type: "list", items: [...draft.items, ""] })} />
      )}
      {error && <p className="form-error">{error}</p>}
    </div>
  );
}

export function SettingEditor(props: EditorProps) {
  const { setting, draft, onChange, error } = props;
  if (draft.type === "on-off") {
    return (
      <label className="form-choice">
        <input type="checkbox" role="switch" checked={draft.on} onChange={(event) => onChange({ type: "on-off", on: event.target.checked })} />
        On
      </label>
    );
  }
  if (draft.type === "channel") return <ChannelEditor {...props} draft={draft} />;
  if (draft.type === "day-and-time") return <DayAndTimeEditor {...props} draft={draft} />;
  if (draft.type === "list") return <ListEditor {...props} draft={draft} />;
  if (setting.kind === "fixed-text") {
    return (
      <FormField label="New text" error={error}
        control={(control) => (
          <textarea {...control} className="form-control form-text-area" rows={3} maxLength={setting.limits.maxLength} value={draft.text}
            onChange={(event) => onChange({ type: "text", text: event.target.value })} />
        )} />
    );
  }
  return <NumberEditor {...props} draft={draft} />;
}
