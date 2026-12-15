# Independent review: spec gate

Blocking findings: 1

Pass: 2. Verdict: **Not ready, 1 item to decide**. All five pass 1 blockers are fixed. The new one is in text added by the fixes (Q8, FR-017, FR-018). Reviewed `spec.md` (SHA-256 `5704ab2787e0`), `clarifications-pending.md`, the checklist, the G02 draft, `review/impact.md` and the G2 pack against `review/spec-feedback-1.md`, E01 and the specify list in `prompts/author-self-check.md`.

## Blocking

- **B6. `spec.md` Q8, FR-017, FR-018, "Data and classification" (change history row) and OI-09; `clarifications-pending.md` Q8; G2 pack 5.1: the digest's use of the change history is a new access that the default says it is not.**
  - `data-classification-privacy-standard.md` v2.4.0 shows class `security` to compliance reviewers only.
  - F-014 DEC-F014-13 says the **raw history** is shown to the compliance reviewer only. Q8 narrows this to "its values".
  - A business view of history at the fields' own classes is F-014 OI-F014-08 option (a). It was not taken, and may be chosen "only by a later change request". F-014 T-21 and P-04 rest on no door returning the history.
  - "The history entry used is the one a user may already receive" describes what the code allows (`access-reads.readChangeHistory`), not an approved right. **Observed**: I found no business-user route in `services/bff/src` that calls it.
  - Feedback 1 chose "from the hub's change history" on the basis that nothing adds an access right. The approver has therefore not decided this.
  - The entry also cannot do the job. It holds only `action` (create, change, archive), `by` and `at` (`connectors/record-store/mapping.ts:422-426`). It cannot tell an interaction's confirmation from a later edit, or a recertification from any other edit. OI-09 forbids both fallbacks (occurrence date, history values), so FR-018 and "new interaction" in FR-017 may not be buildable as written.

  Fix: the approver, as compliance owner, picks one now, and Q8, FR-017, FR-018, OI-09 and the pack say so:
  1. `PROPOSAL` (recommended): do not read history for the digest. Hold the dates it needs (interaction confirmed on, record last changed, last recertified) on the records at their own class. This replaces the "change history" wording of feedback 1 B5, and any new field needs an ADR and a G3 change request.
  2. Approve a narrow business view of history (record, date, kind) as a change request under OI-F014-08 option (a), and say how a confirmation and each kind are identified without history values.

## Worth fixing

- **`spec.md` FR-016, Reviewer note 1 and OI-04: the group-to-role mapping is also in the record store.** F-006 FR-012 makes it a setting the hub administrator changes, and F-006 DEC-F006-01 holds it as the `srih_setting` row `identity.hubGroupRoles`. FR-016 tells the job to use the mapping and never read the record store. OI-04 covers only the digest choices and defaults. The environment profile has its own copy (`services/bff/src/auth/auth-decision.ts:106`), which a settings change would not update. Fix: add the mapping to OI-04 and Reviewer note 1, including how the job sees an administrator's change.
- **`spec.md` Story 6 scenario 5 and Q8: "kind or 'updated'" lets a build that always says "updated" pass.** Fix: after B6, say which kinds must be named.

## Earlier findings (pass 1)

| Finding | Result |
|---|---|
| B1 digest read with no user present | **Fixed**: notice only, digest built as the user (FR-016, FR-017); NFR-SEC-A11 and D19 cited. See the first "Worth fixing" item |
| B2 data classes sent to Teams | **Fixed**: fixed words and a link, class `general`; NFR-INT-08 in FR-022 |
| B3 hub administrator counts | **Fixed**: administrator sees nothing; G02 draft option A corrected |
| B4 internal people | **Fixed**: FR-029, Story 3 scenarios 7 to 11, counts exclude them |
| B5 digest content undefined | **Fixed** as to definitions; building it from history is B6 |
| NFR-DAT-09 over-claimed | **Fixed**: "covered in part", dropped parts and proposed carriers listed |
| Missing SYN figures | **Fixed**: 14 unverified and 6 with no owner in FR-025; commitments to F-021 |
| "The seeded data steward" | **Fixed**: counts per named user |
| Story 9 scenario 1 reference | **Fixed** |
| FR-014 garbled | **Fixed** |
| Due today against overdue | **Fixed** |
| Missing scenarios | **Fixed**: Story 2 scenarios 8 to 10, Story 4 scenario 9, Story 6 scenario 15 |
| Story 8 scenario 4 wording | **Fixed** |
| SYS-007 / CON-09 | **Fixed** |
| F-032 dependency | **Fixed** in OI-02; the `features.yml` edit is a person's |

## Assumed defaults for the approver

| Q | Default applied | Reviewer's view |
|---|---|---|
| Q8 | Digest shows record, date and kind of change from the history entry; no value or field name | Showing no values is sound. The premise that this adds no access is B6 |

## Checked and found sound

- G1 and the baseline hashes pass (`check_gate.py --gate G1`, `--baseline`, run in this review). The G2 pack's hashes for the spec, checklist, clarifications and G02 draft match the files.
- The "No steward" counts (10, 5, 15, 15) and "Reviews due" counts (14, 1, 15, 15) agree with the FR-025 plants and with F-006's one data steward per scope and S&E leads in both scopes.
- "Mover" and "leaver" match F-009's definitions. The Moved or Left write stays within the catalogue's one service use (internal people only), and the F-014 exception is raised as OI-07.
- Recertify, confirm and owner-change rights agree with F-006 FR-004 and F-014 FR-012 and FR-025.
- Governance flags are answered, AI is "No" consistently, and nothing is sent outside the organisation.
- Not checked: the traceability script, the "Sources used" hashes, and where F-012 keeps run history.
