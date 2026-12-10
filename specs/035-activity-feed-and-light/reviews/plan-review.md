# Independent review: plan gate

Blocking findings: 1

Pass: 2. Checked against the pass 1 review, `review/plan-feedback-1.md`, `review/impact.md` and `git diff HEAD` of the ten changed files (E02 and E03 checks applied to what the fixes changed). Read-only; only this file was written.

**First item: spec status.** `spec.md` is unchanged (not in the diff). FR-003 and FR-016 are applied as written. Nothing in the spec for the person to re-approve. The files changed since the last G3 look are listed in `review/impact.md`; I confirmed the diff touches exactly those and nothing else.

## Earlier findings
| Pass 1 finding | State |
|---|---|
| Blocking 1: change sets of 2 to 60 for the 40-link case | **Fixed.** R-03 gives the split rule, the 51 + 80 arithmetic (sets of 60 and 20, then 51), the 61-entry case (59 and 2), and OI-F035-11 is decided. TS-14, plan P11 and the failure table, CR-F035-03 and the NFR call count carry it. The entries-first order departs from the coordinator's "follow-on" wording, with the reason in R-03 "Reviewer note"; I judge the reason sound (see Worth fixing), but the approver should know it. The retry claim is not sound: see Blocking |
| Blocking 2: `details-updated` for issues | **Fixed.** The paragraph is deleted; data-model §1.1 and §2, the contract `fieldNames`, the UI-04 row and TS-14 say person and organisation only, with an issue-edit test |
| Blocking 3: mention twice | **Fixed.** DEC-F035-11 decided (a). `mention.id` and R-05, the contract, TS-11, T-09 and the pack "twice" row all use author, colleague, record and Canberra day; the later-day case has an expected result and an assertion |
| Worth fixing: table names, S3 archive wording, S4 log order, cost-model unknowns, parse of OpenAPI, "assumed" marking of DEC rows, organisation roll-up, RS-21 number | **Not fixed.** Not asked for ("change nothing else") and unchanged; still worth fixing at the next edit. They do not block |

## Blocking
- `data-model.md` §1.1 (the `id` paragraph, lines 45-47); `research.md` R-03 rule 3 and 4 (lines 90-93); `plan.md` failure table (line 343); `architecture/CR-F035-03` Impact: the claim that hidden entry sets "are re-used on retry" does not hold. The entry `id` is a v5 of (`activity`, `record`, `change`, `occurredOn`, `related`, `person`), and `occurredOn` is "the time the door was called, fixed before the first set". It is fixed only inside one call. When the failure outlasts the in-call retries, the door fails, and the person (or capture confirmation) calls the door again, `occurredOn` is new, so every id is new. The first call's entry sets stay in the store and cannot be changed or deleted (RS-25). Once the retry saves the interaction, each stale entry names a confirmed interaction as its `related` record, so it is listed too. The feed then shows each `interaction-confirmed` item twice (two times, same text), for up to 80 entries, for every follower. This breaks FR-003 (one item per change) and the TS-14 line "writes nothing twice", and no test in TS-14 covers a second door call. Approving as written builds duplicate feed items after any failed large confirmation. Fix: make the id of an `interaction-confirmed` entry not depend on the call time, for example v5 of (`activity`, `interaction-confirmed`, `related` interaction id, `record`) with one row per record per confirmation, and take `occurredOn` for the interaction's confirmation from the interaction (or fix it in the first set and read it back on retry). Then state it in data-model §1.1, R-03 and CR-F035-03, and add to TS-14: a failure that outlasts the retries, then a second door call, gives exactly one entry per linked person and organisation.

## Worth fixing
- R-03 "Reviewer note" puts the entry sets before the interaction's set, against the coordinator's "follow-on" wording. The reason (entries cannot be changed, and the interaction's own set is the one signal every reader sees) is sound and it keeps FR-008 and FR-009 true, but the approver should accept it knowingly: it is a departure from the instruction. Say so in the G3 pack.
- The five pass 1 "worth fixing" items above are still open; the table-name difference (`srih_activity` against `srih_activities`) is the one most likely to cost a task, because the contract, the CRs and the mock must match the merged plural names.
- A retry that crosses a Canberra midnight can give a second mention row; R-05 accepts this in words ("one notice more at worst"). Fine, but TS-11 does not name it; one line would close it.

## Assumed defaults for the approver (confirmed by approving G3)
| Item | Default | Contradicts a source? |
|---|---|---|
| OI-F035-11 | entry sets of 2 to 60, written before the interaction's set, shown only when the last is written | No, once the retry finding is fixed |
| DEC-F035-11 | one mention notice per colleague per record per Canberra day | No. It reads FR-016 "more than once" within a day; a later day is a new notice. The approver should know that reading |
| DEC-F035-05, -06, -09, OI-F035-01, plan assumptions | as pass 1 table | No (unchanged) |

## Checked and found sound
- The diff is narrow: ten files, all inside the feature folder, only the three decisions. No human-owned file changed (`git diff HEAD --stat`).
- Split arithmetic: 51 + 80 = 131 > 60; 80 = 60 + 20; 61 entries = 60 + 1, so 59 + 2; every set is within 2 to 60 and the interaction's set is 51. The B bound (1 + 40 + 10) matches F-016's limits as cited.
- No stale text: a search for "second change set", the old mention id key and "Open" for P11 found nothing left in the plan files.
- Mention id: the same colleague, record and day gives the same row on a retry, a second tab or a second send; `mentionKey` rule and the 409 for the same key with other colleagues are unchanged and tested; the contract text, data model and TS-11 agree.
- `details-updated` is consistent in the enum, `fieldNames`, UI-04, data-model §1.1 and §2, and TS-14 has the negative test.
- Open items: OI-F035-11 and DEC-F035-11 record the decision-maker, date, options and recommendation, and say G3 re-approves.
