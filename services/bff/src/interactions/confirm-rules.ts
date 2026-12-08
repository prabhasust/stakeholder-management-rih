// The confirm rule of an interaction (F-016 FR-021, I-INV-1; data-model section 6). A draft is confirmed, and a confirmed
// interaction is changed, only while this holds of its active links:
//   1 every link has a role                                (confirm_rule_role_missing)
//   2 at least one link is to an internal person           (confirm_rule_no_internal)
//   3 at least one link is to an external person, unless the type is internal only   (confirm_rule_no_external)
// The reason codes are for the log and the tests. The reply to the user names the field `people` and says which rule is
// not met in a fixed sentence (`CONFIRM_RULE_SENTENCES`, CR-F016-07), so no person or value is ever in it.

/** One active link, reduced to the two facts the rule needs. */
export interface LinkFacts {
  /** The role id, or null when the link has none yet (a draft may hold such a link). */
  role: string | null;
  /** Whether the linked person is one of our staff. */
  internalPerson: boolean;
}

export type ConfirmRuleReason = "confirm_rule_role_missing" | "confirm_rule_no_internal" | "confirm_rule_no_external";

/** What the user is told for each broken rule (UI-07 M-05 to M-07). The web app holds the same three sentences. */
export const CONFIRM_RULE_SENTENCES: Record<ConfirmRuleReason, string> = {
  confirm_rule_role_missing: "Each person needs a role before you can confirm. Add the missing roles.",
  confirm_rule_no_internal: "Add at least one person from your organisation before you confirm.",
  confirm_rule_no_external: "Add at least one stakeholder before you confirm, or choose a type for internal meetings.",
};

/**
 * The first rule the links break, or undefined when they meet all three.
 * @param links the active links of the interaction, as it would be after the change
 * @param typeIsInternalOnly whether the interaction's type is internal only
 */
export function confirmRuleBroken(links: readonly LinkFacts[], typeIsInternalOnly: boolean): ConfirmRuleReason | undefined {
  if (links.some((link) => link.role === null || link.role === "")) return "confirm_rule_role_missing";
  if (!links.some((link) => link.internalPerson)) return "confirm_rule_no_internal";
  if (!typeIsInternalOnly && !links.some((link) => !link.internalPerson)) return "confirm_rule_no_external";
  return undefined;
}
