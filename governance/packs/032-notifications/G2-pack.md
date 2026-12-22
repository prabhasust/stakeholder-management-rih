Needs input

# G2 pack — F-032 Notifications — prepared by agent for human review (revision 4, after spec feedback 3 and the pass 4 review)

This pack is for the product owner. The security lead is needed for OI-F032-EMAIL, OI-F032-SVC-CAPTURE, OI-F032-SVC-TEAMS, OI-F032-SECALERT and OI-01. The compliance owner is needed for OI-F032-RESTRICTED. The catalogue owner is needed for OI-02, OI-03 and the two SVC items. Under waiver WVR-001, one person may hold all of these roles.

**Before you sign**: the coordinator rejected the first pack and ruled on the open questions under DLG-001 (most restrictive option at each crossroads), in `specs/032-notifications/review/spec-feedback-1.md`. Those rulings (Q1, Q2, Q6, and Q3 narrowed) and the assumed defaults (Q3 to Q5) are not a person's decisions. Approving G2 confirms or changes each. **OI-F032-SVC-TEAMS must be settled before the plan gate; the plan gate will not pass while it is open.** No `[NEEDS CLARIFICATION]` marker is left in the spec.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/032-notifications/spec.md` | `38f05b030ac210d0319c340486f4e4061838419721ac9cbfea39ff800209a1ad` |
| `specs/032-notifications/checklists/requirements.md` | `3747aaa828e8f3aa7f3b268390cc33f7a1718bd2851820f01799c6eec3ceebad` |
| `specs/032-notifications/clarifications-pending.md` | `885e9a2bf9ba315d92b72e65254a55e0a307791ee536fbd0a622bc9517e03138` |
| `.specify/feature.json` | `34020a005e3089babac5aba6d8c97436425320b715be936bd66f5fbde9deb79f` |

The hashes were taken with `sha256sum` after the last edit to each file. They are to be re-checked with `check_gate.py --hash` by the reviewer.

## 2. Summary in five lines

- The hub sends the FS 6.17 notifications to hub users only, by Teams and into an in-hub list. **No email is built** (Ruling 1). Commitment reminders at 7 days, 1 day, on the day, then weekly while overdue; position submitted, approved or returned; risk escalation (cannot be muted, within 5 minutes); owner changed. The capture summary shows in the in-hub list only. FS-NOT-05 is F-031's.
- A Teams message says only the kind in words ("Commitment reminder") and links to the user's in-hub list. No title, name, date, badge or record link leaves the hub. The in-hub list and unread count re-decide access at every read. Restricted or ring-fenced records get an in-hub entry only (Rulings 2, 3).
- Reminders use exactly the SYS-006 "commitment reminder read" now in the catalogue. Event-driven sends are raised in the causing user's request and stored as entries the job reads. The job keeps a sent record per event, recipient and channel and never relies on the mock; an unknown outcome is held aside, not resent (Rulings 3, 6).
- The Teams connector (CON-04) offers send, health check and list of operations. The mock seeds content types 5, 6 and 28, gains the `teams.meeting` intake with a sample scenario, and removes no repeat. The access-plant test reads the mock's request log (Ruling 5, 7).
- The spec has 10 stories, 94 acceptance scenarios (91 before spec feedback 3, plus Story 1 scenarios 9 and 10 and Story 5 scenario 13), 47 FRs, 5 NFRs and 12 SCs. It holds 0 clarification markers, 3 assumed defaults (Q3 to Q5), 3 rulings (Q1, Q2, Q6) and 6 new open items.

## 3. Trace coverage

**Inferred** (checked by reading; not by script): every baseline ID the spec cites has a row in its coverage table, and every Covered or "Covered in part" row names an FR and an acceptance scenario.

