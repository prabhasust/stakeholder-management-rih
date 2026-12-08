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

# Impact of plan feedback 1 and 2

`tasks.md` and `analysis.md` do not exist yet, so no task is invalidated. `spec.md` is not changed by this feedback
(SC-007 and Story 2 scenario 7 keep their budget under WVR-PERF-01). The list above says 77 seeded risks; SCH-01 makes
it 59.

What the tasks stage must carry:

- Merge of the base, with F-051, comes first; screen tasks then name the shared parts of `design/design-system.md`.
- One task per CR (CR-F023-01 to -05), each with its tests; F-005, F-006, F-014 and F-010 documents named in them.
- New tests: TS-39 and `access-probe-risks.test.ts`; added cases in TS-05, TS-06, TS-10, TS-11, TS-14, TS-18, TS-19,
  TS-20, TS-22, TS-25 and TS-36.
- Speed tasks are quick checks only (TS-29).
- Pack version is the next free one at the rebase.
- **Other features**: F-032 must check each escalation event against its risk (OI-F023-05). F-016 and F-023 both move
  the pack version.

# Impact of tasks feedback 1

Changed now: `tasks.md`, `traceability.md`, `analysis.md`, `analysis-report.md`, `G4-pack.md`. These approved or
earlier artifacts no longer agree with the tasks:

| Artifact | What differs | Who changes it |
|---|---|---|
| `spec.md` FR-031, Story 2 sc. 6, SC-011 | No Home card in this feature (OI-F023-12) | a person |
| `spec.md` FR-030, Story 6 sc. 5 | "Type strip" is met by the type marker (DEC-F023-15) | a person |
| `spec.md` Edge Cases ("duplicate") | Reads answer 200 with each record once; writes succeed once | a person |
| `plan.md` decision table, FR-031 row, Home card line | DEC-F023-15, OI-F023-12 | T003 |
| `contracts/risk-answer-key.schema.json` | Five parts become required in every entry | T014 |
| `contracts/risk-screens-ui.md` UI-01, Home card row | Type marker; card not built | T087 |
| `test-strategy.md` TS-28, TS-31, TS-39 | Type marker; fault rule; not built | T087 |

# Impact of pr feedback 1

These earlier or approved artifacts no longer agree with the code, or must be redone:

| Artifact | What differs | Who changes it |
|---|---|---|
| `spec.md` SC-011 | Says "0 counts" for a user with no open risk; the card shows no count, as Story 2 sc. 6 says | a person |
| `tasks.md` OI-F023-12 rows, T005, T086, T087, T090; `analysis.md`, `analysis-report.md` | Still say the Home card is not built | history; no change |
| `plan.md`, `quickstart.md`, `contracts/risk-screens-ui.md` (G3) | Updated for the card and M-27; G3 shows stale | a person re-approves |
| `plan.md` change request list | CR-F023-06 is new | a person approves at G5 |
| F-051 `data-model.md` §2.2, `contracts/families-ui.md` | The risk grid is 5 × 5 with no trust facts | changed; F-051's owner confirms |
| G5 and G6 packs | Predate this feedback (FR-031, test counts, hashes; no secret scan after `87653c5`) | closing round |
| `traceability.md` | Does not list T101 | closing round (T091) |
| `evidence/screens/` | No Home card picture; this round's screen changes are not shown | T098 |

# Impact of pr feedback 2 and 3 (closing round)

The last three rows above are done: G5 pack refreshed, G6 pack marked out of date, T101 in `traceability.md`, pictures
retaken.

| Artifact | What differs | Who changes it |
|---|---|---|
| The merge with F-016 | Staged, not committed (refused) | coordinator |
| `governance/approvals/` | GEN-019 and GEN-009-R9 reviews are missing, so nothing starts on pack 2.13.0 | a person |
| `contracts/risk-screens-ui.md` (G3) | New message M-28; G3 shows stale | a person re-approves |
| `tasks.md` (G4) | Ticks and the converge phases; G4 shows stale | a person re-approves |
| `governance/packs/.../G6-pack.md` | Round 2's record; converge runs again after G5 | converge |
| F-005, F-006, F-009, F-048 contracts | Hold F-016's and F-023's additions together, pack 2.13.0 | no further change |
