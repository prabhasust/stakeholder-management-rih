# Independent review: spec gate

Pass: 2

Blocking findings: 0

Reviewed against E01 and `prompts/author-self-check.md`. I relied on the valid G1 record. `check_gate.py --gate G1` and `--baseline` both passed in this session (Observed). I did not run G2. `spec.md` now hashes to `4a1df4f60cc9`, which matches the G2 pack. The run changed no human-owned file: `git status` shows only the two new untracked folders.

This pass covers two things: the earlier findings, and what spec feedback 1 changed. The change is Story 10, FR-053 to FR-063, SC-015, and the scope-coverage and FR-045, FR-046 and FR-050 to FR-051 edits.

## Earlier findings (pass 1)
| # | Finding | State |
|---|---|---|
| 1 | FR-008 target size left to the plan | Not fixed; still worth fixing |
| 2 | Which colour and word the status pill gives Active, Moved and Left until F-025 | Not fixed; still worth fixing |
| 3 | Source phrases for email, calendar and imported have no scenario | Not fixed; still worth fixing |
| 4 | FR-023 "four header facts" overlaps the band's other fields | Not fixed; still worth fixing |
| 5 | `clarifications-pending.md` calls Q1 "most restrictive, cheapest to reverse" | Not fixed; still worth fixing |
| 6 | The style-guide board's effect on a card move is not stated | Not fixed; still worth fixing |
| 7 | Performance targets give no pass or fail while NFR-PERF-11 is Proposed | Fixed. FR-046 now says "binding once NFR-PERF-11 and FE-32 are confirmed" |
| 8 | The S11 escalation flag is missing from coverage | Not fixed; still worth fixing |

None of these was blocking in pass 1, and none is blocking now. They did not change, so I raise no new ones about the same text.

## Blocking
None.

## Worth fixing
- `spec.md` Story 10 sc. 2 against FR-054: the scenario says "the backend refuses an add made without the control". No merged feature provides an add-chip door, and FR-054 says the control is absent where no door exists. A tester cannot run this refusal. Fix: scope the refusal to "where a merged feature provides the door", or move it to the owning feature, and have the style guide show the control only for the seeded user whose role may add.
- `spec.md` FR-056, Story 10 sc. 4: the **email** quick-action icon does not say what it does. The Governance flags say nothing is sent outside the organisation, and FR-041 offers no way to share outside the hub. Fix: say the icon opens a draft for a person to review and sends nothing, or name the carrying feature and keep the icon absent until it is merged. The icon is already absent when its feature is not merged, so the risk is low.
- `spec.md` Story 10 sc. 5, FR-057: "days since last contact" and "interactions this quarter" need data that the merged features may not return. FR-057 leaves this to the owning feature, which is acceptable. Fix: have the plan confirm which of the example tiles the register can supply today (as A-05 does for the ring fence). Otherwise the answer key's tile cases (FR-051) depend on pack-only values.
- `spec.md` Story 10 sc. 3 and FR-050: the quick-link, tab and quick-action cases depend on "a build state ... a setting on the style guide only". That is sound for tests. Fix: add a sentence that this setting is never read outside the style guide, so a live or merged screen cannot be switched into showing a link whose feature is not built.
- `spec.md` FR-059: "Roles seen" is a tab, and F-014 already ships a "Roles seen" panel (FR-024). The two should not both be shown on one page. Fix: say the tab replaces the panel on the themed person page, or that the panel is the tab's content.
- `spec.md` Story 10 sc. 8 and FR-060: the empty and unavailable wording is fixed in FR-060 but not in the scenario. This is fine for a tester who reads FR-060. Fix (optional): quote the two sentences in the scenario.

## Assumed defaults, for the approver
| Item | Default applied | Reviewer view |
|---|---|---|
| Q1 who-can-see words | Client setting phrase per ring fence and level; fixed fallback | Accepted by spec feedback 1. B (level-only words) is cheaper and needs no API change; choose A if the per-ring-fence phrase is worth the A-05 risk |
| Q2 style guide access | Signed-in users, by address, not in live mode | Acceptable and restrictive |
| Q3 saved views | Look and place only; F-027 fills | Consistent with FS-RPT-06 and F-013 FR-011 |
| Q4 density | Session only, from the user menu | Acceptable. No data stored |
| Q5 command bar | Registered pages, record actions and quick create | Acceptable. Record search is F-028 |
| D-01 to D-04, P-01 to P-03 | As written | Product owner's decisions and proposals. D-01 and P-01 conflict by design; the approver picks one |

## Checked and found sound
- Spec feedback 1 is carried in full. Each of the ten rows of `design-impression-1.md` and its "not to take" list maps to one requirement (rows 1 to 10 to FR-053, 054, 055, 056, 059, 057, 058, 060, 061, 062; "not to take" to FR-063) and one Story 10 scenario. The family named in each requirement matches the impression's table. Each has a scope-coverage row, an SC-015 clause, a Story 8 screenshot line (FR-046) and an answer-key line (FR-051).
- Each new requirement is presentation only. None adds data, a door or behaviour. Absent-not-disabled applies to quick links, tabs, quick actions and the add chip. The count-only rule for tiles, and no score, grade or probability, match design reference §2. No stage bar, photo, deal probability or decorative tile is allowed (FR-063).
- The assistant look (FR-060) says it never sends or saves, never predicts or scores, carries the AI label and a source link, and leaves behaviour to F-019 and F-028. It keeps baseline decision 1.
- The Story 7 and FR-045 style-guide list now includes the Story 10 patterns, and the guide's live-mode lock is unchanged.
- The pack counts are right: 10 stories, 63 FRs (66 FR lines includes the 3 NFRs), 3 NFRs, 15 SCs, 17 "assumed - pending review" lines, 0 `[NEEDS CLARIFICATION]`.
- Baseline numbers are restated and match their sources. All governance flags are answered, and each "yes" names its assessment. No flag decides whether a legal obligation applies.
- No technology choice is made. Nothing brings in what is out of scope. The impression's source product is not named, and no outside brand value is taken.
