Ready for review

# G2 pack — F-034 Administration — prepared by agent for human review

Addressed to the product owner, with the security lead for Q1 (access-report page), FR-017 (CR-02) and A-07, and the tech lead for A-08 (CR-03). One person may approve under waiver WVR-001. Revision 4: spec feedback 3 applied.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/034-administration/spec.md` | `b3e4a85065f038092e570a19eb6c4e8ee7efa27f85f60cc331bbea219109ef48` |
| `specs/034-administration/checklists/requirements.md` | `4287891fd38e969b4991c0f45769df20d51309e5729b9c11261a090db2bbab9f` |
| `specs/034-administration/clarifications-pending.md` | `f6c1a0c431ee37083e6a4c8a134e57b83132493a52089e57303ab058d8a88ca9` |
| `.specify/feature.json` | `32ae3feea5b1dd67cc31584b1ef94b7b134eb3f60ff42ee845634105cba16e83` |
| `specs/034-administration/review/impact.md` (supporting) | `be803ea6ca024d1a0869a96648c3c108548ff0d273e9958b0b0d7ae19c2ba8d8` |

Hashes taken with `shasum -a 256` after the last edit to each file (**Observed**).

## 2. Summary in five lines

- F-034 specifies the admin area (screen S18) from FS §6.19, plus the access-report page decided under Q1. It has 9 user stories, 36 FRs and 11 success criteria. The hub administrator keeps the reference lists (only the fields FS §5.2 gives each list) and the settings (review periods, stale threshold, reminders, notification defaults, measure targets).
- Values are retired, never deleted (FS-ADM-02, BRU-09). Roles, stakeholder groups, topics and categories need no schema change. Interaction types and rating-scale retirement stay in F-034. F-005 has no place for them, so their storage is CR-03 on F-005. CR-03 is a schema change: it needs an ADR and is decided at G3. Existing `srih_interactiontype` text and `srih_setting` scale values migrate without loss (decided in spec feedback 3; A-08 is now a decision).
- Only the SRIH Hub Administrator changes anything, and the role sees no business record. Every change is logged with old and new configuration values in F-006's log, readable by the Compliance Reviewer only, and sent as `admin.action` (CR-02 on F-006). F-006's access settings are never shown or changed here.
- The usage report and success measures page show whole-hub totals only. AI suggestions show Accepted, Edited and Rejected; "accepted (including edited)" is Accepted + Edited. Commitments = Open, In progress or Done, not archived; Cancelled left out.
- Story 9: the SRIH Compliance Reviewer opens "Access report" under Care, reading only through F-008's existing door. No export is shown until F-008 publishes one (A-07).

## 3. Trace coverage

**Inferred** (read while writing, not checked by a script): every baseline id the spec cites has a row in its coverage table, and every "Covered" row names a requirement and an acceptance scenario.

| Status | IDs |
|---|---|
| Covered | FS-ADM-01, 02, 03, 04; FS §11; FS O9; FS §9.3, §9.2, §9.5, §9.6; FS §2.2; FS §5.2 Role, Stakeholder Group, Topic, Category, Setting; FS §5.4; FS-DM-08; BRU-09; NFR-CAP-03, SEC-A03, RF-03, SEC-L01, PRV-02, UX-01, 04, 05, 10, PERF-02, INT-03, INT-06, SEC-D07; SIM §5.2 `admin.action`; BI-02, BI-03; SYN-PRN-04, 07, SYN-KEY-04, 06, SYN-SEED-01, 02, SYN-TIM-01, SYN-SAF-01, 06; SYS-006, CON-08; F-010 D5 |
| Covered in part | FS §9.4 S18; FS §5.2 Capture Item, AI Suggestion; FS §8.4; FS-MIG-01, 03; FS O2; FS-REG-08; FS-INT-01; FS-DM-01, 02, 06; FS-DQ-02, 03, 05; FS-NOT-01 to 07; FS-PRI-02, 05; FS-RSK-01; FS-CAP-10, FS-BRF-01, FS-ASK-01, FS-COM-01, FS-ACC-06; FS-ACC-01, 04, 10; NFR-MNT-01; NFR-DAT-08; NFR-ARC-10; NFR-RF-01, 04; SYN-SAF-02; SYN §8 types 24, 25 |
| Applied | Manifest decisions 1, 2, 4, 5, 6; constitution 1.4.0 P3, P7, P8, P10, P11; F-005 DEC-F005-01, FR-026, F-005 data model (CR-03); F-006 FR-006, 007, 012, 017, 028, 031, 034, D5; F-008 D-Q4, FR-008; F-013 conventions |
| Out of scope | FS §5.2 AI Field Mode, FS-AIG-01, 02 (F-019); FS-ACC-08 (F-006); FS-ACC-11 (F-006, F-049); NFR-INT-11 (sandbox evidence by a person, F-036; moved from "Covered" in this revision); NFR-OPS-07 (UST service report); NFR-SEC-A08 (no carrier, P-02); BI-21 (F-047); F-013 FR-044 and roadmap X3, X5, X8, X12 (P-01) |

**Open trace inputs**: none.

## 4. Review results

- **Observed**: `spec.md` has 0 `[NEEDS CLARIFICATION]` markers and 0 `(assumed - pending review)` marks. 33 lines carry "Decided, spec feedback 1" and 12 carry "Decided, spec feedback 3" (grep).
- **Observed**: FR-001 to FR-036 and SC-001 to SC-011 are present; 9 user stories; Story 1 now has 10 scenarios.
- **Observed**: the F-005 data model has no interaction-type table. The pack holds each rating scale as one setting row (`statusRating.scale`, `sentiment.scale`) and each interaction's type as `srih_interactiontype` text (`data/synthetic/hub-records.ts`). This is why CR-03 exists and why Story 1 scenario 10 checks the migration.
- **Observed**: F-008's spec and contract publish no export of the access report (A-07 still holds).
- **Observed**: the spec's "Sources used" table has rows for spec feedback 3 (`c679881f40dc`) and the pass 3 review (`f297aecc5d02`), and each matches its file.
- **Observed**: the requirements checklist passes every item (iteration 5).
- **Not run**: `check_gate.py` (not needed to apply feedback; see `prompts/apply-feedback.md`), the traceability script and a new independent E-review.

## 5. Decisions, assumptions and open items

| Item | Owner | Status |
|---|---|---|
| Q1 to Q5; Commitments definition; review findings 3 to 14 | Product owner | Decided by the coordinator agent under the product owner's overnight delegation (spec feedback 1, repeated in feedback 2). **Approving G2 confirms them** |
| A-08 / Q6: scope kept; storage is CR-03 on F-005 (a schema change, ADR, G3); existing data migrates without loss | Product owner | Decided by the coordinator agent under the product owner's delegation (spec feedback 3). **Approving G2 confirms it** |
| CR-03 (place for interaction types and rating-scale value states on F-005) | Tech lead, product owner | Schema change, so it needs an ADR and a G3 change request. If a person refuses it at G3, that person decides where these parts go |
| A-07: no export control on the access-report page until F-008 publishes an export door | Product owner, security lead | Assumption (most restrictive). Feedback 2 repeats "with F-008's export", but F-008 publishes none; Reviewer note in A-07 |
| `features.yml` F-034 brief does not yet name the access-report page | Product owner | A person updates it |
| A-03 pilot and active user; A-04 words on screen; A-06 monthly report | Product owner | Assumptions, G2 |
| P-03 refusal rules not stated by a source | Product owner | Proposal, G2 |
| CR-01 (totals record kind) and CR-02 (`admin.action` on F-006's sender) | Tech lead, security lead | G3 |
| P-01, P-02 | Product owner | Next replanning |

## 6. Changes since last review

Revision 3 was rejected with `specs/034-administration/review/spec-feedback-3.md`. It decides Q6 and narrows feedback 1 item 8. This revision:
- records Q6 / A-08 as decided (option A): interaction types and rating-scale retirement stay in F-034, and their storage is CR-03 on F-005, next to CR-01 and CR-02, decided at G3 with an ADR. The spec states the need and the CR; the plan proposes the design;
- adds to FR-001 that today's `srih_interactiontype` text and `srih_setting` scale values migrate without loss. Story 1 gains scenario 10, which checks it, and the Story 8 answer key gains the per-value record counts it needs;
- limits "no field is added, so no schema change" to roles, stakeholder groups, topics and categories in FR-001, Story 1 scenario 1, Key Entities "Reference value" and the Data classes row "Reference values", and states that CR-03 is a schema change needing an ADR (AGENTS.md);
- changes the CON-08 touchpoint from "no change" to "no new connector; F-005's schema changes only as CR-03 decides";
- says in the `clarifications-pending.md` header that all six questions are decided (pass 3 review, worth fixing).
Details: `checklists/requirements.md` iteration 5 and `review/impact.md`.

Earlier, revision 2 was rejected with `specs/034-administration/review/spec-feedback-2.md`, which repeats feedback 1 word for word; every point was already applied and stands. This revision also:
- answers the independent review's blocking finding: "no field is added" now covers roles, stakeholder groups, topics and categories only; interaction types and rating-scale value states get CR-03 on F-005 with an ADR at G3 (A-08, Q6); FR-001, FR-002, Story 1 scenarios 1 and 5, Story 2 scenario 7, Key Entities and the Data classes row updated;
- relabels the Q1 to Q5 rows as decided by a delegated agent and confirmed by approving G2 (review, worth fixing);
- adds a Reviewer note to A-07 for feedback 2's repeated export wording;
- adds acceptance scenarios to coverage rows that lacked them, moves NFR-INT-11 to "Out of scope" (F-036), and restates the seven-year retention default in FR-035 and Story 9.
Details: `checklists/requirements.md` iteration 4 and `review/impact.md`.

## 7. Agent self-check

- The spec states what is wanted and why, and names no language, framework or library (the F-008 door path and F-005 field names are cited in A-07 and A-08 as evidence only). Every FR carries `(src: …)`.
- Numbers from the sources are restated in the requirements: FS §5.4 defaults, §6.17 channels, §11 targets, four status tokens, 3 s for 95% of page loads, WCAG 2.1 AA, the 24-hour idempotency window, the seven-year retention default.
- Governance flags: record surfaces Yes (D14, including the access-report page); person profiling Yes (D12); catalogue backend Yes (SYS-006 through CON-08); AI No; regulatory candidates `REG-001`, `REG-003`.
- No human-owned file was edited, and no agent context file was updated.
- Stop events: none. **INJECTION-SUSPECT**: none.

## 8. Recommendation (the agent's, not a decision)

Confirm A-07 (or say which option you want instead), confirm the delegated decisions, Q6 / A-08 included, by approving, and update the F-034 brief in `features.yml`. Then approve or reject G2.

Waiting for human decision on G2.
