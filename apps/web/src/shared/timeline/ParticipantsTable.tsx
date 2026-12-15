// "Participants and roles" of one interaction (design-system.md 12.1; F-016 FR-002, FR-018): who took part, their
// organisation on the day and the role each held in it. A role belongs to the link, never to the person (D2), which the
// line under the table says. It shows only the people it is given: no count of others and no placeholder (FR-010).
import { RoleChip } from "../components/RoleChip";
import "../components/primitives.css";
import "./timeline.css";

export interface Participant {
  id: string;
  displayName: string;
  organisationName: string | null;
  roles: ReadonlyArray<{ id: string; name: string }>;
}

interface ParticipantsTableProps {
  people: readonly Participant[];
  /** What a person with no role says, on a draft. Left out where every person has one. */
  noRoleWords?: string;
}

export function ParticipantsTable({ people, noRoleWords }: ParticipantsTableProps) {
  return (
    <>
      <div className="timeline-participants">
        <table>
          <caption>Participants and roles</caption>
          <thead>
            <tr>
              <th scope="col">Participant</th>
              <th scope="col">Organisation</th>
              <th scope="col">Role in this interaction</th>
            </tr>
          </thead>
          <tbody>
            {people.map((person) => (
              <tr key={person.id}>
                <th scope="row">{person.displayName}</th>
                <td>{person.organisationName}</td>
                <td>
                  <span className="timeline-row">
                    {person.roles.map((role) => <RoleChip key={role.id} roleName={role.name} />)}
                    {person.roles.length === 0 && noRoleWords}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="timeline-note">Roles apply to this interaction.</p>
    </>
  );
}
