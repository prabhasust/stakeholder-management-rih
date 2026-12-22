// F-030 T033 (FR-005, FR-011; contracts/briefing-page-ui.md section 3 "Before generating"): the time frame and the role filter, with the
// defaults "Last 6 months" and "All roles". It sits in the page, not a dialog. Only stakeholder-side roles are offered.
import { useState } from "react";
import { PrimaryButton } from "../../shared/components/PrimaryButton";
import type { TimeFrame } from "./api/briefing-client";
import { TIME_FRAME_WORDS } from "./briefing-messages";

export interface RoleChoice { id: string; name: string }
export interface Filters { timeFrame: TimeFrame; roleIds: string[] }

const FRAMES = Object.keys(TIME_FRAME_WORDS) as TimeFrame[];

export function FilterForm({ roles, onGenerate, disabled = false }: { roles: readonly RoleChoice[]; onGenerate: (filters: Filters) => void; disabled?: boolean }) {
  const [timeFrame, setTimeFrame] = useState<TimeFrame>("last-6-months");
  const [chosen, setChosen] = useState<string[]>([]);
  const allRoles = chosen.length === 0;
  const toggle = (id: string) => setChosen((now) => (now.includes(id) ? now.filter((one) => one !== id) : [...now, id]));
  return (
    <form role="form" aria-label="Briefing filters" className="briefing-filters" onSubmit={(event) => event.preventDefault()}>
      <div className="briefing-filter">
        <label htmlFor="briefing-time-frame">Time frame</label>
        <select id="briefing-time-frame" value={timeFrame} onChange={(event) => setTimeFrame(event.target.value as TimeFrame)}>
          {FRAMES.map((frame) => <option key={frame} value={frame}>{TIME_FRAME_WORDS[frame]}</option>)}
        </select>
      </div>
      <fieldset className="briefing-filter">
        <legend>Roles</legend>
        <label><input type="checkbox" checked={allRoles} onChange={() => setChosen([])} /> All roles</label>
        {roles.map((role) => <label key={role.id}><input type="checkbox" checked={chosen.includes(role.id)} onChange={() => toggle(role.id)} /> {role.name}</label>)}
      </fieldset>
      <PrimaryButton label="Generate" disabled={disabled} onClick={() => onGenerate({ timeFrame, roleIds: chosen })} />
    </form>
  );
}
