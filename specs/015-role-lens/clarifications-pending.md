# Clarifications — F-015 Role lens

Raised at specify on 2026-12-07, with no person available. Q1 to Q5 were decided at spec gate review 1 (`review/spec-feedback-1.md`), Q6 and Q7 at review 2 (`review/spec-feedback-2.md`), and three follow-up points at review 3 (`review/spec-feedback-3.md`), by the coordinator agent under DLG-001 on 7 Dec 2026. The product owner has not decided them in person. Nothing is waiting for an answer.

## Q1 — Which views get the role lens in this feature?

**Why it matters**: FS-ROL-01 says "every view of interactions, issues, commitments, risks, documents and positions". Most of those list screens are built by later features: F-021 (commitments), F-022 (issues, positions library), F-023 (risks), F-024 (documents) and F-026 (accountability). On this branch the views of those records are the linked lists on the person and organisation pages (F-014) and the F-013 proving lists for issues and commitments (simulated mode). F-016 adds the timeline before this feature is planned.

| Option | Answer | Implications |
|---|---|---|
| A | This feature defines the lens once and shows it on the record pages and on every list of the six types on the base branch when the plan is approved. Later features show the same lens, and an automated check fails any list of the six types without it | Usable at once. Later lists cannot forget the lens |
| B | This feature waits for every list feature and adds the lens to each | Blocks F-015 behind five features |
| C | This feature builds only the lens part, and each later feature decides whether to use it | Risk that some lists ship without it, breaking FS-ROL-01 and FS 9.3 |

**Decided: A, without Home** (see Q5). Where a list has its own role filter, both apply, and the list's "clear all" leaves the lens set. **Applied** in FR-004, FR-005, FR-022, Story 1 sc. 10, Story 3, SC-005.

## Q2 — Who owns "a role is needed before the parent can be confirmed" and the role-per-person choice?

**Decided: F-016 owns the confirm rule (F-016 FR-021), the side and retired-role rule (F-016 FR-015) and the role-per-person form. F-015 adds only what is missing.** What is missing:

1. two confirm cases: a shown pending suggestion, and a stored link with no role to a person the owner can no longer open. The refusal uses F-016's one missing-role sentence and names and counts nobody hidden (FR-012);
2. the "AI suggested" marker on the role and its confirm (FR-014, FR-015);
3. the lens itself.

F-016 is therefore a hard dependency: it merges before F-015 is planned (OI-F015-01 records the missing line in `features.yml`). **Applied** in FR-011 to FR-013, Story 4, SC-003, Dependencies.

## Q3 — How is FS-ROL-03 (AI suggests a role) split with AI capture (F-020)?

**Why it matters**: FS-ROL-03 says AI suggests a role for each person on a captured interaction, and the user confirms or changes it. AI capture (FS-AIC-01, F-020) makes the proposal. Decision 1 says a person reviews every AI output before it is used.

| Option | Answer | Implications |
|---|---|---|
| A | This feature also calls the assistant to suggest roles | Pulls AI capture into F-015 and duplicates F-020 |
| B | No AI runs here. A suggestion is held as a pending AI Suggestion log entry until a person confirms or changes it. This feature shows it, and records the outcome. F-020 creates the entries | No AI in this feature |
| C | FS-ROL-03 moves wholly to F-020 | Simplest here, but the marker and confirm would have no owner until F-020 |

**Decided: B** (revised at review 2: no link exists until the person acts, see Q7). When the AI mode is Off, no suggested role is shown and the user picks by hand (widened at review 3, below). Tests use entries seeded with the answer key's role per person. **Applied** in FR-014, FR-015, Story 5, SC-004.

## Q4 — How do the stakeholder role and the client role work together, and how long does a choice stay?

**Why it matters**: FS-ROL-01 asks for filtering "by stakeholder role and by client role". FS 9.3 calls the role filter "persistent". The owner's concept shows "All contexts", then one pill per role.

| Option | Answer | Implications |
|---|---|---|
| A | Two labelled groups, "Internal role" and "External role", each with "Any" and one choice. Both must match when both hold a role. "All contexts" clears both. The choice stays across pages until it is cleared or the user signs out, and is never stored on a record | One role per side can be combined; either side can be cleared alone |
| B | Several roles per side, with any of them matching | More flexible, further from the concept |
| C | The choice resets on every page | Does not meet "persistent" |

**Decided: A.** **Applied** in FR-002, FR-006, FR-007, Story 1 sc. 3 and 7, Story 3 sc. 1.

## Q5 — Does Home get role pills in this feature?

**Why it matters**: the owner's concept and the F-051 design system (§10) put role filter pills on Home. On this branch Home is one sentence and a button. On `sdd/F-051` the cards built from the six record types are empty states that wait for later features; only the people and organisation figures hold data. Pills added now would filter nothing, and no test of the filtering could fail.

| Option | Answer | Implications |
|---|---|---|
| A | No pills in this feature. The first feature that fills a six-type Home card adds them and makes its cards obey them (OI-F015-02) | Home waits |
| B | Add the pills now and require every later six-type card to obey them | Pills that do nothing until a card is filled |

**Decided: A.** **Applied** in FR-004, Story 3, SC-007, Scope coverage (FS 9.4 S1).

**Reviewer note**: the feedback says this matches F-023, which registers no Home card (OI-F023-12). **Observed** on `sdd/F-023` at `ec1956a`: spec FR-031 and task T058 (its test is T056) still register an "Open risks" Home card, and no OI-F023-12 is committed there. If F-023 keeps the card, OI-F015-02 falls to F-023, whose spec does not carry it. Please check before F-023 merges.

## Q6 — Can a draft be saved while a person has no role?

**Why it matters**: F-016 as built saves nothing while a person row has no role. The earlier draft of this spec required such a save.

| Option | Answer | Implications |
|---|---|---|
| a | F-015 changes F-016's save rule so a draft can hold people with no role | Changes an approved integrity rule (FS-DM-01, F-005 RS-04) |
| b | Keep F-016's rule: every person needs a role, picked or confirmed, before any save | A suggestion must be acted on before the draft can be saved |

**Decided: b.** **Applied** in FR-011, FR-014, Story 4 sc. 4, Story 5 sc. 4, P-05.

## Q7 — Where is a suggested person held before a person acts?

**Why it matters**: the record store refuses a link with no role (F-005 RS-04).

| Option | Answer | Implications |
|---|---|---|
| A | This feature lets a draft's link be created with no role | Changes RS-04 |
| B | Leave it to F-020 or F-005; seed only until then | The state this feature tests could not be created |
| C | Hold the suggested person without a link, in the AI Suggestion log entry | No rule changes; F-020 follows it (OI-F015-06) |

**Decided: C.** **Applied** in FR-011, FR-012, FR-014, Key Entities, Story 5.

## Review 3: follow-up points on suggested roles

| Point | Decision | Applied in |
|---|---|---|
| A suggested role that is no longer allowed | Record "edited" when the user picks a role for the row and saves, "rejected" when they remove it. A suggestion is not shown, and blocks nothing, while the draft holds a link for that person | Terms, FR-014, Edge Cases, Story 5 sc. 9 and 10, FR-018 item 7, P-06 |
| Which AI settings hide a suggestion | "people" field mode Off, "roles" field mode Off, or all AI switched off | FR-015, Story 5 sc. 6, SC-004, P-09 |
| Who is bound by the access rule on the log entry | Every surface that reads it, before and after the outcome (constitution P7). Real-store enforcement is OI-F015-07, for G3 and the D14 assessment | FR-010, FR-014, Story 5 sc. 11, SC-004 |

assumed=0 open=0
