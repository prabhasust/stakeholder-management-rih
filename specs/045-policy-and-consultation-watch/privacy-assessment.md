<!-- id: D12 | version: 2.4.0 | owner: compliance-owner | stage: plan | status: draft -->
# Privacy and automated-decision assessment (D12): F-045 (P-03, the plan-gate privacy-impact run)

**Status**: Draft. The compliance owner decides (GTE-PRV-01). This document decides nothing. Sections 1 to 5 are
drafted by the author; section 6 is the compliance owner's. Under WVR-001 the product owner holds the compliance owner
role until 2027-03-31. Describes fields, never real people. Spec P-03: the plan gate does not pass without this run and
the compliance owner's answer to section 6.

## 1. Feature and purpose

- **Feature and IDs**: F-045; FR-006 to FR-010, FR-014; FS-R2-19; SYS-006 / CON-08, SYS-013 / CON-15, SYS-023 / CON-16.
- **Why information about people is needed**: to suggest, and let a person link, the government officials a published
  policy change or consultation concerns, so the S&E Lead can engage them (FS-R2-19, IT-52).
- **Why triggered**: the spec flag "scores, ranks, profiles or records opinion" is No, but a fixed rule proposes people
  (Q2), and REG-004 / DC-09 (rule-made suggestions about people) is "to confirm" for the compliance owner.

## 2. Information about people

| Field | About whom | Data class | Work-related only? | New? |
|---|---|---|---|---|
| Suggested person (id, full name, position title, organisation) shown to the viewer | invented external officials | general-personal | Yes: work details already in the register | No new field; computed per view, not stored |
| Watch link to a person, with one role | invented external officials | general | Yes | New row in existing `srih_link` |
| `srih_watchdecision.decidedBy`, link `linkedBy`/`removedBy`, receipt `recordedBy`/`statusStoredBy` | hub users (staff) | general-personal | Yes: who did what (FS-ACC-08) | New |
| Watch item content | none (public publications) | public | — | New |
| Receipt id, lodgement time, status | the submission, not a person | general | — | New |

## 3. Questions

| Question | Answer | Evidence |
|---|---|---|
| Is a person scored, ranked, profiled, or is opinion recorded? | No. The rule uses only organisation membership, person type, status and scope; results are ordered by name only | data-model §3; T-SUG-01 |
| Is any decision automated? | No. Suggestions link nothing; a person accepts or rejects each (NFR-INT-04) | ADR-F045-02; T-SVC-01 |
| Does AI process it? | No, at run or build time | FR-020; cost-model line 9 |
| Is anything about a person sent outside? | No. Only `public` query values and the receipt id go to public sources | T-DCF-01 |
| Who sees suggestions? | Only users who may open both the item and the person, per view | T-FENCE-01 |
| Retention | Links and decisions follow hub record retention (REG-006, F-006 access log seven years); suggestions are not kept | data-model §1 |
| Can a person be hidden from all users by one rejection? | Yes, for that one item only (P-01, DEC-F045-05); the person record is unchanged and can be linked by hand | ADR-F045-02 |
| Live use | Out of scope; real sources need approval (OI-F045-SRC) | FR-013 |

## 4. Findings

No score, rank, profile or opinion; no automated decision; no new field about a person. The residual question is
whether a rule that proposes people from public publications counts as an activity under REG-004 / DC-09.

## 5. Recommendation (Proposal)

Treat the Q2 rule as not an automated decision about a person (a person decides every link), record REG-004 as
"considered, not applicable" for F-045, and keep the P-01 rejection effect under review at G5.

## 6. Compliance owner's decision (to be completed by the compliance owner)

| Point | Decision | Date |
|---|---|---|
| REG-004 / DC-09 applies to the Q2 rule? | Considered, not applicable: a person accepts or rejects every link and nothing is scored, ranked, profiled or decided automatically (`DEC-F045-P03-CON16`, point 1) | 2026-12-18 |
| Data classes of new fields (DEC-F045-18) accepted? | Accepted as proposed (`DEC-F045-P03-CON16`, point 2) | 2026-12-18 |
| P-01 rejection effect acceptable for privacy? | Accepted: a rejected suggestion hides that person and item pair for every user; the person record is unchanged and can be linked by hand. Reviewed again at G5 (`DEC-F045-P03-CON16`, point 3) | 2026-12-18 |
| DEC-F045-03 (CON-16 call) confirmed? | Confirmed: CON-16 is called with its own listed identity only after the hub decides the viewer may see the receipt, never with no user present (`DEC-F045-P03-CON16`, point 4) | 2026-12-18 |

## Sources used

See `plan.md` "Sources used".
