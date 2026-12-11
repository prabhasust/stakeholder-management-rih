# Clarifications pending — F-027 Dashboards and role-based reporting

Raised at specify, 2026-12-09, with no person available. Each default is the most restrictive, cheapest to
reverse and closest to the approved baseline (`prompts/clarify-headless.md` step 3). Q2 to Q5 have their
default applied in `spec.md`, marked "(assumed - pending review)". Q1 was decided by the product owner on
9 Dec 2026 (option A as the interim) after the first review; it is a person's decision, and it stays an open
item for the product owner (OI-09).

## Q1 — Which data classes may a report carry? (DECIDED: option A as the interim; B or C later)

**Decision** (product owner as security lead and compliance owner, in chat, 9 Dec 2026 about 21:40, "A now,
decide B later"; recorded in `review/spec-feedback-1.md`): reports carry `general` and `sensitive` data only,
as SYS-008 is approved today. Applied in FR-003, FR-005, FR-010, FR-012, FR-014, FR-042 and FR-049. Q1 remains
an open item for the product owner (options B or C), to be decided by change request with the catalogue and
compliance changes. A baseline change request for FS-RPT-01, FS-RPT-03 and FS-RSK-02 (met in part: escalated
risks show the escalating role, never a name) is OI-09, owner: product owner. The original analysis follows, kept for that later decision.

**Why it matters**: The brief's one rule is "a viewer sees in a report only what they may see in the app".
The approved sources disagree on what may reach the reporting service at all:

- FS-RPT-01 asks for "key relationships" and "relationship status". FS-RPT-03 asks for an owner filter.
  Both need names of stakeholders or owners (`general-personal`, DC v2.4.0). **Observed**: F-005's data
  model classes the Assessment `statusRating` as `opinion`.
- FS-RPT-04 asks that "masked fields stay masked", which implies some masked (opinion) data is in reports.
- SYN v1.3 content type 27 asks for "at least one restricted row" in the reports seed.
- **Observed**: the catalogue (v2.7.0) approves SYS-008 for `general` and `sensitive` only. The DC v2.4.0
  handling table says `restricted` is never sent to a connector target, and `opinion` only if the compliance
  owner approves the target. NFR-INT-08 lets a connector send a field only to a target approved for its class.

By A4 rule 1 the baseline outranks the catalogue and the standard. But the catalogue and the DC standard are
human-owned, and the connector's class filter (NFR-INT-08) reads the catalogue, so the agent cannot settle it.

| Option | Answer | Implications |
|---|---|---|
| A | Keep the catalogue as it is: reports carry `general` and `sensitive` only | No human-owned change. Reports show counts and organisation-level figures only. No person or owner names, so the owner filter offers only "Me" (the viewer's own identity). No relationship status area. Restricted records are left out of reports for every viewer, so a cleared executive sees lower numbers than in the app. FS-RPT-01 and FS-RPT-03 are met only in part; a baseline change request would be needed |
| B | The catalogue owner widens SYS-008 to `general-personal` and `restricted`, and the compliance owner approves SYS-008 for one `opinion` field only: the relationship status rating. Restricted rows go only to viewers cleared for them; the status rating follows the app's rule for that field; the other hidden fields (notes, sentiment, stakeholder views, relationship comment) never go to reports | FS-RPT-01, 03 and 04 and SYN content type 27 are met as written. Needs a catalogue change, a recorded compliance approval for the opinion field, and an exception to the DC handling table's `restricted` row for SYS-008 (all human-owned). The D14 and D12 assessments must cover it |
| C | As B but without `restricted`: names and the status rating are allowed, restricted rows stay out for everyone | FS-RPT-01 and 03 met; FS-RPT-04 only in part for cleared viewers (lower numbers than the app); SYN content type 27's restricted row stays in the seed only to prove it never reaches a viewer |

**Originally recommended: B**, for the catalogue owner and the compliance owner. **Decided now: A**, as the
interim. A is applied: FR-003, FR-005 and Story 1 scenarios 5 and 8 are narrowed, the seed's restricted rows
are plants that reach no viewer, report figures for a viewer cleared for Ministerial – restricted are lower
than the app's and the screen says so (FR-049), and the baseline change request is OI-09. **If B or C is
chosen later**: the status area, names and the owner filter come back (B, C), and restricted rows reach cleared
viewers (B only); FR-010, FR-012, FR-014 and SC-002 change with it.

## Q2 — Who uses which view, and do board members sign in?

**Why it matters**: FS-RPT-02 says "each role lands on its own view" but does not map roles to views. FS
§2.1 and FS O5 leave open whether board members "log in or receive packs". SIM v1.5 §6.2 says Board report
readers get "Packs only". **Observed**: the two seeded board report readers hold no role and no scope.

| Option | Answer | Implications |
|---|---|---|
| A | Board readers do not sign in (packs only). Executives land on Executive and may open Board. S&E leads land on Executive and may open all three. Engagers, relationship owners, approvers and data stewards land on Engager only. Hub administrator, compliance reviewer, UST support and anyone with no role get none | Matches SIM §6.2 and the seeded users; least access; fewest new roles |
| B | As A, but board readers sign in and see the Board view | Needs a new security role and group for board members (FS §2.2 has none), and a scope rule for them |
| C | Every role may open every view; only the landing view differs | Simpler, but an engager sees the executive and board framing of data they may already see; less "role-based" |

**Recommended default: A.** It follows SIM §6.2, adds no role, and is cheapest to reverse.
**Effect to note**: the compliance reviewer has "Export: Yes" in FS §2.2 but gets no dashboards under this
default, so it cannot export one. That is consistent with Q2, and is shown here so the approver sees it.
**Applied** in FR-001, FR-002, FR-020; Story 1 scenarios 1 to 4, 12; Story 4 scenario 7.
**If another option is chosen**: B adds a security role, a group and a change to F-006's role table; C changes
FR-001 and FR-002 only.

## Q3 — What does each view show, and what is a "key relationship"?

**Why it matters**: FS-RPT-01 names five areas for the Executive dashboard but defines none of them, and says
nothing of the Board and Engager views. No approved source defines "key relationship". Ranking named people
would be automated-decision relevant (DC-09, `REG-004`).

| Option | Answer | Implications |
|---|---|---|
| A | All three views show the five areas over the viewer's rows. Executive adds escalated risks (FS-RSK-02); Board adds risks escalated to the Board; Engager opens filtered to "owner = me". Key relationships = organisations with their counts of stakeholders, confirmed interactions and outstanding commitments, ordered by confirmed interactions; no person ranked. Selecting a figure lists its rows (drill-through) | Uses only fields that exist; ranks no person; meets FS-RSK-02's "appears on the executive dashboard" |
| B | As A, but key relationships = the stakeholders with the highest priority score | Depends on F-025 (not built) and ranks people: D12 assessment and `REG-004` |
| C | Each view has a different set of areas chosen by the product owner | Needs a design input that does not exist yet |

**Recommended default: A.** It invents no new field, ranks no person and needs nothing unbuilt.
**Applied** in FR-003, FR-004, FR-007; Story 1 scenarios 5 to 9. What each of the four areas shows is
**Proposal** P-04 in the spec, for the product owner to confirm at G2; the relationship status area waits for Q1.
**If another option is chosen**: B adds a dependency on F-025 and widens the D12 assessment; C replaces FR-003
and FR-004.

## Q4 — Who may export dashboards, and in what format is the board pack?

**Why it matters**: FS-RPT-05 allows export "for users with export rights". FS §2.2 gives engagers "Export:
Own views", which does not say whether a dashboard view is one of "their" views. FS-RPT-07 asks for the board
pack "as an exported file" in "one action", but names no format.

| Option | Answer | Implications |
|---|---|---|
| A | Roles with "Export: Yes" export a dashboard view to Excel, Word or PowerPoint; engagers cannot export dashboards (their list and personal-view export is F-033's Excel export). Board pack: one PowerPoint file | Least export; one format for the pack keeps "one action" literal |
| B | As A, but engagers may also export the Engager view | Wider export; the "own views" reading is stretched |
| C | As A, but the person chooses the board pack's format (Excel, Word or PowerPoint) | One more choice in the action; three formats to test for the pack |

**Recommended default: A.** It is the most restrictive reading of "Own views" and of "one action".
**Applied** in FR-017, FR-020; Story 4 scenarios 1, 2, 5.
**If another option is chosen**: B changes FR-017 and Story 4 scenario 2; C changes FR-020 and Story 4
scenario 5.

## Q5 — What does the Dashboards screen show in simulated mode?

**Why it matters**: SIM v1.5 §13 says the reports mock "returns details only, not rendered reports". In
simulated mode, the build's only mode, there is no drawn report to embed, yet the product owner judges screens
by what they see.

| Option | Answer | Implications |
|---|---|---|
| A | The screen draws each view's areas from the rows the mock returns for the viewer, in the hub's theme, labelled "Simulated data"; in sandbox and live mode the embedded report is shown, with the same areas and filters | Dashboards can be seen and tested end to end with no tenant; the same access tests apply to both paths |
| B | The screen shows a placeholder saying the report appears only in sandbox mode | Nothing to see or test on screen in this build; access tests only at the connector |
| C | The mock returns a pre-drawn image per view | The mock would have to hold drawn reports, which SIM §13 says it does not |

**Recommended default: A.** It lets the screen, filters, drill-through and export be proved in this build, and
it is the only option that shows the owner a working screen.
**Applied** in FR-048; Story 1 scenario 16.
**If another option is chosen**: B removes FR-048 and moves the screen tests to the sandbox suite; C needs a
SIM change.

## Reviewer note

Questions answered by an approved source were not raised: the access rule itself (FS-RPT-04, F-006 FR-011),
hidden fields in reports (catalogue and DC table: never), drafts in reports (FS-INT-06), the 10-second target
(NFR-PERF-04 with WVR-PERF-01), and the reports seed's content (SYN content type 27).

assumed=4 open=0 decided=1
