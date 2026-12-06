# Impact of spec feedback 1 and 2 on downstream artifacts

**Ready for review.**

No plan, tasks, analysis or checklist-of-plan exist yet for F-023, so no approved downstream artifact is
invalidated. What the plan and later stages must now carry:

- **Plan (G3)**: FR-030 (theme: F-050 primitives and tokens, no literals; compose F-051 components if on
  the base, else adopt at rebase before G5) and FR-031 (the "Open risks" Home card). State whether F-051 is
  on the base at plan time. FR-007 owner rule (create and change of owner), FR-013 (retry records one
  event; a level change records a new event) and the related-list counts of FR-008 need contract and
  data-model entries.
- **Plan (G3), matrix**: the setting holds a colour level per band (FR-004). Check it fits the F-005
  setting value (text, at most 4,000 characters); if not, raise a change request (A-07).
- **Plan (G3), refusals to carry into contracts**: a matrix change that leaves a band without a level;
  escalating a closed risk; soft delete or archive of an escalated risk. No settings screens: they are
  F-034's.
- **Tasks (G4)**: pack generator tasks for the 25 matrix risks, the 16 named additional risks, the matrix
  test configurations and the owner-refusal inputs (FR-026); the seed total is 77 risks, 3 escalated.
  `RSK-TWICE` ends cleared, and only `RSK-ESC-RECENT` is escalated within 7 days of T. Home card tasks
  apply only if F-051 is on the base. G5 screenshot set: light for every screen; dark and contrast for the
  register and the risk page.
- **Pack and answer key**: answer-key entries for each cell's band and colour level, the 16 named risks,
  the retried escalation, the empty description and actions save, the refused owners and the Home card per
  seeded user.
- **Existing tests**: F-050's `DS-RISK-1` to `DS-RISK-10` cases are unchanged and may be reused.
- **F-034**: builds the matrix (with colour levels) and contacts settings screens under the theme rule of
  FR-030.
