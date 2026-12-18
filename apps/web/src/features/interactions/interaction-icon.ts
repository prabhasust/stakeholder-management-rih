// The icons of interactions, on a timeline's node and in an interaction page's header (F-016 FR-002, FR-018;
// design-system.md 12.1: "an icon node on the line (meeting, email)"). Apart from the screens, so the shell can register
// them without loading those. Screen readers skip an icon: the type word says the same.
import type { IconName } from "../../shared/components/icon-name";

/** For an interaction whose type has no icon of its own, such as a type an administrator added. */
export const INTERACTION_ICON: IconName = "interactions";

/** The icons of the types the hub starts with (record store contract `x-default-types`). */
const ICON_OF_TYPE: Readonly<Record<string, IconName>> = {
  meeting: "people", email: "email", call: "phone", briefing: "briefings", workshop: "workshop", informal: "interactions",
};

export function interactionTypeIcon(typeCode: string): IconName {
  return ICON_OF_TYPE[typeCode] ?? INTERACTION_ICON;
}
