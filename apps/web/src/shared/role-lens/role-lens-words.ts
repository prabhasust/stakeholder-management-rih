// Every sentence the role lens shows, in one place (F-015 contracts/role-lens-ui.md section 3, W-01 to W-17; NFR-002).
// Plain English at about Year 8; "role", never "persona"; no scope word; no date. The ids are the contract's, so a reviewer
// can lay this file beside the table. W-13 and W-14 are F-014's own sentences and W-18 to W-21 are the form's (T-later).

export const W01_ALL_CONTEXTS = "All contexts";
export const W02_INTERNAL_GROUP = "Internal role";
export const W02_EXTERNAL_GROUP = "External role";
export const W03_ANY = "Any";
export const W09_SHOW_ALL = "Show all contexts";
export const W11_TRY_AGAIN = "Try again";

/** W-04: a retired role's pill: the name, then the word "Retired". */
export const retiredPillWords = (name: string): string => `${name} Retired`;

/** W-05: one group chosen. */
export const summaryOneRole = (role: string): string => `Showing records where someone was ${role}`;

/** W-06: both groups chosen. */
export const summaryTwoRoles = (internalRole: string, externalRole: string): string =>
  `Showing records where someone was ${internalRole} and someone was ${externalRole}`;

/** W-07: the person page with a role chosen: the lists are about the role, not only about this person. */
export const W07_PERSON_PAGE = "These are records where anyone held the chosen role, not only this person.";

/** W-08: nothing matches the chosen role. */
export const W08_EMPTY = "None of the records you can see had someone in the chosen role.";

/** W-10: the hub could not filter the list. */
export const W10_BUSY = "The hub is busy right now, so this list could not be filtered. Your role choice is kept. Try again in a moment.";

/** W-12: a count tile with a role chosen. */
export const W12_WITH_ROLE = "with the chosen role";
export const tileWithRole = (count: number): string => `${count} ${W12_WITH_ROLE}`;

/** W-15: the list may be short. */
export const W15_MAY_BE_SHORT = "This list may not show every record with the chosen role. Choose another filter to narrow it.";

/** W-16: the visible words of the AI mark. W-17: what a screen reader says. */
export const W16_AI_SUGGESTED = "AI suggested";
export const W17_AI_SUGGESTED_SPOKEN = "Role suggested by AI. Confirm it, choose another role or remove the person.";

/** W-18: the suggestions could not be loaded, so the draft cannot be saved yet. W-21: more are waiting for the next save. */
export const W18_SUGGESTIONS_FAILED = "Suggested people could not be loaded, so this draft cannot be saved yet. Your changes are still here. Try again.";
export const W21_MORE_SUGGESTED = "There are more suggested people. Save, then edit this draft again to see them.";
