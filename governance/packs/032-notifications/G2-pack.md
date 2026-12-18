Needs input

# G2 pack — F-032 Notifications — prepared by agent for human review

This pack is for the product owner. Q1 and Q2 also need the security lead. OI-02 and OI-03 are for the catalogue owner, and OI-01 is for the security lead. Under waiver WVR-001, one person may hold all of these roles.

**Before you sign**: two questions are left open in the spec on purpose, because no safe default exists (Q1 email channel; Q2 source conflict). Four answers (Q3 to Q6) are the agent's recommended defaults, marked "(assumed - pending review)". They are not a person's decisions. Approving G2 confirms or changes each one.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/032-notifications/spec.md` | `be4f6ffb9d67fffca0ca9393d970c3c8aa56ef527d64cc6dd34e106e9f273bd4` |
| `specs/032-notifications/checklists/requirements.md` | `567bb624f3155b184ff41522af25f1e813efed238333f3ca9f6cfaaf1c3e466e` |
| `specs/032-notifications/clarifications-pending.md` | `5f129614f3facd9c70ea1014bced28bbf888eb984d09ea5a839b0922f713afca` |
| `.specify/feature.json` | `34020a005e3089babac5aba6d8c97436425320b715be936bd66f5fbde9deb79f` |

The hashes come from `check_gate.py --hash`, taken after the last edit to each file.

## 2. Summary in five lines

- The hub sends the FS 6.17 notifications to hub users only:
  - commitment reminders at 7 days, 1 day, on the day, then weekly while overdue;
  - position submitted, approved or returned;
  - risk escalation, which cannot be muted and arrives within 5 minutes;
  - owner changed;
  - a daily summary of capture items.

  Each goes in Teams and to an in-hub list. FS-NOT-05 (the weekly digest) is F-031's.
- A notification reaches only hub users who may open the record. It carries only `general` content (what happened, record kind, date, sensitivity badge, link), never titles, names or hidden fields (FS-SOC-05, DC-05, DC-08, SYS-003).
- The Teams connector (CON-04) sends as the service identity for notifications (SIM §3.2, D19), exactly once. It reports throttling, slowness, outage and bad data plainly. Its mock copies the Teams interface for that operation.
- The Teams seed is built by script from the pack: content type 28, at `general`, with access plants naming seeded hub users. It has answer-key entries for every connector test, and the pack version is raised.
- The spec has 10 stories, 75 acceptance scenarios, 41 FRs, 5 NFRs and 12 SCs. It holds 2 open clarification markers and 4 assumed defaults.

## 3. Trace coverage

**Inferred** (checked by reading while writing; not by script): every baseline ID the spec cites has a row in its coverage table, and every Covered or Partial row names an FR and an acceptance scenario.

| Status | IDs |
|---|---|
| Covered | FS-NOT-02, 03, 07; FS 6.17 mute rule; FS 5.4 reminder row; workflow 8.3 (steps 2, 3), 8.4, 8.5 step 2; FS-REG-06 notice; FS-SOC-05 text; FS-ACC-01 to 05 (notification surface); FS §9.3 header; S20 channels; D12, D20, BRU-12, FS-AIG-05; CON-04 send; SIM-CON-01 to 08, 10; SIM-MCK-01, 03 to 18; SIM-M365-01, 02, 04 to 06; SIM-DAT-01 to 04, 09, 10; IT-105, 40 to 42, 47 to 49, 101, 102; SYN-SEED-01 to 05; SYN §8 type 28; SYN §9.6; SYN-TIM-01; SYN-KEY-04, 06; SYN-SAF-01, 06, 09; NFR-PERF-08, INT-13, INT-03, AVL-11, INT-05, 08 to 11, SEC-D01, D07, ARC-01, 02, RF-01, 04, UX-01 to 04; MS-05, 06, 08, 09, 30, 31, 32; CF-01 to 05, 08 to 22; DC-05, DC-08; the brief's "hub users only" |
| Partial | FS-NOT-01, FS-NOT-04, FS-RSK-03 (email part, Q1); FS-NOT-06 (capture is F-018; Q2); FS-COM-02, FS-COM-03 (the views are F-021); FS-DQ-05; FS-ADM-01 (screen F-034); D18, D19, NFR-SEC-A11 (Q1, Q2); SYS-003 (OI-02, OI-03); SIM §5.16 Teams row; SIM §3.2 service row; IT-12, 13, 14, 127; NFR-PERF-10, CF-07 (headroom at F-036); NFR-MNT-01 |
| Open | CON-02 notification mail (Q1); MS-18 (Q2) |
| Out of scope (with carrier) | FS-NOT-05, IT-20 (F-031); CON-04 tab (F-018); CON-04 transcripts, IT-54, 55 (Release 2); FS-SOC-03 (F-035); SIM-CON-09, NFR-INT-12 (at a client); SIM-MCK-02 (F-011); IT-43 to 46 (no direct call); SYN-SEED-06 (F-019); SYN §8.4 types 5 and 6 (Q6; OI-04) |
| Not applicable | SIM-M365-03 (no change notifications); SIM-DAT-06, 07 (fixed wording); CF-06 (no user-driven call) |
| Manifest decisions | 2 applied (simulated only, never live); 6 applied (UST environment); 1 not applicable (no AI output); 4 not used (no build-time AI writing, FR-013); 5 not applicable (no names in Teams items) |

## 4. Review results

- **Observed**: `check_gate.py --gate G1` (which also checks G0) and `check_gate.py --baseline` passed in this session; waiver WVR-001 noted.
- **Observed**: the requirements checklist passes on every item except "no clarification markers". The 2 markers stay on purpose (Q1, Q2).
- **Observed**: the author self-check for specify found 5 kinds of gap, listed in checklist iteration 1. All are fixed.
- **Not run**: no independent E-review of this spec has run yet. Also not run: the traceability script.

## 5. Assumptions and open questions

### Open: a person must decide (markers in the spec)

| Item | Owner | Recommended |
|---|---|---|
| Q1: email channel. Should CON-02 send notification mail as the service (SIM §3.2), or should email wait for a change request? F-017 kept CON-02 read-only and pointed here (its Decision Q4 and OI-05) | Product owner; security lead | A: build in simulated mode; the register entry, ADR and SYS-002 correction come before sandbox use |
| Q2: source conflict (A4 rule 4) over reading record facts with no user present for reminders and the daily summary. On one side are D19, NFR-SEC-A11 and D12; on the other are SIM §3.2 (CON-08 acts as the signed-in user only), MS-18 and F-012 FR-003. This is the same shape as F-012's SC-01 | Product owner; security lead | B as interim: the owning feature records the reminder schedule as the acting user, and the job reads only that schedule |

### Assumed defaults, pending review

| Question | Default applied | Why | If you choose otherwise |
|---|---|---|---|
| Q3 Content | `general` only; no title, names, comments or hidden fields | SYS-003 is `general` only; FS-SOC-05; DC-08 | Widen SYS-003 first; FR-011 and SC-005 change |
| Q4 Muting | Per push channel per kind; risk escalation fixed on; in-hub list always | FS 6.17; nothing is lost | FR-015 and Story 6 change |
| Q5 Recipients and timing | Nothing to recipients who may not open the record (the actor is told a count); primary owner only; summary at 7:00 am when items wait | FS-SOC-03 by analogy; DC-05; FS-DQ-05 default time | FR-005, FR-006, FR-010 change |
| Q6 Teams seed | Content type 28 only, minimum counts per FS-NOT kind, plants at `general` | No reader of chats or transcripts; SYS-003 class | Catalogue change; AI flag becomes Yes |

### Other open items

| Item | Owner | Due |
|---|---|---|
| OI-01: no Teams permission is in the register; add and approve the least permission for the notification service identity | Security lead | Before G3 |
| OI-02: SYS-003 `acts_as` lacks "service for notifications", and its classes lack the recipient identifier (`general-personal`) | Catalogue owner | Before G3 |
| OI-03: SYS-003 `residency` placeholder | Catalogue owner | Before sandbox use |
| OI-04: carrier for SYN content type 5 (Teams chat) | Product owner | Replanning |
| OI-05: roadmap proposals naming F-032 but not in its brief (X4 audience preview, mover access receipt, support-access transparency); not built | Product owner | Replanning |
| A-01 to A-06, P-01 to P-06 | As listed in the spec | G3 or G5 |

Assessments the governance flags trigger before G3:

- ring-fencing and residency (D14), for the new notification surfaces;
- connector specification for CON-04 (D11);
- regulatory candidates REG-001, REG-002, REG-003 and REG-009, for the compliance owner to decide.

The AI flag is No, because notification and seed wording is fixed text produced by script (FR-013).

## 6. Changes since last approval

None. This is the first pack for F-032.

## 7. Agent self-check

- The spec says what and why, and names no language, framework or library. Every FR and NFR carries `(src: …)`, or an Assumption or Proposal label.
- The baseline numbers are restated where they are used: 5 minutes; 7 days, 1 day, on the day, weekly; 10 seconds; HTTP 429; 50%; 20 access plants; 4.5:1 and 3:1; five minutes to start the mocks.
- No human-owned file was edited. `features.yml`, the catalogue and the register are untouched; the changes they need are open items. No agent context file was updated, because that step does not apply here.
- Stop events: none.
- **INJECTION-SUSPECT**: none.

## 8. Recommendation (the agent's, not a decision)

Decide Q1 and Q2, or run `/speckit.clarify` for them, then approve G2 with Q3 to Q6 confirmed or changed. The agent recommends Q1 option A and Q2 option B.

Waiting for human decision on G2.
