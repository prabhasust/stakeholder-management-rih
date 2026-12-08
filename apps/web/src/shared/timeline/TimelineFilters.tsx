// The filters of the timeline (F-016 contracts/timeline-building-block.md TB-02, TB-W6; FR-012): a labelled control for
// each filter (type, role, topic, person, owner, a date range and a keyword), the filters that are on said in words
// above the entries, and "Clear all filters". The choices a control offers come only from the backend's filter-choices
// door, which works them out over entries the user may open, so no control names a person, role or topic the user
// cannot see (FS-ACC-03). The chosen filters live in the block's memory only: never in the address or in storage (T-12).
// When the door says its lists are not complete, the controls say so, so a missing name is not read as "none".
import { useEffect, useId, useState, type ReactNode } from "react";
import { SecondaryButton } from "../components/SecondaryButton";
import { formatDate } from "../format/date-time";
import type { FilterChoices, TimelineFilterValues } from "./timeline-client";
import "../theme-components/form.css";
import "./timeline.css";

interface Option {
  value: string;
  label: string;
}

/** A name with "(retired)" after it when it is no longer offered for new records, so an old entry is still findable. */
const named = (value: { name: string; retired: boolean }) => (value.retired ? `${value.name} (retired)` : value.name);

/** A calendar day ("2026-06-01") as the hub writes dates ("1 Jun 2026"). Noon UTC is the same day in Canberra. */
const dayInWords = (day: string) => formatDate(`${day}T02:00:00Z`);

/** The active filters in words, for example "Showing meetings with Regulator, from 1 Jun 2026 to 30 Nov 2026". */
export function filterSummaryOf(values: TimelineFilterValues, choices: FilterChoices | undefined): string | undefined {
  if (Object.values(values).every((value) => value === undefined || value === "")) return undefined;
  const nameOf = <T extends { id: string; name: string } | null>(list: readonly T[] | undefined, id: string) =>
    list?.find((item) => item !== null && item.id === id)?.name ?? id;
  const type = values.type === undefined ? undefined : choices?.types.find((candidate) => candidate.code === values.type)?.name ?? values.type;
  let words = `Showing ${type === undefined ? "interactions" : `${type.toLowerCase()}s`}`;
  if (values.role !== undefined) words += ` with ${nameOf(choices?.roles, values.role)}`;
  if (values.topic !== undefined) words += ` about ${nameOf(choices?.topics, values.topic)}`;
  if (values.person !== undefined) words += ` including ${choices?.people.find((person) => person.id === values.person)?.displayName ?? "one person"}`;
  if (values.owner !== undefined) words += ` owned by ${choices?.owners.find((owner) => owner.id === values.owner)?.displayName ?? "one person"}`;
  if (values.q !== undefined) words += ` containing "${values.q}"`;
  if (values.from !== undefined && values.to !== undefined) words += `, from ${dayInWords(values.from)} to ${dayInWords(values.to)}`;
  else if (values.from !== undefined) words += `, from ${dayInWords(values.from)}`;
  else if (values.to !== undefined) words += `, up to ${dayInWords(values.to)}`;
  return words;
}

function Labelled({ label, children }: { label: string; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div className="form-field">
      <label htmlFor={id} className="form-label">{label}</label>
      {children(id)}
    </div>
  );
}

function Choose({ label, anyWord, options, value, onChange }: {
  label: string; anyWord: string; options: readonly Option[]; value: string | undefined; onChange: (value: string | undefined) => void;
}) {
  return (
    <Labelled label={label}>
      {(id) => (
        <select id={id} className="form-control" value={value ?? ""} onChange={(event) => onChange(event.target.value === "" ? undefined : event.target.value)}>
          <option value="">{anyWord}</option>
          {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      )}
    </Labelled>
  );
}

interface TimelineFiltersProps {
  /** What the controls offer. Without it no control is shown, only the words and "Clear all filters". */
  choices?: FilterChoices;
  values?: TimelineFilterValues;
  onChange?: (values: TimelineFilterValues) => void;
  /** The active filters in words. */
  summary?: string;
  onClearAll?: () => void;
}

export function TimelineFilters({ choices, values = {}, onChange, summary, onClearAll }: TimelineFiltersProps) {
  // The keyword is applied on Enter or when the box is left, so each key press is not a request.
  const [keyword, setKeyword] = useState(values.q ?? "");
  useEffect(() => setKeyword(values.q ?? ""), [values.q]);
  const set = (name: keyof TimelineFilterValues) => (value: string | undefined) => {
    const next = { ...values };
    if (value === undefined || value === "") delete next[name];
    else next[name] = value;
    onChange?.(next);
  };
  const applyKeyword = () => {
    const text = keyword.trim();
    if (text !== (values.q ?? "")) set("q")(text === "" ? undefined : text);
  };

  return (
    <div>
      {choices !== undefined && onChange !== undefined && (
        <fieldset className="timeline-filters">
          <legend>Filter the history</legend>
          <Choose label="Type" anyWord="Any type" value={values.type} onChange={set("type")}
            options={choices.types.map((type) => ({ value: type.code, label: named(type) }))} />
          <Choose label="Role" anyWord="Any role" value={values.role} onChange={set("role")}
            options={choices.roles.filter((role) => role !== null).map((role) => ({ value: role.id, label: named(role) }))} />
          <Choose label="Topic" anyWord="Any topic" value={values.topic} onChange={set("topic")}
            options={choices.topics.filter((topic) => topic !== null).map((topic) => ({ value: topic.id, label: named(topic) }))} />
          <Choose label="Person" anyWord="Anyone" value={values.person} onChange={set("person")}
            options={choices.people.map((person) => ({ value: person.id, label: person.displayName }))} />
          <Choose label="Owner" anyWord="Any owner" value={values.owner} onChange={set("owner")}
            options={choices.owners.map((owner) => ({ value: owner.id, label: owner.displayName }))} />
          <Labelled label="From">{(id) => <input id={id} className="form-control" type="date" value={values.from ?? ""} onChange={(event) => set("from")(event.target.value)} />}</Labelled>
          <Labelled label="To">{(id) => <input id={id} className="form-control" type="date" value={values.to ?? ""} onChange={(event) => set("to")(event.target.value)} />}</Labelled>
          <Labelled label="Keyword">
            {(id) => (
              <input
                id={id} className="form-control" type="text" maxLength={100} value={keyword} onChange={(event) => setKeyword(event.target.value)} onBlur={applyKeyword}
                onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); applyKeyword(); } }}
              />
            )}
          </Labelled>
        </fieldset>
      )}
      {choices?.complete === false && <p>These filter lists do not show every choice.</p>}
      {summary !== undefined && (
        <div data-testid="timeline-filters">
          <p>{summary}</p>
          {onClearAll && <SecondaryButton label="Clear all filters" onClick={onClearAll} />}
        </div>
      )}
    </div>
  );
}