| Status | IDs |
|---|---|
| Covered | FS-NOT-02, 03, 07; FS-COM-02; FS 6.17 mute rule; FS 5.4 reminder row; workflow 8.3, 8.4, 8.5; FS-RSK-02 (notice, in part); FS-REG-06; BRU-08 (notice); FS-SOC-05; FS-ACC-01 to 05 (notification surface); FS §9.3; S20; D12, D18, D20, BRU-12, FS-AIG-05; CON-04 send; SYS-006 reminder read; SIM-CON-01 to 08, 10; SIM-MCK-01, 03 to 18; SIM-M365-01, 02, 04 to 06; SIM §7.2 `teams.meeting`; SIM-DAT-01 to 04, 09, 10; IT-105, 40 to 42, 47 to 49, 101, 102; SYN-SEED-01 to 05; SYN §8 and §8.4 (types 5, 6, 28); SYN §9.6; SYN-TIM-01; SYN-KEY-04, 06; SYN-SAF-01, 06, 09; NFR-PERF-08, INT-13, INT-03, AVL-11, INT-05, 08 to 11, SEC-D01, D07, SEC-L01 (refusals), ARC-01, 02, RF-01, 03, 04, UX-01 to 05; MS-02, 05, 06, 08, 09, 18, 30, 31, 32; CF-01 to 05, 08 to 22; DC-05, DC-08, DC-10, DC-11; the brief's "hub users only" |
| Covered in part | FS-NOT-01, FS-NOT-04, FS-RSK-03, IT-12, IT-14 (no email: OI-F032-EMAIL); FS-NOT-06 (in-hub only: OI-F032-SVC-CAPTURE); FS-COM-03; FS-POS-04; FS-CAP-06; FS-DQ-05; FS-ADM-01; D19, NFR-SEC-A11 (OI-F032-SVC-TEAMS); SYS-003 (OI-02, OI-03); SIM §5.16 Teams row (OI-F032-R2CARRIERS); SIM §3.2 service row; IT-13, 127; NFR-PERF-10, CF-07; NFR-MNT-01 |
| Out of scope (with carrier) | FS-NOT-05, IT-20 (F-031); CON-04 tab (F-018); CON-04 transcripts, IT-54, 55 (Release 2); CON-02 notification mail (not built: OI-F032-EMAIL); SIM §5.2 security alert message (OI-F032-SECALERT); FS-SOC-03 (F-035); SIM-CON-09, NFR-INT-12 (at a client); SIM-MCK-02 (F-011); IT-43 to 46 (no direct call); SYN-SEED-06 (F-019) |
| Not applicable | SIM-M365-03 (no change notifications); SIM-DAT-06, 07 (kind and link only); CF-06 (no user-driven call) |
| Manifest decisions | 2 applied (simulated only, never live); 6 applied (UST environment); 1 not applicable (no AI output); 4 not used (no build-time AI writing, FR-013); 5 not applicable (no names in Teams items) |

## 4. Review results

- **Observed**: `check_gate.py --baseline` and `--gate G1` passed in the first pass; they were not re-run in this revision (not run).
- **Observed**: the requirements checklist passes on every item, including "no clarification markers" (0 left).
- **Observed**: the nine blocking findings and the worth-fixing list of the independent review were applied as ruled; the specify self-check list (`prompts/author-self-check.md`) was applied again (checklist iteration 2).
- **Not run**: a new independent E-review of this revision, and the traceability script.

## 5. Assumptions, rulings and open items

### Rulings by the coordinator (DLG-001), for a person to confirm

| Question | Ruling | What changes if you choose otherwise |
|---|---|---|
| Q1 email | B: no email; FR-040 "not built"; reverses F-017 Decision Q4 (OI-F032-EMAIL) | Add the CON-02 send requirements by change request, with the permission limited to one sender mailbox |
| Q2 identity for no-user reads | Listed SYS-006 reminder read for commitments; capture summary in-hub only; event-driven entries raised in the causing user's request | A listed no-user read for capture (OI-F032-SVC-CAPTURE) adds the scheduled summary back |
| Q6 Teams seed | SYN §8.4 types 5, 6, 28; `teams.meeting` intake; the hub reads none | If the hub is to read any of it, SYS-003 is widened and the AI flag changes |

### Assumed defaults, pending review

| Question | Default applied | Why | If you choose otherwise |
|---|---|---|---|
| Q3 Content (narrowed by Ruling 2) | A Teams message carries only the kind in words and a link to the in-hub list | SYS-003 is `general` only; handling table; FS-SOC-05; DC-08 | FR-010 to FR-012, FR-014, Story 6, SC-004, SC-005 change |
| Q4 Muting | Teams on or off per kind; risk escalation fixed on; in-hub list always | FS 6.17; nothing is lost | FR-015 and Story 6 change |
| Q5 Recipients | Nothing to recipients who may not open the record (the actor is told a count); primary owner only | FS-SOC-03 by analogy; DC-05 | FR-005, FR-010 change |
| P-07 Reminder timing | 9:00 am per step as a setting; first overdue notice the day after the due date, then every 7 days; a changed due date re-plans; a late-created commitment gets only the steps ahead | The review asked for exact values | Story 1 scenarios 1, 2, 6, 7 and FR-016 change |
| P-08 Escalation contacts | A setting per level; no repeat on the same level; ELT to Board notifies the Board once | The review asked for it | FR-004, FR-016, Story 3 scenarios 3, 6 change |
| A-03 Consulted users (spec feedback 3) | Consulted users are recipients under the same rules as informed users (FS-COM-02). They get an in-hub entry only for a record they may open. They get a Teams message only when the stored "Teams allowed" is yes. Muting follows Q4 | Follows FS-COM-02; the restriction comes from the access check and the stored decision, not from leaving them out | Story 1 scenarios 2, 9, 10 and FR-001, FR-002 change |
| B10 Teams allowed (ruled by the coordinator, spec feedback 2) | Each notification entry stores "Teams allowed: yes or no", set when raised under FR-010; reclassifying a record or moving it into a ring-fenced scope sets its pending entries to "no"; the job is record-blind and sends only entries still at "yes" (FR-010, FR-043, FR-045; Story 5 scenario 12) | Most restrictive; keeps MS-18 and the handling table | FR-010, FR-043, FR-045 and the record-change requests of other features change |

