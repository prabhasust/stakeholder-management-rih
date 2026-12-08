Needs input

# G2 pack — F-018 Capture — prepared by agent for human review

Addressed to the product owner, and to the security lead, catalogue owner and architect for the two open questions (under waiver WVR-001).

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/018-capture/spec.md` | `f7e9cc1fe60c1ded2b2a502ed45af758c164b70d2e2bd6a8aa596eab23a68b96` |
| `specs/018-capture/checklists/requirements.md` | `aeeb801e6a4bc187461920299428a024d297edc1a57f5e6d2298899593673cf7` |
| `specs/018-capture/clarifications-pending.md` | `c30def81a9dd232601935221d726af4ee61d3fab5cc655d618128c35c32d483e` |
| `.specify/feature.json` | `dbf762db01a3d05ab8ca50142a431f0728f0102c7138b46c43dacbe94ce4845c` |

These hashes come from `check_gate.py --hash`, run after the last edit to each file.

## 2. Summary in five lines

- **Capture (FS 6.4, FS-CAP-01 to 10)**: save one chosen email from Outlook; opt in to calendar matching of your own calendar; review each capture item, then confirm it as an interaction or dismiss it. The spec has 10 stories, 37 FRs, 3 NFRs and 13 SCs.
- **Nothing is saved until the user confirms** (BRU-02, manifest decision 1):
  - capture items are private to their user;
  - a dismissed item keeps only status, source type, reference, user and time;
  - confirming creates one Confirmed interaction under F-016's rules.
- **Calendar matching**:
  - off until the user opts in, and audited;
  - opt-out stops reads at once;
  - private, confidential and personal events are never offered;
  - two attendees give one interaction plus "Add me" (IT-09);
  - matches only people the user may open.
- **Attachments**:
  - stored through CON-05 in the folder for the interaction's scope and sensitivity;
  - with SharePoint down, the interaction is saved and the attachment is stored after recovery, with no content held meanwhile (IT-122);
  - other parts: Teams app package with single sign-on and phone quick log; capture rate recorded for F-031; the screen follows design-system §12.3, with pictures at 1440×900 and 390×844 (P21).
- **Pack**: it gains the capture cases of FR-035, including §9.4's "3 meetings and 2 emails" in the S&E lead's inbox at T, with answer-key outcomes per user. The pack version moves to the minor increase of the base (2.12.0 observed, so 2.13.0).

## 3. Trace coverage

**Observed**: every baseline ID cited in `spec.md` has a row in its Scope coverage table.

| Status | IDs |
|---|---|
| Covered | FS-CAP-01, 02, 04, 05, 08, 09; FS workflow 8.2; FS 5.2 capture item; FS 9.3; FS 9.4 S2; FS-ROL-02; FS-INT-05; FS-ACC-01 to 05, 07, 08; BRU-02, 11, 13; D5; NFR-PRV-02, 03; NFR-SEC-A07, D03, D07; NFR-UX-01, 04, 05, 06, 09, 10; NFR-AVL-10, 11; NFR-INT-03, 09; NFR-RF-01, 04; NFR-ARC-01, 02; NFR-AI-08; IT-05, 07, 08, 09, 10, 75, 77, 103, 114, 120 to 126; SYN-SEED-01 to 05; SYN-KEY-01, 02, 04, 06; SYN §9.4, §12.2 FS-CAP; P21 |
| Covered in part | FS-CAP-03 (Q2), FS-CAP-06 and FS-CAP-07 (AI part: F-020), FS-CAP-10 (dashboard: F-031); workflow 8.1 (AI steps: F-020); S20 (other settings: F-031, F-032); D12, D18; NFR-PERF-02, 07; NFR-PRV-06; NFR-UX-02; FS-ACC-09 |
| Open | IT-06 and the restricted part of SIM §5.5 "Correspondence" (Q3); D19 and NFR-SEC-A11 for calendar reads (Q2) |
| Out of scope | FS-ROL-03, FS-AIC-01 to 05, IT-11, SYN §10.3 (F-020); FS-NOT-06 (F-032); NFR-UX-08 (F-036 usability); NFR-PRV-01 (signed review before go-live); SYN §9.2 pilot volume of 35 (pilot pack) |

## 4. Review results

- **Observed**: in the requirements checklist, 15 of 16 items are ticked. The unticked one is "No [NEEDS CLARIFICATION] markers remain": 2 markers remain, in FR-009 and FR-023.
- **Observed** (grep): `spec.md` has 27 lines marked "assumed - pending review". `clarifications-pending.md` ends `assumed=3 open=2`.
- **Not run**: no independent review (E-review) yet, and no traceability script.

## 5. Assumptions and open questions

**Open questions: these need a person's decision.**

| Question | Interim applied | Owner | Choices |
|---|---|---|---|
| Q2: May calendar matching read a calendar while the user is not signed in? (F-017 OI-08; a source conflict) | Signed-in session only. Meetings that end while the user is signed out are offered within 30 minutes of next sign-in | Security lead | A interim (recommended); B stored delegated grant (needs ADR, consent records, threat model); C application permission (banned by the register) |
| Q3: How is IT-06 met while mail stays at or below `sensitive`? (F-017 OI-09, due at this gate) | Attachments take the user-chosen sensitivity. The restricted folder and label are proved that way; IT-06 with a seeded restricted letter is not met | Catalogue owner; product owner | A catalogue and register change; B baseline CR rewording IT-06 (agent's recommendation); C record as not met |

**Assumed defaults (pending your review).** None of these is a person's decision.

| Question | Default applied | Why | If you pick another option |
|---|---|---|---|
| Q1: Outlook capture option (O1, F-017 OI-04) | A: the user's own "Save to Hub" on one chosen email. The hub learns only its reference | Matches F-017's connector. No mailbox watch | B/C: CR to F-017 (category read, mail notifications); wider privacy review |
| Q4: AI in F-018? | A: none. Pre-fill only source facts and matched people. F-020 adds AI suggestions | Roadmap order (F-020 depends on F-018 and F-019) | B/C: AI behaviour, AI approvals and the suggestion log move here; F-020 shrinks |
| Q5: Attachment when SharePoint is down at confirm | A: save the interaction and keep only references. Re-read from the user's mailbox after recovery. Alert support when retries run out | Meets IT-122 without holding content (P20, DEC-F012-02 still open) | B: hold-aside store, after DEC-F012-02 closes; C: refuse the confirm (IT-122 not met) |

**Assumptions** A-01 to A-07 and **Proposals** P-01 to P-10 are in `spec.md`. Check these in particular:
- **A-02**: capture items and opt-ins need record-store tables. Expect an ADR and a G3 change request against F-005's schema.
- **A-03, OI-04**: no retention rule exists for waiting capture items.
- **P-09**: the capture inbox is offered only to roles with a create right.
- **OI-02**: Teams single sign-on changes the hub's Entra app registration (no new Graph scope). For the security lead.
- **OI-03**: `features.yml` lacks F-007 in F-018's `depends_on` (human-owned).

**Assessments triggered before G3:**
- ring-fencing and residency (D14) for the capture surfaces;
- privacy and automated-decision (D12) for calendar matching, pasted notes and the per-user capture rate (NFR-PRV-01; REG-004 to confirm);
- connector specification updates (D11) for CON-02, 03, 05, 08;
- field classification (D06) for the new capture fields;
- E09 for agent-written pack text under WVR-002;
- cost model (D13): zero, with the reason.

**Regulatory rows for the compliance owner**: REG-001, 002, 003, 004 and 009.

## 6. Changes since last approval

First submission; no earlier approval.

## 7. Agent self-check

- **Rules**: A1, A4 and A6 followed. Gate check G0 and G1 passed, and the baseline hashes matched (`check_gate.py --baseline`). No human-owned file was edited.
- **Files written**: `.specify/feature.json`, `specs/018-capture/spec.md`, `clarifications-pending.md`, `checklists/requirements.md` and this pack. The feature folder was made directly, as the skill's step 3 describes. The branch stays `sdd/F-018`.
- **Author self-check** (`prompts/author-self-check.md`, specify list) applied:
  - a coverage row for every cited ID;
  - numbers restated (30 minutes, 500 words, 3 meetings and 2 emails, 35, ≥ 80%, 3 seconds at 95%, 10-second delay, HTTP 429, five fault modes, 1440×900 and 390×844, 10/40/150 within 5%);
  - every FR has a scenario or an SC;
  - touchpoints named by `SYS-` and `CON-` IDs;
  - the AI flag is Yes, with E09;
  - facts kept apart from assumptions;
  - every open question has a default or interim behaviour in `clarifications-pending.md`;
  - manifest decisions 1, 4 and 5 applied.
- **Injection suspects**: none.
- **Stop events**: none. The agent context-file update step was not applicable.

## 8. Recommendation

**Agent's recommendation, not a decision**:
- Settle Q2 (security lead) and Q3 (catalogue owner and product owner) at this gate, or accept their interim behaviours for this build.
- Then approve G2, with Q1, Q4 and Q5 confirmed or changed.
- Run `/speckit.clarify` only if you want the open questions reworked before deciding.

Waiting for human decision on G2.
