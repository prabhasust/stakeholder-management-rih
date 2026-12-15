Ready for review

# G2 pack — F-031 Data quality, stewardship and weekly digest — prepared by agent for human review

Addressed to the product owner (also security lead and compliance owner, one person under waiver WVR-001). Revision 4, after spec gate feedback 3 (coordinator, DLG-001, 15 Dec 2026). **The data handling scope of the digest and notice (FR-016 to FR-018, Q1, Q8) is not delegated and stays with you**; feedback 3 did not decide or confirm it.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/031-data-quality-stewardship-and/spec.md` | `da35b4f06d3220fe54a773158346eaf837cbebc0a31ee7750fb03057cdc6a875` |
| `specs/031-data-quality-stewardship-and/checklists/requirements.md` | `2fe3636606cef8a8920a7e66b66f959012be4d22508c924a60fa78bb45ad96b3` |
| `specs/031-data-quality-stewardship-and/clarifications-pending.md` | `46806c27eb8f209ef3b7ba14842bd03ded5c8fb25b977cdecc108d41629edcd3` |
| `specs/031-data-quality-stewardship-and/review/G02-FS-DQ-01-vs-F006-FR-006.md` (draft report) | `d86f9d32faaa4a7dae157889ca20b201d758478da0a0b85732956f1c115365bd` (draft, not an approval input) |
| `.specify/feature.json` | `a0f2f21ebc1bddbb4cc7a383309bb0c3b08a74cc5c9ba6e7e78915e857b9ad52` |

Hashes from `check_gate.py --hash`, taken after the last edit to each file.

## 2. Summary in five lines

- Every external person, organisation, issue and position gets a **named steward**; external people, organisations and positions get a **next review date**; a data steward **recertifies** in one action.
- **Stale flags**: no confirmed contact in 60 days, or Moved or Left. Internal people carry only the Moved or Left mark.
- A **Data quality page** for data stewards and the S&E lead: five lists and four measures. The hub administrator sees nothing of it until G02 is decided.
- A **weekly notice** (fixed words and a link, no record data) is handed to F-032. The **digest** is built when the user opens it, as that user. Commitments wait for F-021.
- The synthetic pack is extended with exact counts per seeded user. 10 user stories, 29 FRs, 5 NFRs, 12 success criteria. No AI.

## 3. Trace coverage

**Inferred** (read while writing, not by script); the full table is in `spec.md`, "Scope coverage".

| Status | IDs |
|---|---|
| Covered | FS-DQ-02, 03, 04, 06; FS-NOT-05; FS-ACC-08; FS §9.4 S17; NFR-DAT-01, 07, 08; NFR-INT-03, 06, 08, 09, 11, 13; NFR-SEC-A11, L01; NFR-RF-01, 04; NFR-UX; SYN §9.4 (overdue 9, unverified 14, no contact 3) and §9.5 (12, 5, 6) |
| Covered in part | FS-DQ-01 (administrator line withheld); FS-DQ-05 (notice, sending is F-032's, no commitments); **NFR-DAT-09** (dropped parts and proposed carriers listed in the spec: **please confirm**); FS-POS-07; FS §9.4 S20; SIM §3.2, §7.2/§8; IT-127 |
| Out of scope (carried by) | FS-R2-03 (Release 2); FS-R2-14 (F-044); FS-PRI-05 (F-025); SYN §9.4 commitments (F-021); ARIA defects (F-033); Teams seed (F-032); Pilot pack totals (OI-05) |

## 4. Review results

- Independent review pass 1: 5 blocking findings (`reviews/spec-review.md`). Feedback 1 decided all five; they are applied. **Not run** on this revision: independent review, traceability script.
- **Observed**: `check_gate.py --gate G1` and `--baseline` passed after the edits.
- **Observed**: `spec.md` has 0 `[NEEDS CLARIFICATION]` markers. One default is assumed - pending review: Q9, what clears Moved (spec clarifications, FR-009, Story 3 scenario 10). `clarifications-pending.md` ends `assumed=1 open=0`.
- **Observed** in revision 4: `check_gate.py --baseline` passed. **Not run**: independent review, traceability script.
- **Observed**: the requirements checklist has 16 of 16 items ticked.
- The author self-check for specify was applied.

## 5. Decisions, defaults and open points

### 5.1 Assumed defaults

One: Q9 (assumed - pending review, section 5.3). Q1 to Q7 are decided in feedback 1 and Q8 in feedback 2 (B6, option 1); both stay with you (not delegated):

| Question | Decision | Effect |
|---|---|---|
| Q8 What the digest reads to know what changed | The digest does not read the change history. It reads three dates from the records at their own class: interaction confirmed-on, record last-changed (`modifiedOn`, existing) and record last-recertified. Items show record, date and kind (confirmed, changed or recertified), never "updated", a value or a field name | No business-user route to history; F-014 DEC-F014-13, T-21, P-04 and OI-F014-08 stand. The plan lists every new date field, each with an ADR and a G3 change request (OI-09) |

### 5.2 Please check these readings of your feedback (spec, "Reviewer notes")

1. The notice job also needs each user's **day and channel**. They are not business records, but must reach the job without any record-store read with no user present (OI-04, for the plan).
2. **"Moved"** is read as F-009's mover (one scope's group to another's), not any group change.
3. **Rejected (feedback 3, FB3-4):** there is no steward exception. No user changes an internal person; Moved is cleared only by F-009's directory pick-up; F-014 FR-023 and SC-007 stand unchanged. No change request for it (OI-07 narrowed to the sync's own mark).
4. "Fixed wording for each section": no restricted line goes to mail or Teams any more, so the spec gives the notice text and each digest section's heading and empty text.

### 5.3 Other things to confirm

- **Q9 (assumed - pending review)**: Moved stays until the directory pick-up next sets another status; no timer, no new F-009 rule. Options in `clarifications-pending.md`.
- **OI-11, NFR-DAT-09 dropped parts and carriers (F-016, F-021, F-022, F-023, F-024, F-034): not confirmed.** They stay an open item for you; no feature is recorded as carrying them.
- **OI-01 interim kept (FB3-5):** the hub administrator sees nothing of the stewardless list, not even a count, until G02 is decided.
- New assumptions for you: A-15 (window ends inclusive), A-16 (the store sets `modifiedOn` on every write to the row; the plan confirms).
- A-13: planted counts are over records in the Network or Retail-facing scope alone.
- A-01 to A-14 and P-01, as owned in the spec.
- Your edit to `features.yml`: add F-031 to F-032's `depends_on` and the notice to its brief (OI-02).
- Open items OI-01 to OI-10, with owners and gates, are in the spec.

## 6. Changes since revision 1

- Digest: replaced "write and hand over the content" with notice only, content built as the user (B1, B2).
- Hub administrator: counts removed; G02 draft corrected, option A does change F-006 (B3).
- Internal people taken out of stewards, review dates, contact-age rule and measures; new FR-029 (B4).
- Digest content defined; commitments removed (B5).
- All "worth fixing" items applied; downstream effects in `review/impact.md`.

### Changes in revision 3 (feedback 2)

- B6: Q8, FR-017, FR-018, OI-09, the "Data and classification" row and section 5.1 now say the digest reads dates from the records, not the history.
- Group-to-role mapping: FR-016, Reviewer note 1 and OI-04 say the job uses the sign-in mapping (`identity.hubGroupRoles`, F-006 FR-012), not the environment profile's copy; how it reads it is the plan's.
- Story 6 scenario 5 names confirmed, changed and recertified, never "updated".
- Reviewer note: the three kinds mean an owner, steward or status edit is shown as **changed** (no separate kind), because only the three dates are read. A record recertified in the window is shown once, as recertified.

### Changes in revision 4 (feedback 3)

1. FR-017 states the recertified-once rule exactly: recertified wins, then changed, at most one item per record, even when a later edit is in the window; new scenario 5a and a planted case in FR-025. The window is inclusive at both ends (A-15).
2. OI-09 states the scope of `modifiedOn`: the record's own row only, any writer, not linked rows, no field or user. One consequence for you: an edit to a hidden field on the same row shows as **changed**, with no field name.
3. The superseded Q8 options, recommended default and consequences are removed from `clarifications-pending.md`.
4. Steward exception rejected: FR-029, FR-011, Story 3 scenario 10, Story 4 scenario 3, Reviewer note 3, Q3, edge case, actors and OI-07 now say no user changes an internal person.
5. OI-01 interim kept, worded in OI-01 and Q2.
6. NFR-DAT-09 carriers marked not confirmed, new OI-11.
7. FR-016 to FR-018, Q1 and Q8 marked not delegated (spec, Decision FB3 and the clarifications file).
8. Section 7 below lists the files.

## 7. Agent self-check

**Files changed on this branch** (`git diff chore/sdd-factory-setup...HEAD` is the branch's own work, plus this round's uncommitted edits; **Observed**). None is human-owned; nothing is under `governance/baseline/`, `governance/approvals/`, `governance/decisions/`, `.github/`, `.claude/` or `prompts/`, and neither `AGENTS.md` nor `CLAUDE.md` is touched.

| File | State |
|---|---|
| `specs/031-data-quality-stewardship-and/spec.md` | Added at specify; edited this round |
| `specs/031-data-quality-stewardship-and/clarifications-pending.md` | Added at specify; edited this round |
| `specs/031-data-quality-stewardship-and/checklists/requirements.md` | Added at specify; edited this round |
| `specs/031-data-quality-stewardship-and/review/impact.md` | Added; edited this round |
| `specs/031-data-quality-stewardship-and/review/G02-FS-DQ-01-vs-F006-FR-006.md` | Added; not edited this round |
| `specs/031-data-quality-stewardship-and/review/spec-feedback-1.md` | Added (reviewer's); not edited |
| `specs/031-data-quality-stewardship-and/review/spec-feedback-2.md` | Added (reviewer's); not edited |
| `specs/031-data-quality-stewardship-and/review/spec-feedback-3.md` | New this round (reviewer's, untracked); not edited |
| `specs/031-data-quality-stewardship-and/reviews/spec-review.md` | Added; not edited |
| `governance/packs/031-data-quality-stewardship-and/G2-pack.md` | Added; edited this round (this file) |

`git diff chore/sdd-factory-setup HEAD` also lists 11 files under `apps/web/src/features/capture/`. They are base-branch changes made after this branch merged the base, not this feature's work.

- Written: this feature's folder and this pack. No human-owned file edited. Nothing committed or pushed.
- Stop events: none. Injection suspects: none.
- Assessments before G3: ring-fencing and residency (D14); privacy and automated decisions (D12).
- AI: **No**. New charge: **No**. New service use of the record store: **No**.

## 8. Recommendation (the agent's recommendation, not a decision)

Approve G2 after reading section 5.2 (notes 1 and 3 matter most: either could surface a change request at the plan) and the revision 3 reviewer note on kinds.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/031-data-quality-stewardship-and/review/spec-feedback-1.md` | Feedback 1 | `8d4994906133` |
| `specs/031-data-quality-stewardship-and/review/spec-feedback-2.md` | Feedback 2 | `ad5e495ae256` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/semantics/integration-catalogue.yaml` | v2.7.0 | `1b2e5801a998` |
| Full list | — | In `spec.md`, "Sources used" |

Waiting for human decision on G2.
