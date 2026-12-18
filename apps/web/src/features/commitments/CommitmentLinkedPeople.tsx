// The people a new commitment is linked to, each with the role they held (F-021 UI-02 S-4, FR-001, FR-003). They come from the
// interaction or the timeline the form was opened from, or are added here by searching (T119). Each can be removed before
// saving; one that arrives with no role (a person from a timeline) asks for one, from the hub's role list.
import { useEffect, useState } from "react";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { SelectField, type Choice } from "../../shared/theme-components/form-fields";
import { useRegisterClient } from "../register/register-session";
import type { FoundRecord } from "../risks/RecordSearch";
import type { StartingPerson } from "./commitment-hand-over";
import { PersonRolePicker } from "./PersonRolePicker";

/** One person with one role. A person who held two roles is two entries. */
export interface LinkedEntry extends StartingPerson {
  key: string;
}

export function CommitmentLinkedPeople({ entries, onChange, error }: {
  entries: readonly LinkedEntry[];
  onChange: (entries: LinkedEntry[]) => void;
  error?: string;
}) {
  const client = useRegisterClient();
  const [roles, setRoles] = useState<Choice[]>([]);
  const needsRoles = entries.some((entry) => entry.roleId === "");
  const [searched, setSearched] = useState<FoundRecord>();
  const [searchedRole, setSearchedRole] = useState({ roleId: "", roleName: "" });
  const [addProblem, setAddProblem] = useState<string>();

  useEffect(() => {
    if (!needsRoles || roles.length > 0) return undefined;
    let current = true;
    client.listReferenceValues("role", { pageSize: 100 })
      .then((page) => { if (current) setRoles(page.values.filter((value) => value.active).map((value) => ({ value: value.id, label: value.name }))); })
      .catch(() => undefined);
    return () => { current = false; };
  }, [client, needsRoles, roles.length]);

  // A person started from a timeline arrives with an id and no name: the name is read from the register's card.
  const unnamed = entries.filter((entry) => entry.displayName === "").map((entry) => entry.personId).join(",");
  useEffect(() => {
    if (unnamed === "") return undefined;
    let current = true;
    Promise.all(unnamed.split(",").map(async (personId) => [personId, (await client.getPersonCard(personId)).displayName] as const))
      .then((names) => {
        if (current) onChange(entries.map((entry) => ({ ...entry, displayName: names.find(([personId]) => personId === entry.personId)?.[1] ?? entry.displayName })));
      })
      .catch(() => undefined);
    return () => { current = false; };
    // Asked again only when the set of unnamed people changes; `entries` and `onChange` change on every render.
  }, [client, unnamed]);

  const choose = (key: string, roleId: string) => onChange(entries.map((entry) => (
    entry.key === key ? { ...entry, roleId, roleName: roles.find((role) => role.value === roleId)?.label ?? "" } : entry
  )));

  // A person found by searching joins the list with the role chosen beside them. The same person may be added again with
  // another role, as a person who held two roles on an interaction is two entries.
  const add = () => {
    if (searched === undefined || searchedRole.roleId === "") {
      setAddProblem(searched === undefined ? "Search for a person and choose them." : "Choose a role for the person.");
      return;
    }
    setAddProblem(undefined);
    onChange([...entries, {
      personId: searched.id, displayName: searched.name, roleId: searchedRole.roleId, roleName: searchedRole.roleName,
      key: `${searched.id}-${searchedRole.roleId}-${entries.length}-${Date.now()}`,
    }]);
    setSearched(undefined);
    setSearchedRole({ roleId: "", roleName: "" });
  };

  return (
    <div className="form-field" data-testid="commitment-linked-people">
      <span className="form-label">Linked people</span>
      <ul className="commitment-names">
        {entries.map((entry) => (
          <li key={entry.key} data-testid="commitment-linked-person">
            <span>{entry.displayName}</span>
            {entry.roleId === ""
              ? <SelectField label={`Role for ${entry.displayName}`} value="" choices={roles} placeholder="Choose a role" onChange={(roleId) => choose(entry.key, roleId)} />
              : <span data-testid="commitment-linked-role">{entry.roleName}</span>}
            <SecondaryButton label={`Remove ${entry.displayName}`} onClick={() => onChange(entries.filter((other) => other.key !== entry.key))} />
          </li>
        ))}
      </ul>
      <div data-testid="commitment-add-linked-person">
        <PersonRolePicker person={searched} role={searchedRole.roleId} onPerson={setSearched} onRole={(roleId, roleName) => setSearchedRole({ roleId, roleName })} />
        {searched !== undefined && <SecondaryButton label="Add person" onClick={add} />}
        {addProblem !== undefined && <p className="form-error" role="alert" data-testid="commitment-add-linked-problem">{addProblem}</p>}
      </div>
      {error !== undefined && <p className="form-error" data-testid="field-error" role="alert">{error}</p>}
    </div>
  );
}
