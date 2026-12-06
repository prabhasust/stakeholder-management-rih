// The chips row of a record page (F-050 FR-054, UI-22): topic chips and role chips under the name. A role chip says
// "<Role> · <count>" and never that the role is the person's own (D2). The "Add" chip control is drawn only when the record
// allows `edit` and a merged feature has given a door to add through; with neither, there is nothing to press.
import { Chip } from "../components/Chip";
import "./records.css";

export interface RoleSeen {
  name: string;
  count: number;
  lastDate: string;
}

interface ChipsRowProps {
  topics: readonly string[];
  roles: readonly RoleSeen[];
  /** The record's `allowedActions`. */
  allowedActions: readonly string[];
  /** The door a merged feature gives for adding a chip. None is merged in this build. */
  addDoor?: { run: () => void };
}

export function ChipsRow({ topics, roles, allowedActions, addDoor }: ChipsRowProps) {
  const canAdd = addDoor !== undefined && allowedActions.includes("edit");
  return (
    <div className="chips-row" data-testid="chips-row">
      {topics.map((topic) => <Chip key={`topic-${topic}`} kind="topic" label={topic} />)}
      {roles.map((role) => <Chip key={`role-${role.name}`} kind="role" roleName={role.name} count={role.count} lastDate={role.lastDate} />)}
      {canAdd && <button type="button" className="chip chip-add" onClick={addDoor.run}>Add</button>}
    </div>
  );
}
