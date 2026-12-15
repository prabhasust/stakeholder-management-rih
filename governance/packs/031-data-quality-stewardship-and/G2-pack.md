Ready for review

# G2 pack — F-031 Data quality, stewardship and weekly digest — prepared by agent for human review

Addressed to the product owner (also security lead and compliance owner, one person under waiver WVR-001). Revision 2, 2026-12-08, after spec gate feedback 1.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/031-data-quality-stewardship-and/spec.md` | `5704ab2787e02b60a19fe2c7cf216839f01f14b9b5dfb303614c897f9f6e5d00` |
| `specs/031-data-quality-stewardship-and/checklists/requirements.md` | `5ba0730ce4670b361c627e9e73b4dbd71fa50138356c8608b401d2f3311d66a7` |
| `specs/031-data-quality-stewardship-and/clarifications-pending.md` | `dd2ebd9aa6fd31fe17f78de565d2a56213407439f0631ab176293f457b38f815` |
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
- **Observed**: `spec.md` has 0 `[NEEDS CLARIFICATION]` markers. "(assumed - pending review)" appears on 4 lines: the label definition, and Q8 in three places. `clarifications-pending.md` ends `assumed=1 open=0`.
- **Observed**: the requirements checklist has 16 of 16 items ticked.
- The author self-check for specify was applied.

## 5. Decisions, defaults and open points

### 5.1 Assumed default (the only one)

| Question | Default applied | Why | What changes if another option is picked |
|---|---|---|---|
| Q8 What the digest shows from the change history (class `security`) | Record, date and kind of change (or "updated"); never a value or field name | Adds no access right (F-014 DEC-F014-13) | Showing field names needs a change request and a compliance decision |

Q1 to Q7 are decided in feedback 1.

### 5.2 Please check these readings of your feedback (spec, "Reviewer notes")

1. The notice job also needs each user's **day and channel**. They are not business records, but must reach the job without any record-store read with no user present (OI-04, for the plan).
2. **"Moved"** is read as F-009's mover (one scope's group to another's), not any group change.
3. A data steward clearing "Moved" is a **narrow exception** to F-014's "no user changes an internal person" and needs a change request at G3 (OI-07).
4. "Fixed wording for each section": no restricted line goes to mail or Teams any more, so the spec gives the notice text and each digest section's heading and empty text.

### 5.3 Other things to confirm

- NFR-DAT-09 carriers: F-016, F-021, F-022, F-023, F-024, F-034.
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

## 7. Agent self-check

- Written: this feature's folder and this pack. No human-owned file edited. Nothing committed or pushed.
- Stop events: none. Injection suspects: none.
- Assessments before G3: ring-fencing and residency (D14); privacy and automated decisions (D12).
- AI: **No**. New charge: **No**. New service use of the record store: **No**.

## 8. Recommendation (the agent's recommendation, not a decision)

Approve G2 with Q8 as written, after reading section 5.2 (notes 1 and 3 matter most: either could surface a change request at the plan).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/031-data-quality-stewardship-and/review/spec-feedback-1.md` | Feedback 1 | `8d4994906133` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/semantics/integration-catalogue.yaml` | v2.7.0 | `1b2e5801a998` |
| Full list | — | In `spec.md`, "Sources used" |

Waiting for human decision on G2.
