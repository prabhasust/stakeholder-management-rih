Needs input

# G2 pack — F-033 Migration, import and knowledge capture — prepared by agent for human review

Addressed to the product owner. Q5 also needs the catalogue owner and the compliance owner, and OI-01 needs the security lead. Under waiver WVR-001, one person may hold all of these roles. This is the first version of the pack.

**Please note before you sign**: one question (Q5) is applied as an interim, "interim, owner to decide A or B", on the coordinator's instruction (spec feedback 1), because two approved sources conflict. Six questions have a recommended default applied and marked `(assumed - pending review)`. **None of these is a person's decision.** Approving G2 confirms them; changing one changes the spec lines listed in `clarifications-pending.md`.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/033-migration-import-and-knowledge/spec.md` | `92cc668ae574293bddc5745ac6275160100dbc4d692583b35242c00e7758d09f` |
| `specs/033-migration-import-and-knowledge/checklists/requirements.md` | `d9a9b9f4dca406d9137b0f07d7575092874d7f0655f83d4e93857d7a0fa4f505` |
| `specs/033-migration-import-and-knowledge/clarifications-pending.md` | `874390e192e9fa62b48e900cc2e36b246c7f7f67e848c093c35e65b5984dfa15` |
| `.specify/feature.json` | `bcd0d71db27c35bd86f38d8ac88cac10ab1a470c039ff8de38b4c419646002df` |

The hashes come from `check_gate.py --hash`, run after the last edit to each file (**Observed**).

## 2. Summary in five lines

- A data steward imports people, organisations and history from a staged ARIA extract and from the S&E master spreadsheet (read through CON-07). Every row is checked and ends Loaded, Merged or Rejected with a reason. The spreadsheet wins, and a conflict report lists every difference. Rows loaded unchecked are flagged Unverified. Migration review (S19), reconciliation by table and sign-off are included (FS-MIG-01 to 04, 07; IT-21).
- A user imports their own OneNote notebooks once, read-only through CON-06, and each page becomes one capture item. AI proposes an interaction, and nothing is kept unless the user confirms (FS-MIG-05; IT-22, IT-107; MS-33).
- Every list offers "Export to Excel" to roles with export rights, carrying only the rows the user sees, with masked fields masked. Every export is logged, with an alert above 500 rows. Refresh runs only when the user starts it, through CON-07 as that user (FS-MIG-06; IT-108).
- A knowledge capture session record stores its transcript. AI proposes people, interactions, issues and state of play. The participant confirms each one, and a steward spot-checks before the session closes (FS-KCS-01, 02).
- There is a notes mock and a workbooks mock, with seeds built by script from the pack. Each seed item carries scope, sensitivity, responsible person and who may see it. The pack gains content types 17 to 20, the migration defects and answer-key entries for every connector and migration test (SYN-SEED-01 to 06, SYN-KEY-06). Totals: 8 user stories, 95 acceptance scenarios, 55 FRs, 5 NFRs and 13 success criteria.

## 3. Trace coverage

**Inferred** (checked row by row while writing, not by a script): every baseline ID the spec claims has a row in its Scope coverage table, and every Covered or Partial row names an FR and a scenario.

| Status | IDs |
|---|---|
| Covered | FS-MIG-01 to 06 (06 under the Q5 interim), FS-KCS-01, 02; FS workflow 8.8; S19; FS §9.8 export note; FS data-model rows Knowledge Session and Migration Batch and Row; SIM §5.16 Notes and Workbooks rows; SIM §5.8 rows; SIM-CON-01 to 08 and 10; SIM-MCK-01 to 18; SIM-M365-01 to 06; SIM-DAT-01 to 03 and 07 to 10; IT-21, 22, 107, 108, 40 to 42, 47 to 49, 101, 102; SYN types 14, 17 to 20; SYN §8.4; SYN-SEED-01 to 06; SYN-KEY-02, 04, 06; SYN §9.6 plants; SYN-CHK-15, 16, 19; SYN §13.2 step 6; NFR-INT-03, 05, 08, 09, 10, 13; NFR-SEC-D05, L03; NFR-DAT-01; NFR-PRV-02, 04; NFR-UX-01; MS-06, 09, 12, 33; CF-01 to 06 and 08 to 22 |
| Covered in part | FS-MIG-07 (making ARIA read-only is the client's action); FS workflow 8.7 (client rehearsals and production load); FS-REG-10, FS-REG-02, FS-ACC-02/05/08, FS-AIC-01 to 03 and 05, FS-AIG-03, FS-CAP-04, FS-DM-07, BR-23, BI-18; CON-06 / SYS-005 and CON-07 / SYS-022 (sandbox run by a person; OI-01, OI-03); IT-115; SYN 9.4 and 9.5 migration rows (Q7); SYN-CHK-08; NFR-AI-06, 08, 09; NFR §15 migration rehearsal; CF-07 (headroom measured at F-036) |
| Out of scope (with carrier) | SIM-CON-09 and NFR-INT-11, 12 (a person, at sandbox or client); NFR-INT-01 (live is the client's decision); NFR-AI-11, 12 (approvals by people); SIM-DAT-06 canaries in these seeds (Q4, OI-04); SYN 9.5 data-quality rows (F-031, F-022) |
| Missing | None found (**Inferred**) |

## 4. Review results

No independent review (E-review) has run on this spec yet. The author ran the self-check:

- The specify list in `prompts/author-self-check.md`.
- The Spec Kit quality checklist, in 2 passes.

Pass 1 found 6 gaps, and all 6 are fixed (`checklists/requirements.md`, Notes). Critical/High findings: none known. **Recommendation**: run the independent spec review before G2 is decided.

## 5. Assumptions and open questions

**Interim applied, owner to decide A or B (0 markers in `spec.md`)**

| Question | Owner | Detail |
|---|---|---|
| Q5: may an Excel export or refresh carry `sensitive`, `opinion` or `restricted` fields and rows the user can see? | Product owner, catalogue owner, compliance owner | FS-MIG-06 ("downloads the list the user can see") and IT-108 (export through CON-07) conflict with NFR-INT-08 and the SYS-022 classes (`general`, `general-personal`). Option A is applied as the interim (the workbook carries only `general` and `general-personal` and says what was left out). Options are in `clarifications-pending.md`. The final decision is not delegated |

**Assumed defaults, pending review (not decisions)**

| Question | Default applied | Why | If changed |
|---|---|---|---|
| Q1 OneNote page as document | Stored only on confirm; a dismissed item keeps only the F-018 minimum | Matches FS-CAP-04 and DC-12 | Document written at import; FR-019 and SC-005 change |
| Q2 Which AI | The existing AI capture path (F-020 via CON-11); session kinds added to it; no new AI service | One AI review point; no new service | New AI service and ADR, or FS-MIG-05 and FS-KCS-02 out |
| Q3 Who may do what | Data steward imports and signs off; users import their own notebooks; a steward or S&E lead creates sessions; the participant confirms; export follows FS 2.2, with Engager limited to their own views and Hub Admin never | Narrowest reading of FS 2.1 and 2.2 | FR-010, FR-029 and FR-031 change |
| Q4 Data classes for SYS-005 and SYS-022 | Catalogue classes only. The `sensitive` workbook plant in `sys-022.json` is replaced (**Observed**, pack 2.17.0). No canaries go in these seeds | Follows the catalogue | Catalogue change first; seeds gain restricted items |
| Q6 Refresh | Started by the user only, through CON-07 as that user | NFR-INT-13 | A standing grant (ADR), or no refresh |
| Q7 Volumes | At least one of each kind in the Local pack. The pilot counts (40, 55, 30, 20, 14) are recorded and reached with the Pilot pack | The product owner's earlier pattern (F-005, F-007, F-017) | Exact counts now; the cast grows |

**Open items for people**

| ID | Item | Owner | Due |
|---|---|---|---|
| OI-01 | The permission register has no entry for OneNote or workbook access (**Observed**). MS-06 needs an approved, delegated entry before code uses it | Security lead | Before G3 |
| OI-02 | The roadmap lists F-014 and F-016 as dependencies. The spec also needs F-007, F-018, F-019 and F-020 (P-01) | Product owner | Before G3 |
| OI-03 | Residency for SYS-005 and SYS-022 is not recorded ("<confirm tenant location>") | Architect | Before any sandbox run |
| OI-04 | Ring-fenced (Retail-facing) notes and workbooks cannot be imported or seeded, and canaries cannot be placed, while Q4 stands | Catalogue owner, product owner | G2 |
| OI-05 | The Q5 conflict | Product owner, catalogue owner, compliance owner | G2 |
| OI-06 | Who closes a session whose participant has left | Product owner | Before G3 |

Assumptions A-01 to A-11 and proposals P-01 to P-08 are in the spec's "Assumptions and proposals" table.

**Governance flags answered Yes**:

- Surface (D14).
- Opinion about people (D12, `REG-004`).
- Catalogue backends (D11 for CON-06 and CON-07).
- AI behaviour (NFR-AI-11, NFR-AI-12, E09).
- Usage cost (D13).
- Regulatory: `REG-001` to `REG-004`, `REG-006` to `REG-009`. Whether each one applies is for the compliance owner to decide.

## 6. Changes since last approval

Spec feedback 1 applied: Q5 interim A and its marker removed (0 markers); SC-007, Story 4 sc. 2 and FR-030 marked as following Q5; leaver rule stated (A-12); Engager sees no export until F-027; simulated-data note (P-09); record source set from the batch source (FR-013); baseline IDs cited for FR-039 and FR-045; OI-02 noted, `features.yml` not edited. See `review/impact.md`.

## 7. Agent self-check

- **Gates**: `check_gate.py --gate G0 --gate G1` printed GATE CHECK PASSED, and `--baseline` printed GATE CHECK PASSED (**Observed**). WVR-001 note shown.
- **Baseline**: the first 12 characters of every baseline hash in Sources used match the manifest (**Observed**).
- **Human-owned files**: none edited. Files written: the spec folder, this pack and `.specify/feature.json`.
- **Agent context file**: no agent context file was updated, because `AGENTS.md` and `CLAUDE.md` are not the agent's to write.
- **Names**: no client name, real person's name or real address appears in the spec (**Observed** by search).
- **Stop events**: none.
- **INJECTION-SUSPECT**: none.
- **Not run**: build, test, lint, typecheck, scan. This is a specify stage and no code changed.

## 8. Recommendation (agent's recommendation, not a decision)

1. Confirm Q5 option A as the interim, or choose B, with the catalogue owner and the compliance owner.
2. Confirm or change Q1 to Q4, Q6 and Q7.
3. Assign OI-01 and OI-02 before G3.
4. Run the independent spec review.
5. Then approve or reject G2.

Waiting for human decision on G2.
