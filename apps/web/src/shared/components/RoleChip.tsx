// The role chip of FS §9.5 (F-013 FR-035): the role a stakeholder holds on one link to an item, shown in a neutral
// colour. The role is held on the link, never on the stakeholder (decision D2), so one item may carry several chips.
// F-050 gives it the shared `chip` class (primitives.css); the counted role chip with its last date is `Chip kind="role"`.
import "./primitives.css";

/**
 * One role name in a neutral chip.
 * @param roleName the role as the backend names it, for example "Owner". Shown as text.
 */
export function RoleChip({ roleName }: { roleName: string }) {
  return <span className="chip">{roleName}</span>;
}
