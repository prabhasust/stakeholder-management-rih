// The people of an interaction, as the form shows them (F-016 UI-02; FR-013, FR-015, FR-028): one row for each person and
// role. A person is found by name through the register's search (`searchStakeholders`, only people the user may open),
// added as a row, and given a role from the list of active roles. A second role for the same person is a second row
// ("Add another role"): a role belongs to the link, never to the person (D2).
// An external person is offered stakeholder-side roles and an internal person client-side roles (FR-015, T044).
import { useState } from "react";
import { RecordsProblem } from "../../shared/records/records-client";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { AiSuggestedMark } from "../../shared/components/AiSuggestedMark";
import { Icon } from "../../shared/components/Icon";
import type { StakeholderCard } from "../register/register-client";
import { SelectField, TextInput, type Choice } from "../../shared/theme-components/form-fields";
import { useRegisterClient } from "../register/register-session";
import type { ReferenceChoice } from "../register/useRegisterChoices";
import "./interactions.css";

/** One person on one role, as the form holds it. `key` tells rows apart; it is never sent. */
export interface PersonRow {
  key: string;
  personId: string;
  displayName: string;
  /** Whether the person is one of our staff: it decides which roles are offered. */
  personType: "external" | "internal";
  roleId: string;
  /** The name of the role held when the interaction was opened, so a retired role is still shown. */
  heldRoleName?: string;
  /** Shown under the person's role (F-018: the organisation on the date of a captured email or meeting). */
  organisationName?: string;
  /** F-015 FR-014: the shown role suggestion this row came from. It is sent with the row and never says a role source. */
  suggestionId?: string;
  /**
   * F-015: a suggested row is undecided until the person confirms the role, picks one or removes the row. An undecided row does not
   * count as having a role, so a save is stopped with W-19. The "AI suggested" mark shows while it is undecided and has a role.
   */
  undecided?: boolean;
}

type Found = { status: "none" } | { status: "found"; cards: readonly StakeholderCard[] } | { status: "failed" };

const MIN_SEARCH = 2;

export function PeopleGrid({ rows, onChange, roles, error, title = "People", searchLabel = "Find a person", onSuggestionRemoved }: {
  rows: readonly PersonRow[];
  onChange: (rows: PersonRow[]) => void;
  /** F-015: told when a suggested row is removed, so the form can send it as rejected. */
  onSuggestionRemoved?: (suggestionId: string) => void;
  /** The active roles; undefined while they are loading or could not be listed. */
  roles: readonly ReferenceChoice[] | undefined;
  error?: string;
  /** F-018: the capture review names the block and its search in its own words. */
  title?: string;
  searchLabel?: string;
}) {
  const client = useRegisterClient();
  const [keyword, setKeyword] = useState("");
  const [found, setFound] = useState<Found>({ status: "none" });

  async function search() {
    if (keyword.trim().length < MIN_SEARCH) return;
    try {
      const page = await client.searchStakeholders({ keyword: keyword.trim(), kind: "person", pageSize: 10 });
      setFound({ status: "found", cards: page.cards });
    } catch (failure) {
      // A search that fails says so; it is never shown as "no one found".
      if (!(failure instanceof RecordsProblem)) throw failure;
      setFound({ status: "failed" });
    }
  }

  function addPerson(card: StakeholderCard) {
    onChange([...rows, { key: crypto.randomUUID(), personId: card.id, displayName: card.displayName, personType: card.personType ?? "external", roleId: "" }]);
  }

  // Picking a role decides a suggested row: the role is then the person's own, not the AI's.
  const setRole = (key: string, roleId: string) => onChange(rows.map((row) => (row.key === key ? { ...row, roleId, undecided: false } : row)));
  const confirm = (key: string) => onChange(rows.map((row) => (row.key === key ? { ...row, undecided: false } : row)));
  const addAnotherRole = (row: PersonRow) => {
    const at = rows.findIndex((candidate) => candidate.key === row.key);
    const another: PersonRow = { key: crypto.randomUUID(), personId: row.personId, displayName: row.displayName, personType: row.personType, roleId: "" };
    onChange([...rows.slice(0, at + 1), another, ...rows.slice(at + 1)]);
  };
  const remove = (key: string) => {
    const gone = rows.find((row) => row.key === key);
    if (gone?.suggestionId !== undefined) onSuggestionRemoved?.(gone.suggestionId);
    onChange(rows.filter((row) => row.key !== key));
  };

  /** The roles of the person's side. A role the row holds that the list no longer offers is still shown, marked retired. */
  const choicesFor = (row: PersonRow): readonly Choice[] => {
    const side = row.personType === "internal" ? "client" : "stakeholder";
    const offered = (roles ?? []).filter((role) => role.side === side);
    if (row.roleId === "" || offered.some((role) => role.value === row.roleId)) return offered;
    // With no list yet there is no way to tell that a role is retired, so it is only named.
    const name = row.heldRoleName ?? "Role";
    return [...offered, { value: row.roleId, label: roles === undefined ? name : `${name} (retired)` }];
  };

  return (
    <fieldset data-testid="people-grid" className="interaction-group">
      <legend>{title}</legend>
      {/* Not a form of its own (a form may not hold a form), so Enter here searches and never saves the interaction. */}
      <div
        role="search" aria-label="Search for people" className="interaction-row interaction-row-end interaction-find"
        onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); void search(); } }}
      >
        <TextInput label={searchLabel} value={keyword} onChange={setKeyword} />
        <SecondaryButton label="Search" onClick={() => void search()} />
      </div>
      {found.status === "failed" && <p role="status">The hub could not search right now. Try again.</p>}
      {found.status === "found" && found.cards.length === 0 && <p role="status">No one found. Check the spelling.</p>}
      {found.status === "found" && found.cards.length > 0 && (
        <ul aria-label="People found" className="interaction-list">
          {found.cards.map((card) => (
            <li key={card.id}>
              <SecondaryButton label={`Add ${card.displayName}`} onClick={() => addPerson(card)} />
            </li>
          ))}
        </ul>
      )}
      {rows.length > 0 && (
        <ul aria-label="People on this interaction" className="interaction-list">
          {rows.map((row) => (
            <li key={row.key} className="interaction-row interaction-row-end interaction-person">
              <SelectField
                label={`Role for ${row.displayName}`} value={row.roleId} onChange={(roleId) => setRole(row.key, roleId)}
                choices={choicesFor(row)} placeholder="Choose a role" hint={row.organisationName}
              />
              {row.undecided === true && row.roleId !== "" && (
                <>
                  <AiSuggestedMark id={`ai-suggested-${row.key}`} />
                  <SecondaryButton label="Confirm" name={`Confirm the suggested role for ${row.displayName}`} onClick={() => confirm(row.key)} />
                </>
              )}
              <SecondaryButton label="Add another role" name={`Add another role for ${row.displayName}`} onClick={() => addAnotherRole(row)} />
              <SecondaryButton label="Remove" name={`Remove ${row.displayName}`} onClick={() => remove(row.key)} />
            </li>
          ))}
        </ul>
      )}
      {error && (
        <p role="alert" data-testid="field-error" className="form-error">
          <Icon name="error" />
          {error}
        </p>
      )}
    </fieldset>
  );
}
