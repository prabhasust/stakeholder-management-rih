Ready for review

# G2 pack — F-051 Theme across every screen — prepared by agent for human review (revision 2, after plan feedback 1)

Addressed to the product owner (also security lead and architect under waiver WVR-001), and to the coordinator, who re-approves G2 after this round. The folder keeps its original name, `051-design-system-families-for`. F-050 has merged (`a227fd7`).

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/051-design-system-families-for/spec.md` | `4c5c8f30f3dc3cc4e612359c8e77cbc27dcf8160d50f4e330ccc1a7978c62e7a` |
| `specs/051-design-system-families-for/checklists/requirements.md` | `578d498699a434ed6d3da35143d178c613958723d4317036f8dc45f61b6090bb` |
| `specs/051-design-system-families-for/clarifications-pending.md` | `327cc08bfb29be805dce6dba8963e994140413d140b42e15c1fcf822e2f048c3` |
| `specs/051-design-system-families-for/review/moved-out.md` | `7e50e984910da9d6c090a4209993a543c22aa5dde9f052b823d81af1b7568c91` |
| `specs/051-design-system-families-for/checklists/spec-changes.md` | `aebf19f80145b47c8b72ffe80354ed825e685047acd88d809b350a188cc66f31` |
| `specs/051-design-system-families-for/design/target.html` (acceptance picture) | `e8b004dd6bbc84d6e217063e9d6f60d01c7932c040486760ff26d089c3a73971` |
| `.specify/feature.json` | `dca98684581de18e050666b762076399e78887ef852a72e53003ae78af464765` |

These hashes are from `shasum -a 256`, taken after the last edit to each file in this round. They have not been re-taken with `check_gate.py --hash` (not run); the pack step should do that. The earlier G2 approval (spec `e8e1218eda3d…`) is **stale**: the spec changed.

## 2. Summary in six lines

- **F-051 is now the theme feature** (product owner decision, 7 Dec 2026): after it merges, every screen has the theme of `design/target.html`: a full-height brand sidebar with icons, a white header with an amber line, a grey canvas, white cards with round badge titles, coloured type strips, sentence-case controls and the system font. No compromises.
- **Moved out** (`review/moved-out.md`): the work-record family, board and matrix, the light social feed family, the command bar refinements, the Ask pane frame, the adoption guide and the family style-guide sections. Each goes to the feature named there (F-021, F-022, F-023, F-035, F-016, F-028, the record-search feature). F-051 claims none of them.
- **Story 0 expanded** (19 scenarios, FR-032 to FR-058): sidebar, header, SIMULATED DATA tag, canvas and cards, section titles, strips, controls, type, dark and contrast, the target's Home (tiles, four cards, "Open risks", two donut charts), every screen by name, and automated checks (FR-057). **FR-041 amended**: the two charts are filled now from counts of records the user may open; a refused Home card read shows nothing; trust facts come from the read's reply.
- **Proof replaced** (FR-044): a 1280 by 800 light screenshot of every screen, four named screens also in dark and contrast, each placed beside the target in the G5 pack; the coordinator checks them after phase 1 and at G5. Phase 1 (tokens, shell, components, sign-in, Home, list, person page) then **stop**; phase 2 holds the rest. 40-task cap.
- **Decisions in the feedback applied**: sentence case settled by the owner (no open conflict); capture inbox count absent until F-018; phone-width search icon; D14 and REG-004 as interim defaults for G5.
- The spec has 3 stories (0 to 2), 36 FRs (FR-016, FR-021, FR-024 to FR-027, FR-029 to FR-058), 3 NFRs and 13 SCs.

## 3. Trace coverage

**Observed**: every baseline ID cited in `spec.md` has a row in its Scope coverage table. The ids the earlier spec claimed and that moved out are listed as out of scope with their carrying feature, so none is claimed without a requirement.

| Status | IDs |
|---|---|
| Covered | FS §9.3 shell and header row (look); FS §9.4 S1 (Home, rows empty until features register cards; two charts filled); FS §9.2, §9.5 (sentence case, owner decision); FS §9.6, §9.7 (in part); FS §9.1 caution 2; FS §2.2; FS-ACC-05 (Home cards and counts); design reference §1.1, §2; NFR-UX-01, 03 to 07, 09, 10; NFR-PERF-02, 11 (in part); NFR-SEC-D07; NFR-INT-09, 10; SIM-PRN-08; SIM-DAT-01 to 03; SYN-KEY, SYN-SAF, SYN-GEN, SYN-TIM, SYN-SEED, SYN-PRN rows; BI-02; FE-26, 31 to 35 |
| Out of scope (moved) | FS §9.4 S2, S6 to S12, S21 and S1 to S21 screens; FS-COM, FS-RSK-01, FS-POS-07, FS-RPT-06, FS-SOC, D2, BRU-02, BRU-12, BRU-14, NFR-AI-06, NFR-PRV-04, NFR-SEC-D08, FE-12, FE-14 to FE-16, FE-19 to FE-22: carried by F-021, F-022, F-023, F-035, F-016, F-018, F-025 |
| Out of scope (new) | NFR-DAT-10 keyword search half: not added, by coordinator decision (new backend door; carrier open with the product owner) |

## 4. Review results

- **Observed**: the requirements checklist has 16 of 16 items ticked; iteration 4 records this round.
- **Observed** (grep): `spec.md` has 0 `[NEEDS CLARIFICATION]` markers and 5 lines marked "assumed - pending review" (Q6 and Q7, each in Clarifications and in A-07 or A-09). `clarifications-pending.md` ends `assumed=2 open=0`.
- **Not run**: `check_gate.py` (G0, G1, `--baseline`) was not re-run in this session (the command was not approved). No independent review of the revised spec and no traceability script yet.
- **Observed**: the client is not named in the spec.

## 5. Assumptions and open questions

**Decided by the product owner (Source, not assumed)**: sentence case (owner P-01, and the capitals conflict is settled, plan feedback 1 section 7); font stack and type scale (P-02); the shell refresh and My work Home; **the theme of the design target on every screen, no compromises** (7 Dec 2026).

**Assumed defaults, pending your review**:

| Question | Default applied | If you pick another option |
|---|---|---|
| Q6 Greeting hours and first name (A-07) | Morning before 12:00, afternoon 12:00 to 16:59, evening from 17:00, Canberra time; first word of the display name, none if absent | B: other hours |
| Q7 Hero "Log an interaction" button of S1 (A-09, P-04) | Shown only where the tile shows, sentence case | B: not built here |

Q1 to Q5 were accepted at G2 on 7 Dec 2026 and **travel with the moved-out stories**; F-051 no longer uses them.

**Assumptions to check**: A-04 (one possible new read for the donut counts; the plan names it and needs an ADR and a G3 change request), A-06 (Home summary line absent until the supplying features merge), A-08 (Home card registration is a framework change, not a door), **A-10 (new: outline icons added to the existing icon component as inline paths, no package)**, **A-11 (new: F-016's and F-028's screens merge before F-051 reaches G5 and are themed then)**, A-12 (hex values in the target are token proposals).

**Reviewer note for the coordinator (FR-042)**: the design target does not draw the Home help strip; FS §9.4 S1 lists it and the feedback does not remove it, so it is kept as one quiet line. Drop it at the phase-1 review if you prefer (OI-F051-11).

**Assessments triggered before G3**: ring-fencing and residency (D14) for Home counts and cards; privacy and automated decisions (D12); the cost model (D13), zero with the reason. Regulatory rows: REG-001 (Home counts and cards); REG-004 as an interim "not engaged", for the compliance owner at G5.

## 6. Changes since last approval

The G2 approval of 7 Dec 2026 covered spec `e8e1218eda3d…`. This round (plan feedback 1) changes the spec; the full list of 15 changes is in `checklists/spec-changes.md`. In short: Stories 1 to 6 and their requirements moved out; Story 0 expanded; FR-046 to FR-058 added; FR-036, FR-041, FR-043 to FR-045 amended; FR-044 and SC-012 replaced; SC-016 to SC-020 and A-10 to A-12 added. Effects on other artifacts are in `review/impact.md`.

## 7. Agent self-check

- A1, A4 and A6 were followed. No human-owned file was edited (`AGENTS.md`, `CLAUDE.md`, `.github/`, `governance/` other than this pack are untouched).
- The specify list in `prompts/author-self-check.md` was applied: every cited id has a coverage row, moved ids with their carrying feature; baseline numbers are restated (768 and 1199 px, 3 px accent, 4 px strip, 24 px title, 1280 by 800, 3 s at 95%, 2.5 s, 200 ms, 0.1, 4.5:1, 3:1); every FR has an observable scenario; touchpoints are named (`SYS-006`/`CON-08`); the AI flag is No; the questions in use have defaults in `clarifications-pending.md`; the manifest's decisions table is applied.
- Agent context file update: skipped (AGENTS.md rule: never ours to write).
- Stop events: none. INJECTION-SUSPECT: none.

## 8. Recommendation (the agent's, not a decision)

Confirm Q6 and Q7, A-04, A-06, A-08, A-10 and A-11, the moved-out hand-off, and the help-line note; then re-approve G2, because the spec changed.

Waiting for human decision on G2.
