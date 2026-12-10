// F-035 T014 (FR-011; data-model.md section 3): the one pure rule about a feed item's access that needs no store call. An
// item's level is the higher of its record's and its related record's (FR-011), and a level that cannot be read is the most
// restrictive (P7). The reading of the records themselves, as the user, is T039's. Pure.
import { higherOf, SENSITIVITY_LEVELS, type Sensitivity } from "../../../../packages/access-model";

const MOST_RESTRICTIVE: Sensitivity = "restricted";
const isLevel = (value: unknown): value is Sensitivity => (SENSITIVITY_LEVELS as readonly unknown[]).includes(value);

/** The higher of two levels; either one missing or not a level gives the most restrictive. */
export function higherLevel(first: Sensitivity | undefined, second: Sensitivity | undefined): Sensitivity {
  return isLevel(first) && isLevel(second) ? higherOf(first, second) : MOST_RESTRICTIVE;
}
