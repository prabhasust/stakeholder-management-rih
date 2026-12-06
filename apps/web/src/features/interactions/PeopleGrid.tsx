// The people of an interaction, as the form shows them (F-016 UI-02; FR-013, FR-015, FR-028): one row for each person and
// role. A person is found by name through the register's search (`searchStakeholders`, only people the user may open),
// added as a row, and given a role from the list of active roles. A second role for the same person is a second row
// ("Add another role"): a role belongs to the link, never to the person (D2).
// ASSUMPTION (T023): the register's role list does not say which side a role is on, so every active role is offered and a
// role on the wrong side of the person is refused by the door (`people`), which the form says in words beside the grid.
import { useState } from "react";
import { RecordsProblem } from "../../shared/records/records-client";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import type { StakeholderCard } from "../register/register-client";
import { SelectField, TextField, type Choice } from "../register/register-form-parts";
import { useRegisterClient } from "../register/register-session";

/** One person on one role, as the form holds it. `key` tells rows apart; it is never sent. */
export interface PersonRow {
  key: string;
  personId: string;
  displayName: string;
  roleId: string;
  /** The name of the role held when the interaction was opened, so a retired role is still shown. */
  heldRoleName?: string;
}

type Found = { status: "none" } | { status: "found"; cards: readonly StakeholderCard[] } | { status: "failed" };

const MIN_SEARCH = 2;

export function PeopleGrid({ rows, onChange, roles, error }: {
  rows: readonly PersonRow[];
  onChange: (rows: PersonRow[]) => void;
  roles: readonly Choice[];
  error?: string;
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
    onChange([...rows, { key: crypto.randomUUID(), personId: card.id, displayName: card.displayName, roleId: "" }]);
  }

  const setRole = (key: string, roleId: string) => onChange(rows.map((row) => (row.key === key ? { ...row, roleId } : row)));
  const addAnotherRole = (row: PersonRow) => {
    const at = rows.findIndex((candidate) => candidate.key === row.key);
    const another: PersonRow = { key: crypto.randomUUID(), personId: row.personId, displayName: row.displayName, roleId: "" };
    onChange([...rows.slice(0, at + 1), another, ...rows.slice(at + 1)]);
  };
  const remove = (key: string) => onChange(rows.filter((row) => row.key !== key));

  /** A role the row holds that the list no longer offers is still shown, marked retired. */
  const choicesFor = (row: PersonRow): readonly Choice[] =>
    row.roleId === "" || roles.some((role) => role.value === row.roleId) ? roles : [...roles, { value: row.roleId, label: `${row.heldRoleName ?? "Role"} (retired)` }];

  return (
    <fieldset data-testid="people-grid" style={{ display: "flex", flexDirection: "column", gap: "var(--space-1)" }}>
      <legend style={{ fontWeight: "bold" }}>People</legend>
      {/* Not a form of its own (a form may not hold a form), so Enter here searches and never saves the interaction. */}
      <div
        role="search" aria-label="Search for people" style={{ display: "flex", gap: "var(--space-1)", alignItems: "end" }}
        onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); void search(); } }}
      >
        <TextField label="Find a person" value={keyword} onChange={setKeyword} />
        <button type="button" onClick={() => void search()}>Search</button>
      </div>
      {found.status === "failed" && <p role="status">The hub could not search right now. Try again.</p>}
      {found.status === "found" && found.cards.length === 0 && <p role="status">No one found. Check the spelling.</p>}
      {found.status === "found" && found.cards.length > 0 && (
        <ul aria-label="People found" style={{ listStyle: "none", margin: 0, padding: 0 }}>
          {found.cards.map((card) => (
            <li key={card.id}>
              <SecondaryButton label={`Add ${card.displayName}`} onClick={() => addPerson(card)} />
            </li>
          ))}
        </ul>
      )}
      {rows.length > 0 && (
        <ul aria-label="People on this interaction" style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: "var(--space-1)" }}>
          {rows.map((row) => (
            <li key={row.key} style={{ display: "flex", gap: "var(--space-1)", alignItems: "end", flexWrap: "wrap" }}>
              <SelectField
                label={`Role for ${row.displayName}`} value={row.roleId} onChange={(roleId) => setRole(row.key, roleId)}
                choices={choicesFor(row)} placeholder="Choose a role"
              />
              <SecondaryButton label={`Add another role for ${row.displayName}`} onClick={() => addAnotherRole(row)} />
              <SecondaryButton label={`Remove ${row.displayName}`} onClick={() => remove(row.key)} />
            </li>
          ))}
        </ul>
      )}
      {error && <p role="alert" data-testid="field-error" style={{ color: "var(--color-status-risk)", margin: 0 }}>{error}</p>}
    </fieldset>
  );
}
