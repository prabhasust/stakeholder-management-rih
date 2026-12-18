# Independent review: plan gate

Blocking findings: 0

Pass: 3. Checked against the pass 2 review, `review/plan-feedback-2.md`, `review/impact.md` and `git diff HEAD` of the nine changed files plus the new feedback file (E02 and E03 checks applied to what the fixes changed). Read-only; only this file was written. Tests, build and checks were not run (plan gate, documents only).

**First item: spec status.** `spec.md` is unchanged (not in the diff). Nothing in the spec for the person to re-approve. The files changed since the last G3 look are listed in `review/impact.md`; the diff touches those and nothing else. No human-owned file changed except `docs/architecture/architecture.md`, which the plan's own CRs update.

## Earlier findings
| Pass 2 finding | State |
|---|---|
| Blocking: entry id depended on the door call time, so a second door call duplicated entries | **Fixed.** data-model §1.1 now derives the id from (`activity`, `record`, `change`, `revision`, `related`, `person`), with no call time. `occurredOn` is a column only. R-03 rules 3 and 4, the plan failure table and CR-F035-03 say the same, and the false "re-used on retry" claim is corrected. TS-14 adds the case: the door fails after the entry sets, a second call at a later clock time, one set of 80 entries, each item shown once, and the same for capture confirmation. For capture, `confirm-capture.ts:214` derives the interaction id from the send's key (`idFromKey`), so the same key gives the same `related`; a new key gives a new, never-saved interaction, and its entries stay hidden. |
| Worth fixing: set order against "follow-on" wording | **Fixed.** R-03 says the coordinator accepted the order and that "follow-on" described the split. |
| Worth fixing: Canberra midnight in TS-11 | **Fixed.** TS-11 names it as accepted, not a failure. |
| Pass 1 worth-fixing: table names | **Fixed.** `srih_activities`, `srih_follows`, `srih_mentions`, `srih_notedmarks` in data-model, research, CRs and architecture. A search for the singular names finds none outside this review. |
| Pass 1 worth-fixing: S3 wording, S4 log order, cost-model unknowns, RS-21 number, DEC "assumed" marking, organisation roll-up | **Fixed** (architecture §21 S3, S4, S6; cost-model zero lines with owner; open-items note on RS-21 and DEC-F035-09). Parse of the OpenAPI file was not re-run; see Worth fixing. |

## Blocking
None.

## Worth fixing
- data-model §1.1 (`revision`, lines 47-49) is self-contradictory for `interaction-confirmed`: it says the revision is "the `version` the record has after the change, read before the first set", and, for that kind, "the interaction's `version` once confirmed". `confirm-capture.ts:53,156` treats `version` as a string read back after the write, so the post-change value is not known before the first set. Because the interaction is not saved until its last set, its pre-change version is the same on every call. State that for `interaction-confirmed` the revision is the interaction's version before the change (or drop it and rely on `related`), and name the capture id as the stand-in for capture. Only the large, multi-set case needs this; single-set doors are atomic, so ids do not matter there.
- A capture confirmation sent again with a new Idempotency-Key leaves a hidden orphan entry set (never listed, cannot be deleted under RS-25). The plan should say this is accepted; it does not affect the feed.
- `research.md` line 20 and the architecture/OpenAPI files were not re-parsed this pass; the earlier "parse the OpenAPI file" item has no evidence either way. Run the contract lint at task time.

## Assumed defaults for the approver (confirmed by approving G3)
| Item | Default | Contradicts a source? |
|---|---|---|
| OI-F035-11 | entry sets of 2 to 60, written before the interaction's set, shown only when the last is written (order accepted by the coordinator) | No |
| DEC-F035-11 | one mention notice per colleague per record per Canberra day; a retry across midnight after a restart may add one | No; the approver should know this reading of FR-016 |
| DEC-F035-09 | persons only (option b); entries on a person's current organisation read FR-003 "linked to it" as a roll-up. The note says it is not settled by this plan | Needs the product owner; not blocking because it is stated as undecided and tasks do not depend on it |
| DEC-F035-01 to -10 "Open" rows | each recommendation is an assumed default (now marked `(assumed - pending review)` in `open-items.md`) | No |

## Checked and found sound
- The diff is narrow and only applies the four coordinator decisions; no spec change, no new scope, no scope or sensitivity control weakened.
- Entry id: deterministic across calls; `occurredOn` out of the id; no stale "fixed before the first set" or "re-used" text left in the plan files.
- Split arithmetic unchanged and still right: 51 + 80 > 60; sets of 60 and 20, then 51; 61 entries gives 59 and 2.
- Mention TS-11 now also covers the log-before-store order (503 with no row; refusals stay in the access log), matching architecture S4.
- Follow stop is an update of the same row (S3, R-06), consistent with an unarchived `following = false` and `stoppedOn`.
- Cost-model lines are stated as zero with an owner; no price invented.
