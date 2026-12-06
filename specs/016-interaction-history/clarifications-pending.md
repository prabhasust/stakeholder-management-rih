# Clarifications pending — F-016 Interaction history

Q1 to Q5 raised at specify, 2026-12-06, with no person available (accepted as written at spec review pass 1); Q6 added at that review. Each default is the most restrictive, cheapest
to reverse and closest to the approved baseline (`prompts/clarify-headless.md` step 3). Each is applied in
`spec.md` and marked "(assumed - pending review)". **None is a person's decision**: the product owner
confirms or changes each at the spec gate (G2). No question is left open, because none involves two
approved sources in conflict, a change to a human-owned file, a weaker control, or scope beyond the brief.

## Q1 — What goes into "Upcoming and overdue"?

**Why it matters**: The brief asks for "Upcoming and overdue" then "History" (design reference §1.3).
FS-INT-04 asks for "one timeline of all interactions". An interaction has no due date (FS 5.2), so
nothing about an interaction is overdue; commitments have due dates but belong to F-021, which depends
on this feature. The answer sets what this feature shows in the first group and how it is tested.

| Option | Answer | Implications |
|---|---|---|
| A | The block holds any dated entry kind; each kind says which of its entries are upcoming or overdue. This feature adds interactions: dated after now = upcoming; never overdue. Commitments (F-021) bring overdue entries | Stays inside FS-INT-04 and the brief. The overdue display is proved in the block's own tests with the pack's overdue commitments as a test entry kind |
| B | As A, and this feature also shows the stakeholder's commitments with their stored status and due date | Overlaps F-021, which decides what counts as overdue (FS-COM-03); F-014 Q2 left "open" values to F-021 |
| C | As A, and the user's own upcoming calendar events with the stakeholder are shown | Reads the calendar (CON-03) for a new purpose; overlaps capture (F-018) and needs a privacy check (NFR-PRV-03) |

**Recommended default: A** (assumed - pending review). Cheapest, closest to the baseline, and F-021 adds
overdue commitments later with no change to the block.
**If you pick B**: FR-007 to FR-009 gain commitment entries; FR-031 gains commitment cases; F-021's spec
must then reuse this rule. **If you pick C**: a CON-03 list operation, D12 and D14 updates, and pack cases
for calendar events.

## Q2 — How is FS-INT-03 met ("raise commitments, issues and risks from inside an interaction")?

**Why it matters**: The commitment, issue and risk records and their forms are F-021, F-022 and F-023.
F-021 depends on this feature; F-022 and F-023 do not, so they may merge before or after it.

| Option | Answer | Implications |
|---|---|---|
| A | The interaction page keeps three action places, filled by those features; choosing one hands over the interaction and its people with roles, so the new record opens pre-linked. An unfilled place is not shown | No commitment, issue or risk is created here; FS-INT-03 is met in full once those features fill their places |
| B | This feature builds simple create forms for all three | Builds F-021 to F-023 scope early; their later specs would have to adopt or replace it |
| C | FS-INT-03 is left wholly to F-021 to F-023 | The interaction page has no defined hand-over; each feature invents its own |

**Recommended default: A** (assumed - pending review). Same pattern as F-013's slots.
**If you pick B or C**: FR-025 and Story 7 change; the coverage row for FS-INT-03 changes.

## Q3 — Does the timeline show system entries ("record created", "owner changed")?

**Why it matters**: Design reference §1.3 says system entries look different from entries a person wrote.
No FS requirement asks for system entries. Owner changes are in the change history, which the F-014
decision DEC-F014-13 shows only to compliance reviewers.

| Option | Answer | Implications |
|---|---|---|
| A | The block shows a system entry differently (never by colour alone); this feature adds none | Meets the design reference with no new data use; a later feature (for example F-035) can add them |
| B | This feature adds "record created" and "owner changed" entries from relationship assignments | New surface for assignment history; needs D14 and a check against DEC-F014-13 |

**Recommended default: A** (assumed - pending review).
**If you pick B**: FR-002 and FR-003 gain system entry kinds; FR-031 and FR-032 gain cases; D14 widens.

## Q4 — Who may change a confirmed interaction, and can it go back to Draft?

**Why it matters**: FS-INT-06 defines Draft and Confirmed but not changes after confirmation.
NFR-SEC-D06 protects "confirmed historical records ... from unauthorised change", and REG-007 (To
confirm) may treat confirmed records as evidence.

| Option | Answer | Implications |
|---|---|---|
| A | Users whose FS 2.2 update right covers it may change it; it stays Confirmed; the confirmation rules still hold; every change is audited; never back to Draft | Follows FS 2.2 and NFR-SEC-D06 with the change history as provenance |
| B | Confirmed interactions are locked; corrections are made by a new interaction | Strongest evidence, but FS 2.2 grants update and FS-POS-05 locks only approved positions |
| C | Changes return it to Draft for the owner to confirm again | It vanishes from others' timelines while edited; surprising to users |

**Recommended default: A** (assumed - pending review).
**If you pick B**: FR-014 and FR-019 change, and Story 4 sc. 6 becomes a refusal. **If you pick C**: FR-019
and FR-020 change.

## Q5 — Which interactions make up an organisation's timeline?

**Why it matters**: FS-INT-04 says an organisation's timeline "includes interactions of its child
branches". Links join a person to an artefact only (FS 5.2 `srih_link`), so an interaction reaches an
organisation through its people. The hierarchy a user sees hides organisations they may not open
(F-014 FR-020).

| Option | Answer | Implications |
|---|---|---|
| A | Every interaction linked to a person of the organisation or of any unit below it, over the hierarchy as F-014 FR-020 shows it to the user, each once | Same rule F-014 A-06 uses for an organisation's linked lists and "last contact" |
| B | As A, but only the organisation's own people, with a choice to include units | Does not meet the FS-INT-04 acceptance by default |

**Recommended default: A** (assumed - pending review).
**If you pick B**: FR-008 and Story 2 change.

## Q6 — What does FS 2.2's "Owned stakeholders" update right cover?

**Why it matters**: FS 2.2 gives SRIH Relationship Owner update on "Owned stakeholders". An interaction is
not a stakeholder, so the right can be read two ways. Added at spec review pass 1 (`review/spec-feedback-1.md`).

| Option | Answer | Implications |
|---|---|---|
| A | Interactions linked to a stakeholder the Relationship Owner owns, plus interactions they own themselves | Follows "Owned stakeholders" literally; the owner can correct what colleagues logged about their stakeholders |
| B | Only interactions the Relationship Owner owns (is the responsible person for) | Narrower; a Relationship Owner cannot fix a colleague's record about their own stakeholder |

**Recommended default: A** (assumed - pending review).
**If you pick B**: FR-014 and Story 3 scenario 12 change; the Actors table loses "stakeholders they own".

assumed=6 open=0
