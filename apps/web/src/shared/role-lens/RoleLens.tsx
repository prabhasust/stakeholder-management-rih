// The role lens (F-015 FR-002, FR-006, NFR-002; contracts/role-lens-ui.md sections 1, 2 and 7): "All contexts", then two
// labelled groups, "Internal role" and "External role", each "Any" and one pill per role. Each group is a radiogroup:
// arrow keys move within it, Tab moves between the groups. The chosen pill shows a tick and its words as well as its fill,
// so colour is never the only sign. It draws what the session holds and changes nothing else.
import { useRef, type KeyboardEvent } from "react";
import { Icon } from "../components/Icon";
import "../theme-components/theme-components.css";
import "./role-lens.css";
import { useRoleLens } from "./role-lens-session";
import type { RoleOption } from "./role-lens-client";
import { retiredPillWords, W01_ALL_CONTEXTS, W02_EXTERNAL_GROUP, W02_INTERNAL_GROUP, W03_ANY } from "./role-lens-words";

interface Pill {
  /** The role id, or null for "Any". */
  value: string | null;
  label: string;
}

const pillsOf = (roles: readonly RoleOption[]): Pill[] => [
  { value: null, label: W03_ANY },
  ...roles.map((role) => ({ value: role.id, label: role.retired ? retiredPillWords(role.name) : role.name })),
];

interface GroupProps {
  label: string;
  pills: readonly Pill[];
  chosen: string | null;
  onChoose: (value: string | null) => void;
}

/** One group: a radiogroup with a visible label. The chosen pill is the one Tab reaches. */
function Group({ label, pills, chosen, onChoose }: GroupProps) {
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);
  const move = (from: number, step: number) => {
    const next = (from + step + pills.length) % pills.length;
    onChoose(pills[next].value);
    buttons.current[next]?.focus();
  };
  const onKeyDown = (index: number) => (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "ArrowRight" || event.key === "ArrowDown") { event.preventDefault(); move(index, 1); }
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp") { event.preventDefault(); move(index, -1); }
  };
  const reachable = Math.max(0, pills.findIndex((pill) => pill.value === chosen));
  return (
    <div className="role-lens-group">
      <span className="role-lens-group-label" id={`role-lens-${label.replace(/\s+/g, "-").toLowerCase()}`}>{label}</span>
      <div role="radiogroup" aria-labelledby={`role-lens-${label.replace(/\s+/g, "-").toLowerCase()}`} className="role-lens-pills">
        {pills.map((pill, index) => {
          const isChosen = pill.value === chosen;
          return (
            <button
              key={pill.value ?? "any"} type="button" role="radio" aria-checked={isChosen} tabIndex={index === reachable ? 0 : -1}
              className="filter-pill role-lens-pill" ref={(node) => { buttons.current[index] = node; }}
              onClick={() => onChoose(pill.value)} onKeyDown={onKeyDown(index)}
            >
              {isChosen ? <Icon name="good" /> : null}
              <span>{pill.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** While the roles load: three pills' worth of skeleton, so the page below does not jump. */
function LoadingPills() {
  return (
    <div className="role-lens-pills" aria-busy="true" data-testid="role-lens-skeleton">
      {[0, 1, 2].map((one) => <span key={one} className="role-lens-skeleton" aria-hidden="true" />)}
    </div>
  );
}

export function RoleLens() {
  const lens = useRoleLens();
  const { choice, options } = lens;
  const allContexts = choice.internalRole === null && choice.externalRole === null;
  return (
    <section className="role-lens" data-testid="role-lens" aria-label="Role lens">
      <button type="button" className="filter-pill role-lens-all" aria-pressed={allContexts} onClick={lens.clear}>
        {allContexts ? <Icon name="good" /> : null}
        <span>{W01_ALL_CONTEXTS}</span>
      </button>
      {options.status === "ready" ? (
        <>
          <Group label={W02_INTERNAL_GROUP} pills={pillsOf(options.internalRoles)} chosen={choice.internalRole} onChoose={(id) => lens.choose("internalRole", id)} />
          <Group label={W02_EXTERNAL_GROUP} pills={pillsOf(options.externalRoles)} chosen={choice.externalRole} onChoose={(id) => lens.choose("externalRole", id)} />
        </>
      ) : options.status === "loading" ? <LoadingPills /> : null}
    </section>
  );
}
