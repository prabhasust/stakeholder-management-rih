Ready for review

# G2 pack — F-014 Stakeholder register and organisation structure — prepared by agent for human review (round 2)

Addressed to the product owner (also security lead and architect under waiver WVR-001).
**Hold**: the spec may be reviewed now; the plan gate waits for F-013 to merge (`features.yml`, F-014 `start_early`, 2026-12-04).

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/014-stakeholder-register-and-organisation/spec.md` | `58622277dd988033d46cad14ee53ac2a5e209f44691d525b3b88f25351b53289` |
| `specs/014-stakeholder-register-and-organisation/checklists/requirements.md` | `609cf7f485909619d4051b2b2f845cd64eab623b682ed8394ae7ea013748b383` |
| `specs/014-stakeholder-register-and-organisation/clarifications-pending.md` | `d6c5396d1ae8b478f434a4787edb0a9c09df7810bffaddb5e5eab558514b7dbc` |
| `.specify/feature.json` | `41bdec501215b2d92ac875d87097b9a5e91c4980f8e1e61ff0fa2b3a802717bb` |

These hashes come from `check_gate.py --hash`, run after the last edit to each file.

## 2. Summary in five lines

- The register of people and organisations (FS 6.1, FS-REG-01 to 10): list and search, one record page for each person and organisation, create and update, archive, and an "Unverified" badge. The spec has 10 stories, 33 FRs, 3 NFRs and 12 SCs.
- The duplicate warning covers the same work email, or the same name under the same top organisation (units included, A-08). It reveals nothing about a record the user may not open. Trees hide a hidden level with no depth, gap or count left (FR-020).
- One primary owner at a time, with history; the primary owner is the responsible person (Q5). An SRIH Engager may only name themselves; secondary owners get no "own" rights; owner changes are audited.
- Internal people come from the directory and are written by a listed service identity that may create and update Internal people only, refused to user tokens (Q1 A; D19, NFR-SEC-A11, P6).
- The pack generator and answer key are extended with every register case (FR-030), all by script on the Local pack.

## 3. Trace coverage

**Observed**: every baseline id cited in `spec.md` has a row in its Scope coverage table. Round 2 added rows for NFR-SEC-A11 and constitution P6.

| Status | IDs |
|---|---|
| Covered | FS-REG-01 to 07; FS-DM-09; FS 2.2; FS 5.1, 5.2; FS 9.3, 9.5 to 9.7; FS-DM-06 to 08; BRU-01, 08, 10, 13; D2, D19; NFR-SEC-A11; constitution P6; NFR-UX-01, 04, 05, 06, 09, 10; NFR-SEC-D03, D07; NFR-PRV-02; NFR-DAT-06; NFR-CAP-03; NFR-RF-01; NFR-INT-09 to 11; SIM 3.2, SIM-CON-04, 06, 08; SIM-MCK-05, 15, 16; SIM-DAT-01 to 03, 06, 08, 10; IT-30, IT-109, IT-115, IT-121; SYN-PRN-04, 07; SYN-PPL-05; SYN-KEY-01, 04, 06; SYN-SEED-01 to 04; SYN-CHK-02, 04, 08, 11, 15, 16; SYN-SAF-01, 06, 09, 10; SYN-GEN-03, 06; SYN-TIM-01; BI-01 |
| Covered in part | FS-REG-08 (admin screens: F-034); FS-REG-09 (timeline: F-016; latest assessment: F-025; Brief me: F-030; "open" values and filter: F-021 to F-024); FS-REG-10 (AI exclusion: F-028; flag set on import: F-033); FS 9.4 S3 to S5; FS section 4, FS-ACC-01 to 04 (F-006); FS-DM-05 (F-015); FS-INT-06, BRU-03; FS-ADM-02, BRU-09; FS-MIG-03; NFR-PERF-02, 03 (load test: F-036); NFR-DAT-01; NFR-DAT-10 (F-028); SYN-ORG-01, 03, 04, SYN 7.3, 7.4 (name on the day: F-016); SYN 9.1, 9.3 to 9.6; SYN 12.2 |
| Out of scope | BRU-06 (F-028); NFR-PERF-01, 09, NFR 3.1 (F-036); NFR-DAT-09 (F-031); FS-ACC-05; FS-INT-04 (F-016); FS-ADM-01 (F-034); FS-NOT-07 (F-032); FS-R2-03 (Release 2); FS-DM-02 (F-005); FS 5.4 (F-025); SYN-SAF-05 (P-02) |

## 4. Review results

- **Observed**: in the requirements checklist, 16 of 16 items are ticked.
- **Observed** (grep): `spec.md` has 0 `[NEEDS CLARIFICATION]` markers and 0 "assumed - pending review" lines. `clarifications-pending.md` ends `assumed=0 open=0`.
- **Observed**: independent review pass 1 (`reviews/spec-review.md`) raised 2 blocking findings and 7 worth fixing; spec feedback 1 decided all of them. Each is applied; see section 6.
- **Not run**: no second independent review yet, and no traceability script.

## 5. Assumptions and open questions

**Open questions**: none. Q1 to Q5 are decided in `review/spec-feedback-1.md`.

| Question | Decision |
|---|---|
| Q1 | A: listed service identity, Internal people only, refused to user tokens |
| Q2 | A, changed: linked lists with stored status and no "open" filter (documents: type and date); organisation worked out over its people and units' people; Roles seen on person pages only |
| Q3 | B: behaviour only; screens are F-034's |
| Q4 | A: SRIH Data Steward who may update the record |
| Q5 | A, with effects (i) to (iii) |

**Assumptions** A-01 to A-08 are in `spec.md`. Check these in particular:
- **A-06**: an organisation's page, card, linked lists and "last contact" are worked out over its people and its units' people the user may open.
- **A-08**: a person in a unit points at the unit record. Its **Reviewer note**: if "ACT Government" (FR-030 item 1) is held as the root organisation record, every directorate shares that top organisation, so the name-and-organisation duplicate check becomes name-only across that government. Feedback item 4 is applied as written; you may name the level that counts as "top" instead.

**Proposals:** P-01 is now decided (catalogue entry on the base branch; merge before G3; SIM 3.2 at G7). P-02 is unchanged.

**Assessments triggered before G3:** ring-fencing and residency (D14), including confirmation of FR-020; privacy and automated-decision (D12); connector and mock specification updates for CON-08 (including the service-identity use) and CON-01 (D11); E09 check for agent-written names (WVR-002); cost model (D13), zero with the reason.

**Regulatory rows for the compliance owner**: REG-001, 002, 003, 004 and 007.

## 6. Changes since last approval

There is no earlier approval. Changes since round 1, by feedback item:

1. Q1 → FR-023, Story 7 sc. 4, SC-007, touchpoints, Actors, coverage rows D19, NFR-SEC-A11, P6; P-01.
2. Q2 → FR-001, FR-003, FR-004, FR-017, FR-031, Story 1 sc. 3 and 6, A-06.
3. Q5 → FR-012, FR-013, FR-014, Story 3 sc. 5, 7, 8, 9, SC-003.
4. Units → A-08, FR-007, FR-008, FR-019, Story 2 sc. 3, FR-030 item 5.
5. SYN 7.4 → FR-021 and coverage row name F-016.
6. FR-020 → most restrictive form; Story 5 sc. 4; SC-005; D14 confirmation.
7. Actors rows → Engager "updates own and shared"; owner assignment cited to FR-012.
8. Terms → "Proposed for the glossary", owner: glossary owner.
9. NFR-001 → measurement method labelled Proposal; coverage row now "Covered in part" (load test F-036).

Downstream impact: `specs/014-stakeholder-register-and-organisation/review/impact.md`.

## 7. Agent self-check

- A1, A4 and A6 were followed. No human-owned file was edited. Files written this round: `spec.md`, `clarifications-pending.md`, `checklists/requirements.md`, `review/impact.md` and this pack.
- The specify list in `prompts/author-self-check.md` was applied: coverage rows for every cited id; numbers restated; every FR has a scenario or SC; touchpoints by `SYS-`/`CON-` id; AI flag Yes with E09; no open question; the manifest's decisions table applied.
- The catalogue's SYS-006 `acts_as` change is not yet on this branch; the spec cites it as on the base branch, per feedback 1.
- Stop events: none. INJECTION-SUSPECT: none.

## 8. Recommendation (the agent's, not a decision)

Confirm A-06 and A-08 (and the A-08 Reviewer note), then approve G2. The plan starts once F-013 merges and the base branch, with the catalogue entry, is merged in.

Waiting for human decision on G2.
