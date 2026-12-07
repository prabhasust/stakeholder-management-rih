# Clarifications pending — F-015 Role lens

Raised at specify on 2026-12-07, with no person available. Each default was chosen to be the most restrictive, the cheapest to reverse and the closest to the approved baseline (`prompts/clarify-headless.md` step 3). Each is applied in `spec.md` and marked (assumed - pending review). The person at the spec gate confirms or changes each one. None is a person's decision yet.

## Q1 — Which views get the role lens in this feature?

**Why it matters**: FS-ROL-01 says "every view of interactions, issues, commitments, risks, documents and positions". Most of those list screens are built by later features: F-016 (interactions, timeline), F-021 (commitments), F-022 (issues, positions library), F-023 (risks), F-024 (documents) and F-026 (accountability). Today the only views of those records on this branch are the linked lists on the person and organisation pages (F-014). Home also exists. The owner's concept screens put role pills on the record page and on Home.

| Option | Answer | Implications |
|---|---|---|
| A | This feature defines the lens once and shows it on the record pages, on Home, and on every list of the six types on the base branch when the plan is approved. Later features show the same lens, and an automated check fails any list of the six types without it | Usable at once. Later lists cannot forget the lens. Each later feature adds no new rule |
| B | This feature waits for every list feature and adds the lens to each | Blocks F-015 behind six features |
| C | This feature builds only the lens part, and each later feature decides whether to use it | Risk that some lists ship without it, breaking FS-ROL-01 and FS 9.3 |

**Recommended default: A**. It is closest to FS 9.3 ("A persistent role filter sits at the top of every list page") and costs nothing to reverse. **Applied** in FR-004, FR-005, Story 3, SC-005, Scope coverage (FS-ROL-01). **If another option is picked**: with B, the plan waits; with C, FR-005's automated check is removed.

## Q2 — Who owns "a role is needed before the parent can be confirmed" and the role-per-person choice?

**Why it matters**: FS-ROL-02's acceptance is "an interaction cannot move from Draft to Confirmed with a role missing". The confirm action belongs to interaction history (F-016, FS-INT-06) and capture (F-018). The people grid with a role per person is on the interaction form (FS 9.4 S6, F-016).

| Option | Answer | Implications |
|---|---|---|
| A | This feature owns the rule and the role choice. The hub refuses a confirm on every route, whichever feature adds the button. The forms stay with their features | One rule, enforced in one place, that F-016 and F-018 inherit |
| B | F-016 owns the rule, and this feature covers filtering only | FS-ROL-02 leaves this feature; F-016's scope grows |
| C | Each feature that confirms anything enforces the rule itself | The rule is repeated, and the copies can drift |

**Recommended default: A**. It is the most restrictive (refused on every route) and matches the brief (FS 6.2 includes FS-ROL-02). **Applied** in FR-011 to FR-013, Story 4. **If another option is picked**: with B, FR-012 and FR-013 move to F-016 and Story 4 is removed.

## Q3 — How is FS-ROL-03 (AI suggests a role) split with AI capture (F-020)?

**Why it matters**: FS-ROL-03 says AI suggests a role for each person on a captured interaction, and the user confirms or changes it. AI capture (FS-AIC-01, F-020) makes the proposal, including roles. F-020 depends on F-018 and F-019, which are not merged. Decision 1 says a person reviews every AI output before it is used.

| Option | Answer | Implications |
|---|---|---|
| A | This feature also calls the assistant to suggest roles | Pulls AI capture into F-015. Needs AI approvals now, and duplicates F-020 |
| B | No AI runs here. This feature shows a suggested role marked "AI suggested" until the user confirms or changes it, and records the outcome. F-020 makes the suggestions. Tests feed the answer key's role per person | No AI in this feature. The display and confirm rule are ready for F-020 |
| C | FS-ROL-03 moves wholly to F-020 | Simplest here, but this feature's confirm rule (Q2) would not cover suggested roles |

**Recommended default: B**. It adds no AI behaviour, is cheapest to reverse, and keeps "nothing is saved until a person confirms" (BRU-02) in one place. **Applied** in FR-014, FR-015, Story 5, SC-004. **If another option is picked**: with A, an AI service and its approvals (NFR-AI-11, NFR-AI-12) enter this feature; with C, FR-014, FR-015 and Story 5 move to F-020.

## Q4 — How do the stakeholder role and the client role work together, and how long does a choice stay?

**Why it matters**: FS-ROL-01 asks for filtering "by stakeholder role and by client role". FS 9.3 calls the role filter "persistent". The owner's concept shows single-select pills ("All contexts", then one per role).

| Option | Answer | Implications |
|---|---|---|
| A | At most one stakeholder role and one client role. Both must match when both are chosen. "All contexts" clears both. The choice stays across pages until it is cleared or the user signs out, and is never stored on a record | Matches the single-select pills. "Persistent" means it follows the user from page to page, always stated in words |
| B | Several roles per side, with any of them matching | More flexible, but differs from the concept's single-select pills |
| C | The choice resets on every page | Simpler, but does not meet "persistent" |

**Recommended default: A**. It is closest to the concept screens and FS 9.3. Stating the choice in words on every page (FR-006) stops a user thinking that records are missing. **Applied** in FR-002, FR-006, FR-007, Story 1 sc. 3 and 7. **If another option is picked**: FR-002 and FR-007 change; no other requirement does.

## Q5 — What do the role pills on Home filter?

**Why it matters**: the owner's concept puts role filter pills on Home (design system §10). Home has cards built from records of the six types ("To confirm", "Due soon", "Needs attention", "Recent interactions", "Open risks"). It also has cards built from people and organisations ("Active stakeholders", "Stakeholders by organisation type"), and no source says how a role applies to those.

| Option | Answer | Implications |
|---|---|---|
| A | The pills filter every card built from the six types. Other cards stay as they are and say "Not filtered by role" while a role is chosen | Honest, simple, no new rule for people counts |
| B | Cards about people are filtered by "Roles seen" (F-014 FR-016) | Every card changes, but this adds a second rule beside FS-DM-05 |
| C | No role pills on Home | Differs from the owner's concept |

**Recommended default: A**. It is the least intrusive and adds no rule the baseline does not have. **Applied** in FR-004 (b), Story 3 sc. 5. **If another option is picked**: with B, a requirement for people cards is added; with C, FR-004 (b) and Story 3 sc. 5 are removed.

assumed=5 open=0