### Open items for a person

| Item | Owner | Due |
|---|---|---|
| OI-F032-SVC-TEAMS: list the job's Teams send as a no-user service use of SYS-003, content per Ruling 2 only | Catalogue owner and security lead | **Before the plan gate** (the plan gate will not pass while open) |
| OI-F032-EMAIL: notification email needs a send permission limited to one sender mailbox, an ADR and security lead approval; decide whether and where to build it | Product owner and security lead | Replanning |
| OI-F032-RESTRICTED: may a content-free Teams prompt be sent for restricted or ring-fenced records? Which scopes are ring-fenced? | Compliance owner | Before G3 |
| OI-F032-SVC-CAPTURE: list a no-user read for the daily capture summary, or confirm it stays in-hub | Catalogue owner and security lead | Before G3 |
| OI-F032-SECALERT: name the carrier for the F-008 security alert message, or change its class and target | Security lead | Before F-008 delivery is built |
| OI-F032-R2CARRIERS: "post a message", "meeting ended", "return a transcript" and chat have no carrier (Release 2) | Product owner | Replanning |
| OI-01: no Teams permission in the register | Security lead | Before G3 |
| OI-02: SYS-003 `acts_as` and classes (recipient identifier) | Catalogue owner | Before G3 |
| OI-03: SYS-003 `residency` placeholder | Catalogue owner | Before sandbox use |
| OI-05: roadmap proposals naming F-032 but not in its brief | Product owner | Replanning |
| A-01 to A-07, P-01 to P-06, P-09 | As listed in the spec | G3 or G5 |

OI-04 (carrier for Teams chat) is closed by Ruling 5.

Assessments the governance flags trigger before G3: ring-fencing and residency (D14); connector specification for CON-04 (D11); regulatory candidates REG-001, REG-002, REG-003 and REG-009, for the compliance owner. The AI flag is No: wording and seed text are fixed text by script (FR-013), and the connector reads none of the seeded content.

## 6. Changes since last approval

None approved yet. Since revision 3: spec feedback 3 applied, and the pass 4 review's mechanical fixes (hashes, A-03 row, counts, FS-COM-02 status). Spec feedback 3 covered: (1) A-03 and FS-COM-02, with consulted users now recipients under the informed-user rules (Story 1 scenarios 2, 9, 10); (2) FR-046, with F-032 wiring the "set to no" step in F-006's change path, and the plan to list the G3 change request and ADR for that change; (3) the FR-041 and Story 5 scenario 13 ring-fencing case; (4) the FR-002 timing for reminders, where the job sets "Teams allowed" from SYS-006 step 1 in the same run that sends. Since revision 2: spec feedback 2 applied (B10 "Teams allowed", SC-007, Story 8 scenarios 9 and 19, SC-010, FR-002, FR-007, FR-044; A-03 listed above). Not run: `check_gate.py`, a new independent review, the traceability script. Since the first pack: Rulings 1 to 9 of `review/spec-feedback-1.md` applied; the merged base re-read (SYS-006 catalogue entry, F-021 FR-016, F-022, F-031, WVR-PERF-01; pack now 2.31.0). Downstream effects are in `specs/032-notifications/review/impact.md`.

## 7. Agent self-check

- The spec says what and why, and names no language, framework or library. Every FR and NFR carries `(src: …)`, or an Assumption, Proposal or Ruling label.
- Baseline numbers are restated where used: 5 minutes; 7 days, 1 day, on the day, weekly; 10 seconds; HTTP 429; 50%; 20 access plants across the Microsoft mocks and 1 CON-04 plant (Observed); 4.5:1 and 3:1; five minutes to start the mocks.
- No human-owned file was edited. The catalogue, register, `features.yml` and F-017's spec are untouched; the changes they need are open items. No agent context file was updated, because that step does not apply here.
- No credential-like value appears in the spec (FR-037).
- Stop events: none. **INJECTION-SUSPECT**: none.

## 8. Recommendation (the agent's, not a decision)

Confirm or change the rulings and assumed defaults, settle OI-F032-SVC-TEAMS before the plan gate, and approve G2.

Waiting for human decision on G2.
