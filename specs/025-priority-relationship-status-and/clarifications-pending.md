# Clarifications pending — F-025 Priority, relationship status and heat map

Raised at specify on 2026-12-09, with no person available. For each question the default is the most restrictive option, the cheapest to reverse and the closest to the approved baseline (`prompts/clarify-headless.md` step 3). Each default is applied in `spec.md` and marked "(assumed - pending review)". A person confirms or changes each one at G2.

## Q1 — Who may record an assessment?

**Why it matters**: FS-PRI-01 says "Relationship owners shall record an assessment". FS 2.2 also has a security role called "SRIH Relationship Owner", whose update right covers "Owned stakeholders". An assessment is opinion about a named person (DC-08), so the fewer people who write it, the smaller the privacy exposure. F-006 Q3 gives the column profile, which is needed to see the values, only to some roles.

| Option | Answer | Implications |
|---|---|---|
| A | A current primary or secondary relationship owner of that stakeholder (F-014), who may open it and whose roles hold the column profile | The literal reading of FS-PRI-01. An S&E lead who is not an owner cannot record one. Nobody records opinion they could not read back |
| B | As A, plus any SRIH S&E Lead who may open the stakeholder | Leads can assess any stakeholder in scope. This goes wider than FS-PRI-01's words |
| C | Any user whose role allows update of the stakeholder | Data stewards (who lack the column profile under F-006's placeholder) could write values they cannot see |

**Recommended default: A.** It is the closest to FS-PRI-01 and the most restrictive. Widening it later is a settings and rule change, with no data to undo. **If another option is chosen**: B adds one role check to FR-001 and one pack case. C conflicts with the column-profile rule and would need the compliance owner.
**Applied** in FR-001, Story 1 sc. 1, 6 and 7, Actors and access.

## Q2 — Who sees assessment values, and the views built from them?

**Why it matters**: Every assessment field, power, interest and the priority score included, is class `opinion` and `x-secured` in the F-005 schema. F-006 FR-010 returns such fields empty to users without the column profile, and its placeholder holders are Engager, Relationship Owner and S&E Lead. A ranked list, a map position or a heat-map count reveals the hidden values even when no value is printed. FS-PRI-05 wants the needs-attention list on Home for everyone.

| Option | Answer | Implications |
|---|---|---|
| A | Only column-profile holders see values, the priority list, the map and the heat map. Others see "Hidden" status and a plain message, with no count, order or placement. Their needs-attention list uses the no-interaction rule only | Nothing derived from opinion leaks. Executives and approvers see less until compliance changes the holders (A-06). F-027 reconciles the dashboard |
| B | Everyone who may open the stakeholder sees status, the list, the map and the heat map. Only sentiment and comment stay hidden (the FS-ACC-05 default list) | Needs the F-005 classification and the F-006 hidden-field setting changed for power, proximity, interest, urgency, status and score. That is a human-owned standard (DC-08), so it needs the compliance owner and an ADR |
| C | As A, but non-holders see counts only (heat map totals without names) | Counts by status still reveal opinion for small organisations |

**Recommended default: A.** It is the most restrictive, matches the schema and F-006 as merged, and needs no change to any human-owned file. **If another option is chosen**: B needs a data-classification change approved by the compliance owner, an ADR and a G3 change request. C adds a counts-only view and a minimum-count rule.
**Applied** in FR-007, FR-008, FR-015, FR-018, Story 5 sc. 5, Story 6, SC-006.

## Q3 — Is the priority score shown as a number?

**Why it matters**: FS-PRI-02 asks the hub to "calculate a priority score". Design reference §2 lists "a numeric score or grade for a person or relationship" among things not to take: if one is ever proposed, it needs the privacy and automated-decision assessment (D12) first. Merged F-051 FR-027 bars its screens from showing "a score, grade or rating of a person or relationship". FS-PRI-02's acceptance ("Changing weights in settings changes the ranked list") needs only the order, not the number.

| Option | Answer | Implications |
|---|---|---|
| A | The score is worked out and used only to order the list. The list shows each stakeholder's position, never the score, and no screen shows a score, grade or tier | Meets FS-PRI-02 and its acceptance; keeps to design reference §2 and F-051 FR-027. D12 can later allow the number |
| B | Show the score (1.0 to 5.0) on the list and the stakeholder page | Needs D12 to approve it first (design reference §2), and is against F-051 FR-027's wording |
| C | Show a tier word (High, Medium, Low) from configured cut-offs | Invents tiers and cut-offs that no source gives. It is still a grade of a person |

**Recommended default: A.** It is the most restrictive and the cheapest to reverse (showing a number later is a screen change), and it does what the baseline asks. **If another option is chosen**: B or C wait for the D12 outcome and need FR-020 and the F-051 rule revisited. C also needs the client to supply the tiers.
**Applied** in FR-009, FR-011, FR-020, Story 2 sc. 7, Story 3 sc. 1, SC-002.

## Q4 — Which map: the FS-PRI-03 scatter, or the design reference's rings?

**Why it matters**: FS-PRI-03 and FS 9.4 S13 describe a scatter of power against interest, sized by urgency. Design reference §1.6 and §5 decision 3 describe concentric rings by "priority tier", with a status marker beside each stakeholder. No approved source defines a priority tier. The design reference says "where a name here differs, the specification wins".

| Option | Answer | Implications |
|---|---|---|
| A | Build the scatter of FS-PRI-03. Take from §1.6 the status marker (icon and word), the sortable table twin and "select opens the record". Do not build rings | Matches the Functional Specification. Needs no invented tiers |
| B | Build both the scatter and the rings | Needs priority tiers defined (cut-offs, as in Q3 C). It is a grade of a person, so it needs D12. More scope |
| C | Rings only | Does not meet FS-PRI-03 ("power against interest, sized by urgency") |

**Recommended default: A.** It is closest to the Functional Specification, invents nothing and is cheapest. **If another option is chosen**: B adds a view, a tier setting and a D12 dependency. C needs a baseline change.
**Applied** in FR-012, Story 3 sc. 4 to 6, Scope coverage (design reference §1.6, §5).

## Q5 — How is the priority score worked out?

**Why it matters**: FS-PRI-02 says "from the four scores using configurable weights", but gives neither a formula nor default weights. The order of every list depends on it, and the answer key must be computed from it.

| Option | Answer | Implications |
|---|---|---|
| A | Weighted average of power, proximity, interest and urgency from the latest assessment. Weights are whole numbers 0 to 10, at least one above 0, default (1, 1, 1, 1). The score runs from 1 to 5 and is worked out with the current weights at the moment of showing | Simple and explainable; the result stays on the 1-to-5 scale. Equal weights are a placeholder until the client supplies its own (P-01) |
| B | Weighted sum, not divided by the weights | The scale changes with the weights. Same order as A for the same weights |
| C | Score stored when the assessment is saved, with the weights of that moment | A change of weights would not change the list until each stakeholder is reassessed, which fails FS-PRI-02's acceptance |

**Recommended default: A.** It is the plainest formula, meets the acceptance and is cheap to change (it is one rule and one setting). **If another option is chosen**: B changes only the formula and the answer key. C fails the acceptance.
**Applied** in FR-009, FR-010, Story 3 sc. 2 and 3.

---

`assumed=5 open=0`
