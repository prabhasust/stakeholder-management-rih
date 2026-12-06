// The role chip of FS §9.5 (F-013 FR-035): the role a stakeholder holds on one link to an item, shown in a neutral
// colour. The role is held on the link, never on the stakeholder (decision D2), so one item may carry several chips.
import { chipStyle } from "./chip-style";

/**
 * One role name in a neutral chip.
 * @param roleName the role as the backend names it, for example "Owner". Shown as text.
 */
export function RoleChip({ roleName }: { roleName: string }) {
  return <span style={chipStyle("var(--color-text-muted)")}>{roleName}</span>;
}
