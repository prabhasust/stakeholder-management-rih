Needs input

# G2 pack — F-017 Outlook mail and calendar connectors — prepared by agent for human review

Addressed to the product owner. Q2 and Q5 are also for the security lead, Q5 and Q6 for the compliance owner, and Q3 for the architect as catalogue owner. Under waiver WVR-001, one person may hold all of these roles.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/017-outlook-mail-and-calendar/spec.md` | `4b32a71b214620ec40d6c49909386c2291e5bbe6138368372bccf92d7f2b8f23` |
| `specs/017-outlook-mail-and-calendar/checklists/requirements.md` | `4692122cddca0fca839adbf7d29ab9a2c31a5c64254429d6f94c8e2ee47150e7` |
| `specs/017-outlook-mail-and-calendar/clarifications-pending.md` | `f7cb111fa185716032d65454ce502c339bf00647fc632b9e9507d18d1d9b7bc1` |
| `.specify/feature.json` | `790e42acca57a1d78bfd87a073b7f1f9b3d5716b8173e593290b680dbe12b1a2` |

Hashes come from `check_gate.py --hash`, taken after the last edit to each file.

## 2. Summary in five lines

- The hub reads one email the user chose to save, with its file attachments, from that user's own mailbox and as that user (CON-02). It reads the user's own calendar events, changes and change notifications, using that user's delegated permission, and never returns a private, confidential or personal event (CON-03, FS-CAP-02/03/05). There are 7 user stories, 68 acceptance scenarios, 38 FRs, 4 NFRs and 13 success criteria.
- Both connectors only read. Nothing is sent to anyone, so notification mail to hub users moves to F-032 (Q4 default). Neither connector has a list, search, change or delete operation. No application permission or service identity is used.
- A mail mock and a calendar mock copy Microsoft's documented interface for the operations used, including HTTP 429 with a retry time, the subscription address check and its expiry. They hold a mailbox and a calendar for each seeded user, take in the scenario engine's government mail and meetings, apply the "own mailbox, own calendar" rule, and offer the five fault modes.
- The seeds are built by script from the pack, extended where needed, with each item's scope, sensitivity, responsible person, who may see it and the mailbox or calendar it is in (SYN-SEED-01 to 05). Every seed is re-derived to the new pack version. Minimum counts per kind are tested (Q7 default).
- Every seeded mail and calendar item gets an answer-key entry naming its backend, its mailbox or calendar, and the expected result of each connector test (SYN-KEY-06). SYN-SEED-06, the assistant seed, is F-019's.

## 3. Trace coverage

**Inferred** (read while writing and while checking each row, not by script): every baseline ID the spec cites has a row in its coverage table, and every Covered or Partial row names an FR and an acceptance scenario.

| Status | IDs |
|---|---|
| Covered | CON-02 (read), CON-03; FS-CAP-05; D5, D12, D16, D19, D20, FS-AIG-05, BRU-12, BRU-13; SIM-CON-01 to 08, 10; SIM-MCK-01, 03 to 18; SIM-M365-01 to 06; SIM §5.16 Calendar row; SIM §3.2 Gov-Sim note, §7.2 events; SIM §6.2; SIM-DAT-01, 02, 03, 06, 07, 09, 10; SIM §13 rows; IT-08, 40 to 42, 47 to 49, 101, 102, 104, 109, 120, 126; SYN-SEED-01 to 05; SYN §8 types 1, 2, 3, 22, 23; SYN §8.4; SYN §9.6; SYN-TIM-01; SYN-KEY-04, 06; NFR-SEC-A07, A11, PRV-02, INT-03, AVL-11, INT-05, 08, 09, 10, 11, 13, SEC-D01, D07, ARC-01, 02; MS-07, 09 to 12, 30, 31; CF-01 to 22; DC-02, 05, 06, 07 |
| Covered in part | SYS-002, SYS-021 (data classes Q3, residency OI-03); FS-CAP-01, 02, 03, 04; FS workflows 8.1, 8.2; D18; BRU-02; SIM §5.16 Mail row; IT-07, 103, 114, 125, 127; SYN §9.1, §9.2; NFR-PRV-03; NFR-PERF-10; NFR-AI-08; NFR-RF-01, 04; MS-06 |
| Out of scope (with carrier) | CON-02 send (F-032, Q4); FS-CAP-06 to 10 (F-018); SIM-CON-09, NFR-INT-12 (at a client); SIM-MCK-02 (F-011); SIM §6.3 (sandbox only); SIM §6.4 (pilot pack); IT-05, 06, 09 (F-018); IT-12, 14, 20 (F-021, F-023, F-032); IT-43 to 46 (no direct call); SYN-SEED-06 (F-019); NFR-PRV-01 (privacy assessment before G3; F-018) |
| Applied | Manifest decisions 2 (all connectors and mocks simulated), 4 (WVR-002 build-time content), 6 (UST environment) |

**Open trace inputs**: Q3 (FR-020). The data classes for SYS-002 and SYS-021 must be settled by the catalogue owner before G3.

## 4. Review results

- **Observed**: `check_gate.py --gate G0 --gate G1` and `check_gate.py --baseline` passed in this session (waiver WVR-001 noted).
- **Observed**: an earlier run had left `spec.md` without its checklist, clarifications file or pack. This run checked the draft against the baseline. The cited texts of FS-CAP-01 to 05, CON-02, CON-03, SIM §5.16, SIM-M365-01 to 06, SIM-MCK-05 and 16, SIM-DAT-01 to 10, IT-06 to 09, IT-103, 104, 114, 120, 125 to 127, SYN-SEED-01 to 06, SYN-KEY-04 and 06, the SYS-002 and SYS-021 catalogue entries and the permission register were re-read. The **Observed** seed facts were re-checked: pack 2.5.0, 25 seeds, 1 restricted item in `sys-002`, 12 sensitive and 5 restricted in `sys-021`, 3 CON-02 and 2 CON-03 access plants, and no mail or calendar mock in `mocks/`. All 29 Sources used hashes were recomputed and match.
- **Observed**: the requirements checklist passed after two iterations. Iteration 1 found and fixed two FRs without an observable scenario, five FRs with negative wording that could be read two ways, and fourteen coverage rows without a scenario. It also split MS-06 into its own row and reclassified NFR-PRV-01. Details are in the checklist Notes.
- **Observed**: `spec.md` holds exactly 1 `[NEEDS CLARIFICATION]` marker, in FR-020 (Q3), and 7 assumed defaults.
- **Not run**: an independent E-review and the traceability script.

## 5. Assumptions and open questions

### Assumed defaults (confirm or change each one)

| Question | Default applied | Why | What changes if you pick another option |
|---|---|---|---|
| Q1 Capture option (FS O1) | Read one chosen message by reference, with attachments; no list, search, category pick-up or mail notifications | Least mailbox access; serves both O1 options | Option (b) adds a category read and mail notifications (IT-114 for CON-02) by change request |
| Q2 Identity for background calendar reads | The opted-in user's own delegated permission; "not signed in" if lapsed, no fallback; opt-in check and log stay in F-018 | Only option inside the register (`Calendars.Read` banned as application permission) and MS-07 | A service identity needs a register change and an ADR; signed-in-only reads put FS-CAP-03's 30 minutes at risk |
| Q4 Send notification mail to hub users | Not built here; F-032 builds it | No `Mail.Send` in the register; SIM §3.2 and the catalogue differ on the sending identity | Adds a send operation, a permission entry and an ADR, and the source conflict must be settled first |
| Q5 Events never returned | Private, confidential and personal; nothing returned, count only | The most restrictive reading of FS-CAP-05 | Dropping "personal" or the count changes FR-008, SC-002 and the seed |
| Q6 Attachment kinds read | File attachments and inline images with content; attached items and links listed "not read" | No extra permission | Reading linked files needs a files permission |
| Q7 Seed size | The minimum per kind in Story 4 scenarios 12 and 13, plus plants, fixtures, traps and canaries | Same pattern as F-005 Q1 and F-007 Q6 (product owner) | Pilot or Local volumes move work from F-048 into F-017 |
| Q8 Request limit for 50% headroom | Each connector's own limiter tested with a test-only limit; mocks throttle at Microsoft's documented limits with date; headroom measured at F-036 | The catalogue holds no limit; same as F-005 (DEC-F005-05) and F-007 | Recording a limit puts a number into NFR-002 and a headroom test into F-017 |

### Open: needs a person

| Item | Owner | Due |
|---|---|---|
| Q3 / OI-02: may SYS-002 carry `restricted` and SYS-021 carry `sensitive` or `restricted` (F-043 item S1)? This is a `[NEEDS CLARIFICATION]` marker in FR-020 | Architect (catalogue owner) | Before G3 |
| OI-01: `Mail.Read` and `Calendars.Read` (delegated) are `proposed` in the register; they need approval and consent records | Security lead | Before G3 |
| OI-03: the SYS-002 and SYS-021 `residency` fields hold a placeholder | Architect | Before sandbox use |
| OI-04: FS O1 capture option | UST architecture; product owner | Before F-018 plan |
| OI-05: move notification mail to F-032's brief at replanning, and settle SIM §3.2 against the catalogue on the sending identity (raised under A4 rule 4, not chosen) | Product owner; security lead | Replanning |
| OI-06: the own-connection platform check (FS-CAP-03 "[Confirm]") is run in the sandbox by a person | Security lead | Before MVP integration test |
| OI-07: no request limit in the SYS-002 and SYS-021 entries | Architect | G3 |
| A-01 to A-04 (reuse of F-002/003/004/006/012/043; seeded-user mailboxes only; sandbox by a person; placeholder scopes) and proposals P-01 to P-04 | Tech lead, security lead, compliance owner | G3 or as listed in the spec |

The assessments these governance flags trigger before G3 are: ring-fencing and residency (D14), privacy (mailbox and calendar reads, NFR-PRV-01), AI review E09 (build-time content under WVR-002, and injection traps), and the regulatory candidates REG-001, REG-002, REG-003 and REG-009 for the compliance owner to decide.

## 6. Changes since last approval

This is the first version; there is no earlier approval.

## 7. Agent self-check

- The spec says what is wanted and why. It names no language, framework or library. Every FR and NFR carries `(src: …)`. The baseline numbers it restates are 30 minutes, 10 seconds, HTTP 429, five minutes, 50%, 3,000 emails, 1,200 events and 20 access plants.
- The author self-check list for specify (`prompts/author-self-check.md`) was applied, and the findings are fixed (see section 4).
- Governance flags: record surface Yes (D14 and privacy assessment); catalogue backend Yes (SYS-002/CON-02, SYS-021/CON-03); AI Yes (E09: build-time content under WVR-002, injection traps); sending outside No; licence No; regulatory candidates named, not decided.
- No human-owned file was edited. `AGENTS.md` and `CLAUDE.md` were not touched, and no agent context file update was needed.
- Stop events: none. The earlier run left no stop note. **INJECTION-SUSPECT**: none.

## 8. Recommendation (the agent's, not a decision)

Approve G2 after deciding Q1, Q2 and Q4 to Q8. The ones most worth a careful look are Q4 (no send in F-017, which moves CON-02's notification purpose to F-032) and Q2 (delegated access for background calendar reads). Q3 is a [NEEDS CLARIFICATION] marker that must be settled by the catalogue owner before G3. It can be settled at G2 or through `/speckit.clarify`.

Waiting for human decision on G2.
