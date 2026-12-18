// F-025 T069 (FR-011, FR-012; contracts/relationship-screens-ui.md UI-02): the filters of the priority list and map: owner
// (F-014's owner picker), role, organisation and relationship status. The filters in force are also said in words under the
// bar, so they are never only a chosen value in a control. Role and organisation are read through the register's doors.
import { useRef, useState } from "react";
import { RELATIONSHIP_STATUS_TONES } from "../../shared/components/status-tones";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { FilterSelect } from "../../shared/theme-components/FilterSelect";
import { OwnerPicker } from "../register/OwnerPicker";
import { useOrganisationChoices, useReferenceChoices, type ChoicesState } from "../register/useRegisterChoices";
import type { AssessedStatus, PriorityFilters } from "./relationship-client";
import "./relationships.css";

/** The filters as the screen holds them: the owner keeps the name that was chosen, so the words can say it. */
export interface PriorityFilterState {
  owner?: { id: string; name: string };
  role?: string;
  organisation?: string;
  relationshipStatus?: AssessedStatus;
  power?: number;
  interest?: number;
}

export const NO_FILTERS: PriorityFilterState = {};
const ASSESSED: readonly AssessedStatus[] = ["strong", "steady", "cooling", "at-risk"];

/** What the door is asked: only the filters that are set. */
export function queryOf(state: PriorityFilterState): PriorityFilters {
  const { owner, ...rest } = state;
  const query: PriorityFilters = { ...rest };
  if (owner !== undefined) query.owner = owner.id;
  return query;
}

const labelOf = (choices: ChoicesState, value: string | undefined) =>
  choices.status === "ready" ? choices.choices.find((choice) => choice.value === value)?.label : undefined;

/** "Owner Test Person, role Lead" or "No filters". */
export function filterWords(state: PriorityFilterState, roles: ChoicesState, organisations: ChoicesState): string {
  const parts: string[] = [];
  if (state.owner !== undefined) parts.push(`owner ${state.owner.name}`);
  if (state.role !== undefined) parts.push(`role ${labelOf(roles, state.role) ?? "chosen"}`);
  if (state.organisation !== undefined) parts.push(`organisation ${labelOf(organisations, state.organisation) ?? "chosen"}`);
  if (state.relationshipStatus !== undefined) parts.push(`relationship status ${RELATIONSHIP_STATUS_TONES[state.relationshipStatus].word}`);
  if (state.power !== undefined) parts.push(`power ${state.power}`);
  if (state.interest !== undefined) parts.push(`interest ${state.interest}`);
  if (parts.length === 0) return "No filters.";
  const sentence = parts.join(", ");
  return `Filters: ${sentence.charAt(0).toUpperCase()}${sentence.slice(1)}.`;
}

type FilterField = "owner" | "role" | "organisation" | "status";

interface PriorityFilterBarProps {
  value: PriorityFilterState;
  onChange: (next: PriorityFilterState) => void;
  /** Which filters the screen offers. The heat map takes owner and role only (contract getHeatMap). */
  fields?: readonly FilterField[];
}

const ALL_FIELDS: readonly FilterField[] = ["owner", "role", "organisation", "status"];

export function PriorityFilterBar({ value, onChange, fields = ALL_FIELDS }: PriorityFilterBarProps) {
  const roles = useReferenceChoices("role");
  const organisations = useOrganisationChoices();
  const [choosingOwner, setChoosingOwner] = useState(false);
  const chosenName = useRef("");

  const choicesOf = (state: ChoicesState) => (state.status === "ready" ? state.choices : []);
  const set = (change: Partial<PriorityFilterState>) => onChange({ ...value, ...change });

  return (
    <>
      <div className="relationship-filters compact-controls" role="group" aria-label="Filters" data-testid="priority-filters">
        {fields.includes("owner") && (
          // Owner, 15 Dec 2026: the word over the button, as the selects have their labels, so the row lines up.
          <div className="relationship-owner-filter">
            <span className="relationship-filter-label">Owner</span>
            <span className="relationship-owner-buttons filter-value-button">
              <SecondaryButton label={value.owner === undefined ? "Owner: Any" : `Owner: ${value.owner.name}`} onClick={() => setChoosingOwner(true)} />
              {value.owner !== undefined && <SecondaryButton label="Clear owner" onClick={() => set({ owner: undefined })} />}
            </span>
          </div>
        )}
        {fields.includes("role") && <FilterSelect label="Role" value={value.role} options={choicesOf(roles)} onChange={(role) => set({ role })} />}
        {fields.includes("organisation") && (
          <FilterSelect label="Organisation" value={value.organisation} options={choicesOf(organisations)} onChange={(organisation) => set({ organisation })} />
        )}
        {fields.includes("status") && (
          <FilterSelect
            label="Relationship status"
            value={value.relationshipStatus}
            options={ASSESSED.map((status) => ({ value: status, label: RELATIONSHIP_STATUS_TONES[status].word }))}
            onChange={(status) => set({ relationshipStatus: status as AssessedStatus | undefined })}
          />
        )}
        {(value.power !== undefined || value.interest !== undefined) && (
          <SecondaryButton label="Clear power and interest" onClick={() => set({ power: undefined, interest: undefined })} />
        )}
      </div>
      <p className="relationship-filter-words" data-testid="priority-filter-words">{filterWords(value, roles, organisations)}</p>
      {choosingOwner && (
        <OwnerPicker
          title="Filter by owner"
          confirmLabel="Apply"
          onName={(name) => { chosenName.current = name; }}
          onChoose={async (id) => { set({ owner: { id, name: chosenName.current } }); setChoosingOwner(false); }}
          onClose={() => setChoosingOwner(false)}
        />
      )}
    </>
  );
}
