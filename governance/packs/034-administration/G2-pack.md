Needs input

# G2 pack — F-034 Administration — prepared by agent for human review

Addressed to the product owner. Q1, Q2 and Q3 also go to the security lead, and Q2 to the compliance owner. One person may approve under waiver WVR-001.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/034-administration/spec.md` | `0100b03cf8e0d1f65ed4c223651bf72f47de18ac07b046a006f6c4392d5035a0` |
| `specs/034-administration/checklists/requirements.md` | `5f81789b33afc38e4d95e59898d6a8d16de5735358a8e6cdd0e90a3df1526aaa` |
| `specs/034-administration/clarifications-pending.md` | `17229338361e735e76e6e4e0d218420cb6e1db1da4dfedc7b9bb0b6880a7c649` |
| `.specify/feature.json` | `32ae3feea5b1dd67cc31584b1ef94b7b134eb3f60ff42ee845634105cba16e83` |

The hashes come from `check_gate.py --hash`, taken after the last edit to each file.

## 2. Summary in five lines

- F-034 specifies the admin area (screen S18) from FS §6.19. It has 8 user stories, 35 FRs and 10 success criteria. The hub administrator keeps the reference lists (roles with their side, stakeholder groups, topics, categories, interaction types, status and sentiment scales) and the settings (review periods, stale threshold, reminders, notification defaults, measure targets). Changes need no code release, and the pack starts from the FS §5.4 defaults.
- Values are retired, never deleted (FS-ADM-02, BRU-09). A retired value stays on old records and links, marked "Retired", and cannot be picked. It can be reinstated. The last active value of a list, or the last role of a side, cannot be retired.
- Only the SRIH Hub Administrator changes anything, and the role sees no business record. Every change is logged with the old and new values, and nothing saves if the log cannot be written. F-006's access settings are never shown or changed here (Q3).
- The usage report (FS-ADM-03) and the success measures page (FS-ADM-04, FS §11, six measures) show whole-hub totals only, with no names (Q2). Measures owned by other features show "Not measured yet" until those features are merged (Q5).
- Test data comes from the pack generator and the answer key, extended where the pack lacks something (FR-033, FR-034). Nothing is written by hand, and no AI-written prose is used.

## 3. Trace coverage

**Inferred** (read while writing, not checked by a script): every baseline id the spec cites has a row in its coverage table.

| Status | IDs |
|---|---|
| Covered | FS-ADM-01, 02, 03, 04; FS §11; FS O9; FS §9.3, §9.2, §9.5, §9.6; FS §2.2; FS §5.2 Role, Stakeholder Group, Topic, Category, Setting; FS §5.4; FS-DM-08; BRU-09; NFR-CAP-03, SEC-A03, RF-03, SEC-L01, PRV-02, UX-01, 04, 05, 10, PERF-02, INT-03, INT-06, INT-11, SEC-D07; BI-02, BI-03; SYN-PRN-04, 07, SYN-KEY-04, 06, SYN-SEED-01, 02, SYN-TIM-01, SYN-SAF-01, 06; SYS-006, CON-08 |
| Covered in part | FS §9.4 S18; FS §5.2 Capture Item, AI Suggestion; FS O2; FS-REG-08; FS-INT-01; FS-DM-01, 02, 06; FS-DQ-02, 03, 05; FS-NOT-01 to 07; FS-PRI-02, 05; FS-RSK-01; FS-CAP-10, FS-BRF-01, FS-ASK-01, FS-COM-01, FS-ACC-06; FS-ACC-01, 04; NFR-MNT-01; NFR-DAT-08; NFR-ARC-10; NFR-RF-01, 04; SYN-SAF-02; SYN §8 types 24, 25 |
| Applied | Manifest decisions 1, 2, 4, 5, 6; constitution 1.4.0 P3, P7, P8, P10, P11; F-005 DEC-F005-01, FR-026; F-006 FR-006, 012, 017, 028, 031, D5; F-013 conventions |
| Open | FS-ACC-08, FS-ACC-10 and F-008 D-Q4: the access-report page (Q1, FR-035) |
| Out of scope | FS §5.2 AI Field Mode, FS-AIG-01, 02 (F-019); FS-ACC-11 (F-006, F-049); NFR-OPS-07 (UST service report); NFR-SEC-A08 (no carrier, P-02); BI-21 (F-047); F-013 FR-044 and roadmap X3, X5, X8, X12 (P-01) |

**Open trace inputs**: Q1.

## 4. Review results

- **Observed**: `check_gate.py --gate G0 --gate G1` and `--baseline` passed in this session.
- **Observed**: every hash in the spec's "Sources used" table matches the file as it is now (30 files).
- **Observed**: `spec.md` has 1 `[NEEDS CLARIFICATION]` marker (FR-035) and 15 `(assumed - pending review)` marks (grep).
- **Observed**: the requirements checklist passes every item except "No [NEEDS CLARIFICATION] markers remain", which fails on purpose for Q1. Two iterations were run; the Notes list the fixes.
- **Not run**: an independent E-review and the traceability script.

## 5. Assumptions and open questions

| Item | Owner | Status |
|---|---|---|
| Q1: Does F-034 add the page for F-008's access report and a Compliance Reviewer navigation item? | Product owner, security lead | **Open**, recommended A. Decide at G2; if yes, update the brief |
| Q2: The usage report and measures show whole-hub totals only, with no names and no split by scope or sensitivity | Product owner, security lead, compliance owner | Assumed default. **The one most worth a careful look** |
| Q3: "Groups" means stakeholder groups; the admin area never touches F-006's access settings | Product owner, security lead | Assumed default |
| Q4: The AI field modes section is filled by F-019; F-034 stores no mode | Product owner | Assumed default |
| Q5: Use and Commitments are worked out here; the other measures come from their owning features, or from a manual result | Product owner | Assumed default |
| A-03: a pilot user holds a business role; an active user opened the hub in the week. A-04: the words on screen. A-06: the monthly report is a UST process | Product owner | G2 |
| P-03: the refusal rules (duplicate names, reinstating, last active value, setting kinds) are proposals, not taken from a source | Product owner | G2 |
| CR-01: a change request on F-006 D5 for a whole-hub totals record kind | Tech lead, security lead | G3 |
| P-01, P-02: roadmap proposals, an access-settings screen and recertification have no carrier | Product owner | Next replanning |

### Assumed defaults

| Question | Default applied | Why | What changes if another option is picked |
|---|---|---|---|
| Q1 | None (open); recommended A | A adds scope that the brief does not have; B goes against F-008 D-Q4 | A or C: a story and an FR are added at plan; the D14 assessment covers a security-class page |
| Q2 | Whole-hub totals only; no names | Most restrictive; FS-ADM-03 and FS-ADM-04 are met as written | B: a named list of inactive users and a D12 case. C: a split by scope and level, with a D14 proof |
| Q3 | Stakeholder groups; access settings not touched | Keeps F-006's controls whole | B: an access-settings section through F-006's doors. C: a conflict with FS-REG-08 |
| Q4 | A section that F-019 fills | One owner for AI controls | B: F-034 edits Off and Suggest |
| Q5 | Use and Commitments worked out here; the rest come from their owning features or from manual results | No second definition (P3) | B: duplicate definitions. C: FS-ADM-04 is not met |

## 6. Changes since last approval

This is the first version; there is no earlier approval. An earlier run on 2026-12-04 wrote `spec.md` and `clarifications-pending.md` but no checklist or pack. This run checked those files against the baseline and fixed four self-check findings: FR-011 now restates the §6.17 channels; the coverage rows for NFR-DAT-08 and NFR-MNT-01 are corrected to "Covered in part"; Q1 now has a recommended option; and a wrong FR reference in Q2 is fixed.

## 7. Agent self-check

- The spec states what is wanted and why, and names no language, framework or library. Every FR carries `(src: …)`.
- The author self-check list for specify was applied. Numbers from the sources are restated in the requirements: the FS §5.4 defaults, the §6.17 channels, the §11 targets, 3 s for 95% of page loads, WCAG 2.1 AA and the 24-hour idempotency window.
- Governance flags:
  - Record surfaces: Yes. D14 is due before G3; the totals must reveal no record.
  - Person profiling: Yes. D12 is due before G3, because weekly activity is tracked.
  - Catalogue backend: Yes. SYS-006 through CON-08; no new connector.
  - AI: No.
  - Regulatory: candidates `REG-001` and `REG-003` for the compliance owner.
- No human-owned file was edited, and no agent context file was updated.
- Stop events: none. **INJECTION-SUSPECT**: none.

## 8. Recommendation (the agent's, not a decision)

Decide Q1 first. If the answer is A or C, add the access-report page to the F-034 brief in `features.yml`. Then confirm or change Q2 to Q5; Q2 (totals only) and Q3 (access settings stay with F-006) are the two most worth a careful look. Running `/speckit.clarify` is recommended, because one marker remains.

Waiting for human decision on G2.
