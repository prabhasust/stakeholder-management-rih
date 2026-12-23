// F-030 T033 (FR-005, FR-011; contracts/briefing-page-ui.md section 3 "Before generating"): the time frame and the role filter, with the
// defaults "Last 6 months" and "All roles". It sits in the page, not a dialog. Only stakeholder-side roles are offered.
import { useState } from "react";
import { PrimaryButton } from "../../shared/components/PrimaryButton";
import { Card } from "../../shared/theme-components/Card";
import { SelectField } from "../../shared/theme-components/form-fields";
import type { TimeFrame } from "./api/briefing-client";
import { TIME_FRAME_WORDS } from "./briefing-messages";

export interface RoleChoice { id: string; name: string }
export interface Filters { timeFrame: TimeFrame; roleIds: string[] }

const FRAMES = (Object.keys(TIME_FRAME_WORDS) as TimeFrame[]).map((frame) => ({ value: frame, label: TIME_FRAME_WORDS[frame] }));

export function FilterForm({ roles, onGenerate, disabled = false }: { roles: readonly RoleChoice[]; onGenerate: (filters: Filters) => void; disabled?: boolean }) {
  const [timeFrame, setTimeFrame] = useState<TimeFrame>("last-6-months");
  const [chosen, setChosen] = useState<string[]>([]);
  const allRoles = chosen.length === 0;
  const toggle = (id: string) => setChosen((now) => (now.includes(id) ? now.filter((one) => one !== id) : [...now, id]));
  return (
    <Card title="What to include" icon="briefings">
      <form role="form" aria-label="Briefing filters" className="form-stack" onSubmit={(event) => event.preventDefault()}>
        <SelectField label="Time frame" value={timeFrame} choices={FRAMES} onChange={(value) => setTimeFrame(value as TimeFrame)} />
        <fieldset className="form-choices">
          <legend>Roles</legend>
          <label className="form-choice"><input type="checkbox" checked={allRoles} onChange={() => setChosen([])} /> All roles</label>
          {roles.map((role) => <label key={role.id} className="form-choice"><input type="checkbox" checked={chosen.includes(role.id)} onChange={() => toggle(role.id)} /> {role.name}</label>)}
        </fieldset>
        <div className="action-bar">
          <PrimaryButton label="Generate" disabled={disabled} onClick={() => onGenerate({ timeFrame, roleIds: chosen })} />
        </div>
      </form>
    </Card>
  );
}
