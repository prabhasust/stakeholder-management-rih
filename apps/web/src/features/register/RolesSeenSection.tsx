// Roles seen on a person's page (F-014 FR-016; UI-02): each role the person has been linked with, how many times and
// the last date, worked out from the links when the page is read. A retired role is still shown, marked "Retired".
import { formatDate } from "../../shared/format/date-time";
import type { RoleSeen } from "./register-client";

export function RolesSeenSection({ roles }: { roles: readonly RoleSeen[] }) {
  return (
    <section data-testid="roles-seen">
      <h3>Roles seen</h3>
      {roles.length === 0 ? <p>No roles seen yet.</p> : (
        <ul>
          {roles.map((role) => (
            <li key={role.roleId} data-role-id={role.roleId}>
              {role.roleName}{role.retired ? " (Retired)" : ""}: {role.count} {role.count === 1 ? "time" : "times"}, last on {formatDate(role.lastDate)}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
