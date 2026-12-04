Ready for review

# G2 pack — F-013 Record screens framework — prepared by agent for human review

Addressed to the product owner (Q1 and Q2 also to the security lead; one person under waiver WVR-001).

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/013-record-screens-framework/spec.md` | `169a5981ac32ce794eba9975cf914545dc55f2586354d250c0803ede4b06e194` |
| `specs/013-record-screens-framework/checklists/requirements.md` | `2ef3a45b3e89d47c1f425d114c5688e36c7c8ba78603660b311d71e56808b2cc` |
| `specs/013-record-screens-framework/clarifications-pending.md` | `fbcd6e6fc0c34f932b0c5ba5585468da4289879fb76fdf16802dbe44bb79b2de` |
| `.specify/feature.json` | `8a6d0dfb0a8eb97eda11692350097fc25fe930788b03498de0ab696f3d12026c` |

Hashes from `check_gate.py --hash`, taken after the last edit to each file.

## 2. Summary in five lines

- F-013 specifies the shared building blocks every MVP screen fills: list (paged, sortable, filterable, keyword search), record page (header, actions, tabs, masked fields, sensitivity badge, status bar), timeline, form, and the FS §9.5 components (8 user stories, 42 FRs, 10 success criteria). No record type's screen is built.
- One start command (`npm run start:local`) starts every merged mock, the backend-for-frontend, the background service and the web app with every merged door wired, in under 5 minutes with no tenant; a shared test helper starts the same thing from one definition; a door inventory check fails on any unwired door; the access probe runs every record door (constitution 1.4.0 P10, G1 decision 1).
- Record door conventions reuse what merged features already define (P3): cursor paging up to 100, the shared problem types, Idempotency-Key with F-006's 24-hour window and fresh access decision on repeat (P7), and one request identifier end to end (IT-47).
- F-005's hand-offs are honoured: no double submit (CHK015), several single-record calls reported one by one (CHK042), conflict keeps the user's input (Q5), and nothing is ever reported saved unless saved; input stays on screen when busy, slow or down (IT-85, IT-121).
- Test data comes from the pack: a framework answer-key entry per seeded test user and proved list (records, pages, masked fields, search hits, refusals, timeline groups), generator extended where the pack lacks what FR-041 lists.

## 3. Trace coverage

**Inferred** (read while writing, not by script): every baseline id the spec cites has a row in its coverage table.

| Status | IDs |
|---|---|
| Covered | FS §9.2 rules, §9.3 (role filter place, badge), §9.5, §9.6, §5.4; FS-ACC-03, 04, 05; BRU-10; NFR-PERF-02, 03; NFR-UX-01, 04 to 07, 09, 10; NFR-AVL-12; NFR-INT-02, 03, 06, 09, 10, 11; NFR-SEC-D06, D07; SIM-PRN-06, 12; SIM-MCK-05, 06, 08, 12, 14, 15; SIM-TEN-08, SIM-ENV-05, SIM §11.2; IT-42, 47, 85, 101, 121; SYN-KEY-04, 06; SYN-PRN-04, 07; SYN-SEED-01, 02; SYN §9.1, §9.3; SYN-SAF-01, 06; SYS-006, CON-08; design reference §1.1, §1.2, §1.3, §3; G1 decision 1; F-005 CHK015, CHK042, Q5, DEC-F005-10 |
| Covered in part | FS §9.4 S3/S4/S5/S7/S11, §9.7, §9.8, §5.2; FS-ACC-01, 02; FS-REG-01; FS-INT-04; NFR-PERF-10, 11 (Proposed); NFR-AVL-10; NFR-RF-01, 04; NFR-SEC-D08; SYN-SAF-02; design reference §5 decision 2; BI-04 |
| Applied | Manifest decisions 2, 4, 5, 6; constitution 1.4.0 P3, P7, P10, P12, P20 |
| Out of scope | FS-ROL-01 (F-015), FS-RPT-06 (F-027), FS-MIG-06 (F-033), FS-ACC-10 (F-008), NFR-PERF-01, 09 (F-036), design reference §1.4 (F-019, F-028), §1.5, §1.6 (F-035, F-025) |

**Open trace inputs**: none.

## 4. Review results

- **Observed**: the requirements checklist has all 16 items ticked after two iterations; iteration 1 found five FRs without an observable scenario and four ids without a coverage row, both fixed (see its Notes).
- **Observed**: `spec.md` has 0 `[NEEDS CLARIFICATION]` markers (grep).
- **Observed**: `check_gate.py --gate G0 --gate G1` and `--baseline` passed in this session.
- **Not run**: an independent E-review and the traceability script.

## 5. Assumptions and open questions

| Item | Owner | Status |
|---|---|---|
| Q1 three generic read doors (list, one record, search), each decided by F-006 — adds record surfaces (D14 before G3) | Product owner, security lead | Assumed default — confirm or change |
| Q2 no generic write door; write conventions and form proved through the start path against a merged write door | Product owner, security lead | Assumed default — the one most worth a careful look |
| Q3 page size 25 by default (setting), 1 to 100 allowed | Product owner | Assumed default |
| Q4 search = keyword search inside one list; global and meaning search stay F-028 | Product owner | Assumed default |
| Q5 list view state not in the address; kept for the session | Product owner | Assumed default |
| A-02 proving over tables the store already holds; A-03 "restricted" = above General; A-04 masked-field words | Product owner | G2 |
| A-01 reused merged parts; A-05 sandbox by a person; A-06 load speed by F-036 | Tech lead / product owner | G3 / G5 |
| P-01 to P-03 roadmap differentiators X2, X1, X10 named for F-013 but not in the brief: not built | Product owner | Next replanning |
| OI-01 a component or table package would need an ADR and G3 change request | Tech lead | G3 |

Defaults table (question, default applied, why, what changes otherwise) is in `clarifications-pending.md`.

## 6. Changes since last approval

First version; no earlier approval.

## 7. Agent self-check

- Spec states what and why; no language, framework or library named (the command name `npm run start:local` is the brief's own). Every FR carries `(src: …)`.
- The author self-check list for specify was applied; numbers from sources are restated in the requirements.
- Governance flags: record surfaces Yes (D14); catalogue backend Yes (SYS-006 via CON-08, read only); AI No; regulatory candidates REG-001, REG-003 for the compliance owner.
- No human-owned file edited. `AGENTS.md`/`CLAUDE.md` not touched; no agent context file update was needed.
- Stop events: none. **INJECTION-SUSPECT**: none.

## 8. Recommendation (the agent's, not a decision)

Approve G2 after deciding Q1 to Q5, with Q2 (no generic write door) and Q1 (new read surfaces) the two most worth a careful look. Running `/speckit.clarify` is optional: no markers remain.

Waiting for human decision on G2.
