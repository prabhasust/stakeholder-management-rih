// What a list says when a role is chosen and no record the user may open has it (F-015 FR-008; W-08, W-09): one sentence and
// one action, "Show all contexts".
import { EmptyState } from "../shell/EmptyState";
import "./role-lens.css";
import { useRoleLens } from "./role-lens-session";
import { W08_EMPTY, W09_SHOW_ALL } from "./role-lens-words";

export function RoleLensEmpty() {
  const { clear } = useRoleLens();
  return <EmptyState text={W08_EMPTY} action={<button type="button" className="button-ghost" onClick={clear}>{W09_SHOW_ALL}</button>} />;
}
