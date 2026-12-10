// Choosing a person and the role they hold on a commitment (F-021 FR-001, FR-025): search the people the user may open, choose
// one, then a role of the person's side. The role belongs to the link, never to the person. Used by the "Link a person" dialog
// on the page and by the "Linked people" field of the form S-4, so both search the same way.
import { useEffect, useId, useState } from "react";
import { useRegisterClient } from "../register/register-session";
import { RecordSearch, type FoundRecord } from "../risks/RecordSearch";

export interface RoleChoice { id: string; name: string; side: "stakeholder" | "client" | undefined }

/** Which side of roles fits a person: external people have stakeholder roles, internal people client roles. */
const sideOf = (person: FoundRecord) => (person.personType === "internal" ? "client" : "stakeholder");

interface PersonRolePickerProps {
  person: FoundRecord | undefined;
  role: string;
  /** The words on the role field; F-024's document dialog says "Role", as the link is to a document. */
  roleLabel?: string;
  /** Choosing another person clears the role, so a role of the wrong side is never kept. */
  onPerson: (person: FoundRecord | undefined) => void;
  onRole: (roleId: string, roleName: string) => void;
}

export function PersonRolePicker({ person, role, roleLabel = "Role on this commitment", onPerson, onRole }: PersonRolePickerProps) {
  const register = useRegisterClient();
  const [roles, setRoles] = useState<RoleChoice[]>([]);
  const roleId = useId();

  useEffect(() => {
    let current = true;
    register.listReferenceValues("role", { pageSize: 100 })
      .then((page) => { if (current) setRoles(page.values.filter((value) => value.active).map((value) => ({ id: value.id, name: value.name, side: value.side }))); })
      .catch(() => undefined);
    return () => { current = false; };
  }, [register]);

  async function findPeople(keyword: string): Promise<FoundRecord[]> {
    const page = await register.searchStakeholders({ keyword, kind: "person" });
    return page.cards.map((card) => ({ id: card.id, name: card.displayName, personType: card.personType }));
  }

  const fitting = person === undefined ? [] : roles.filter((each) => each.side === sideOf(person));
  return (
    <>
      <RecordSearch label="Search people" search={findPeople} chosen={person} onChoose={(found) => { onPerson(found); onRole("", ""); }} />
      {person !== undefined && (
        <div className="commitment-field">
          <label htmlFor={roleId}>{roleLabel}</label>
          <select id={roleId} value={role} onChange={(event) => onRole(event.target.value, fitting.find((each) => each.id === event.target.value)?.name ?? "")}>
            <option value="">Choose a role</option>
            {fitting.map((each) => <option key={each.id} value={each.id}>{each.name}</option>)}
          </select>
        </div>
      )}
    </>
  );
}
