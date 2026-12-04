Ready for review

# G2 pack — F-017 Outlook mail and calendar connectors — prepared by agent for human review

Addressed to the product owner. OI-08 is for the security lead, and OI-09 for the catalogue owner and the product owner. Under waiver WVR-001, one person may hold all of these roles. This is the fourth version of the pack. It follows spec feedback 3 (`specs/017-outlook-mail-and-calendar/review/spec-feedback-3.md`). Feedback 3 confirms that every feedback 1 decision stands and keeps Q3 for this build. It also decides the blocking finding of the independent spec review, pass 2 (`reviews/spec-review.md`), by asking for a text-only fix.

**Please note before you sign**: the coordinator agent wrote the Q1 to Q8 decisions under a delegation that is recorded nowhere in `governance/approvals/` or `governance/decisions/` (**Observed**). Approving G2 is what confirms them as a person's decisions. Decision Q3, kept by feedback 3, also means three things while it stands. No feature can meet IT-06 or the restricted part of SIM §5.5 "Correspondence" through mail. F-043 Story 3 scenario 3 loses its input, and S1's owner (the catalogue owner) must accept that. All three are open item OI-09, for the catalogue owner and the product owner, due before F-018's spec gate.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/017-outlook-mail-and-calendar/spec.md` | `fe2a8e593cfb62346d099d96df60188e5800cd39213f51f880acb781510d1274` |
| `specs/017-outlook-mail-and-calendar/checklists/requirements.md` | `c5c8cc7d128ae3983d7209612484ed6e69442839074f8b71fbff0be120ace2ec` |
| `specs/017-outlook-mail-and-calendar/clarifications-pending.md` | `41d41c11f6a373a037e571bc9adedc92be3ebd914bbfc7ba37bdd7c717167bd9` |
| `.specify/feature.json` | `790e42acca57a1d78bfd87a073b7f1f9b3d5716b8173e593290b680dbe12b1a2` |

Hashes come from `check_gate.py --hash`, taken after the last edit to each file.

## 2. Summary in five lines

- The hub reads one email the user chose to save, with its file attachments, from that user's own mailbox and as that user (CON-02). It reads the user's own calendar events and changes, only in the user's own signed-in session and with their delegated token. It never returns a private, confidential or personal event (CON-03, FS-CAP-02/03/05). There are 7 user stories, 69 acceptance scenarios, 39 FRs, 4 NFRs and 13 success criteria.
- No calendar read is made while the user is not signed in. There is no service identity, no standing delegated grant and no offline token (Decision Q2). The source conflict on work with no user present is OI-08, for the security lead.
- The connectors are stateless (CF-04). The calling service (F-018, through F-012) holds the subscription records, client state values, change points, opt-in state and stopped-user list, and passes them on each call. The connector checks only what its caller supplies.
- Both connectors only read. Nothing is sent to anyone (Decision Q4). Mail carries nothing above `sensitive`, and calendar nothing above `general-personal` (Decision Q3). The pack generator is changed to match, and every seed item is checked. As a result, IT-06's restricted letter and F-043 Story 3 scenario 3 have no route through mail (OI-09).
- Both mocks copy the documented interface for the operations used. They throttle with HTTP 429 and a retry time; their own request limit is a setting with a Proposal value (Decision Q8, P-05). The seeds are built by script, with exactly half of the engagers opted in, and with answer-key entries for every connector test (SYN-SEED-01 to 05, SYN-KEY-06).

## 3. Trace coverage

**Inferred** (read while writing and while checking each row, not by script): every baseline ID the spec cites has a row in its coverage table, and every Covered or Partial row names an FR and an acceptance scenario.

| Status | IDs |
|---|---|
| Covered | CON-02 (read), CON-03; FS-CAP-05; D5, D16, D20, FS-AIG-05, BRU-12, BRU-13; SIM-CON-01 to 08, 10; SIM-MCK-01, 03 to 18; SIM-M365-01 to 06; SIM §5.16 Calendar row; SIM §3.2 Gov-Sim note, §7.2 events; SIM §6.2; SIM-DAT-01, 02, 03, 06, 07, 09, 10; SIM §13 rows (real access rules, real limits); SIM §5.5 "Correspondence" (letters part); IT-08, 40 to 42, 47 to 49, 101, 102, 104, 120, 126; SYN-SEED-01 to 05; SYN §8 types 1, 2, 3, 22, 23; SYN §8.4; SYN §9.6; SYN-TIM-01; SYN-KEY-04, 06; SYN-SAF-01, 02, 06, 09, SYN-PPL-01; NFR-SEC-A07, PRV-02, INT-03, AVL-11, INT-05, 08, 09, 10, 11, 13, SEC-D01, D07, ARC-01, 02; MS-07, 09 to 12, 30, 31; CF-01 to 06, CF-08 to 22 (one row per id or pair); DC-02, 05, 06, 07 |
| Covered in part | SYS-002, SYS-021 (residency OI-03); FS-CAP-01, 02, 03, 04; FS workflows 8.1, 8.2; D12, D18, D19 and NFR-SEC-A11 (the no-user-present part is OI-08); BRU-02; SIM §5.16 Mail row; IT-07, 103, 114, 125, 127; SYN §9.1, §9.2; NFR-PRV-03; NFR-PERF-10; CF-07 (headroom at F-036); NFR-AI-08; NFR-RF-01, 04; MS-06 |
| Out of scope (with carrier) | CON-02 send (F-032, Q4); FS-CAP-06 to 10 (F-018); SIM-CON-09, NFR-INT-12 (at a client); SIM-MCK-02 (F-011); SIM §6.3 (sandbox only); SIM §6.4 (pilot pack); SIM §13 own-connection row (OI-08); IT-05, 09 (F-018); IT-06 and SIM §5.5 "Correspondence" restricted part (cannot be met while Decision Q3 stands; OI-09); IT-12, 14, 20 (F-021, F-023, F-032); IT-43 to 46 (no direct call); IT-109 (model only, CON-08's test); SYN-SEED-06 (F-019); NFR-PRV-01 (privacy assessment before G3; F-018) |
| Applied | Manifest decisions 2 (all connectors and mocks simulated), 4 (WVR-002 build-time content), 5 (name screening against a test list; pack marked as such; FR-038), 6 (UST environment) |
| Not applicable | Manifest decision 1 (no AI output is made in this feature); decision 3 (the integration console is F-047, which will use the health check and list of operations of FR-011) |

**Open trace inputs**: none for G2. OI-08 does not block F-017, which takes neither side of the conflict.

## 4. Review results

- **Observed**: `check_gate.py --gate G0 --gate G1` and `check_gate.py --baseline` passed in this session (waiver WVR-001 noted).
- **Observed**: the independent spec review (`reviews/spec-review.md`, pass 1) raised 2 blocking findings and 5 worth fixing. Spec feedback 1 decided all of them and Q1 to Q8. Each was applied as follows.
  - Blocking 1 (Q2): no calendar read without the signed-in user's token. The conflict is recorded as OI-08 with both texts and their IDs. D12 and D19 are no longer cited for "never a service identity", and the D19, D12 and NFR-SEC-A11 rows are Partial.
  - Blocking 2 (CF-04): the connector is stateless. FR-009, FR-010, Story 3 scenarios 1 to 3 and 6, SC-004 and the edge cases check only values the caller supplies.
  - Worth fixing:
    - exact half opt-in from the answer key (Story 4 scenario 13, FR-035);
    - IT-109 marked model only;
    - no Microsoft documentation cited (P-05);
    - Story 3 scenario 6 reworded as the caller's behaviour;
    - calendar event basis set to the permission register.
- **Observed**: spec feedback 2 restates spec feedback 1 word for word (the two files differ only in their title). Every point was re-checked and holds.
- **Observed**: the independent spec review, pass 2, raised 1 blocking finding and 3 worth fixing. All four are fixed in the text, and no decision changed:
  - Blocking: Q3 drops IT-06 and the restricted part of SIM §5.5 "Correspondence", which was not shown. It is now shown in Q3, FR-020, FR-039, the edge cases and the coverage rows (IT-06; Correspondence). A-05 is withdrawn and replaced by OI-09. `review/impact.md` records the effect on F-043 Story 3 scenario 3 and item S1.
  - "Defaults" wording in Story 4 scenario 5 is replaced.
  - The note on the unrecorded delegation is added (top of this pack; spec labels line).
  - A failed subscription removal at opt-out is now covered (FR-010; Story 3 scenario 6; P-06).
- **Observed**: the author self-check after feedback 2 found and fixed these:
  - CF-02 and CF-05 were claimed with no requirement. They are now in FR-015 and FR-017, Story 7 scenarios 8 and 1, and the CF row is split by id.
  - MS-30 had no requirement. It is now covered by NFR-003.
  - Manifest decision 5 and the SYN-SAF name rules were not applied. They are now in FR-038, Story 4 scenario 24 and A-09.
- **Observed**: spec feedback 3 keeps Q3 for this build (no catalogue change) and asks for a text-only fix. It is applied in full:
  - The SIM §5.5 "Correspondence" coverage row is split. The letters part is Covered, and the restricted part is Out of scope, with Decision Q3 as the reason.
  - A-05 stays withdrawn, and OI-09 replaces it, now due before F-018's spec gate.
  - `review/impact.md` says that F-043 Story 3 scenario 3 loses its input. S1's owner (the catalogue owner) must accept that, as part of OI-09.
  - Q3's "Why it matters" in `clarifications-pending.md`, and this pack, say the same.
- **Observed**: the requirements checklist passes in full (iteration 4). The feedback 3 changes are text only and change no checklist item.
- **Observed**: `spec.md` holds 0 clarification markers and 0 "assumed - pending review" lines. The counts are 7 stories, 69 scenarios, 39 FRs, 4 NFRs and 13 SCs.
- **Observed** (corrected at the plan stage, as the G2 approval note asks): the independent E-review of this revision ran as pass 3. It found 0 blocking findings and 3 worth fixing, and all 3 were fixed. **Not run**: the traceability script.

## 5. Decisions recorded and open items

### Decisions from spec feedback 1, restated as feedback 2 and confirmed by feedback 3 (2026-12-04 and 2026-12-05, coordinator agent for the product owner under the overnight delegation of 4 December 2026)

| Question | Decision |
|---|---|
| Q1 Capture option (FS O1) | Read one chosen message by reference, with attachments; no list, search, category pick-up or mail notifications |
| Q2 Identity for calendar reads with no user signed in | None: no calendar read while the user is not signed in; no service identity, standing grant or offline token. Conflict raised as OI-08 |
| Q3 Classes above the catalogue | No: mail nothing above `sensitive`; calendar nothing above `general-personal`; the pack is changed and every item checked. Kept for this build by feedback 3, with no catalogue change. Effect: IT-06 and the restricted part of SIM §5.5 "Correspondence" cannot be met through mail (OI-09) |
| Q4 Send notification mail | Not in F-017 (F-032) |
| Q5 Events never returned | Private, confidential and personal; count only |
| Q6 Attachment kinds | File attachments and inline images with content; attached items and links "not read" |
| Q7 Seed size | Minimum per kind; exactly half of the engagers opted in |
| Q8 Request limit | Own limiter with a test-only limit; headroom at F-036; mock limit a setting with a Proposal value; no Microsoft documentation cited |
| CF-04 state | Held by the calling service (F-018, through F-012) and passed on each call |

### Assumptions added (most restrictive, as the feedback directs)

| ID | Statement |
|---|---|
| A-05 | Withdrawn; replaced by OI-09 |
| A-06 | Subscriptions are set up and renewed only in the user's session; any gap is recovered by a change read |
| A-07 | With an odd number of engagers, the one left over is not opted in |
| A-08 | Mail and calendar canaries sit only in ring-fenced items |
| A-09 | Every person named in a mail or calendar item comes from the pack's cast; no new name |

### Open: needs a person

| Item | Owner | Due |
|---|---|---|
| OI-08: work with no user present for calendar reads. D12, D19, NFR-SEC-A11 conflict with NFR-SEC-A07, the register and SIM §3.2 | Security lead | Before any feature adds matching with no user present (F-018, FS-CAP-03) |
| OI-09: while Q3 stands, IT-06 and the restricted part of SIM §5.5 "Correspondence" cannot be met through mail, and F-043 Story 3 scenario 3 loses its input, which S1's owner (the catalogue owner) must accept. Choices: (a) reverse Q3 for SYS-002 by catalogue (and register) change, or (b) retire or reword IT-06 by baseline change request | Catalogue owner; product owner | Before F-018's spec gate |
| OI-01: `Mail.Read` and `Calendars.Read` (delegated) are `proposed` in the register | Security lead | Before G3 |
| OI-03: the SYS-002 and SYS-021 `residency` fields hold a placeholder | Architect | Before sandbox use |
| OI-04: FS O1 capture option | UST architecture; product owner | Before F-018 plan |
| OI-05: notification mail moves to F-032's brief | Product owner; security lead | Replanning |
| OI-07: no request limit in SYS-002, SYS-021 or SIM | Architect | F-036 |
| A-01 to A-09 (A-05 withdrawn) and P-01 to P-06 | Tech lead, security lead, compliance owner, product owner | G3 or as listed in the spec |

OI-02 (F-017's own classes, Q3) and OI-06 (the own-connection check) are closed. F-043's item S1 is not closed; it stays with the catalogue owner under OI-09.

The assessments these governance flags trigger before G3 are:

- ring-fencing and residency (D14);
- privacy (mailbox and calendar reads, NFR-PRV-01);
- AI review E09 (build-time content under WVR-002, and injection traps);
- the regulatory candidates REG-001, REG-002, REG-003 and REG-009, for the compliance owner to decide.

## 6. Changes since last approval

There is no earlier approval. Changes since the first pack (spec feedback 1) are in `checklists/requirements.md`, iteration 3. Changes since the second pack (spec feedback 2 and review pass 2) are listed in section 4 and in iteration 4. Changes since the third pack (spec feedback 3) are listed in section 4 and in the spec's "Session 2026-12-05 (spec feedback 3)". Their effect on later stages is in `specs/017-outlook-mail-and-calendar/review/impact.md`.

## 7. Agent self-check

- The spec says what is wanted and why. It names no language, framework or library. Every FR and NFR carries `(src: …)` or a Decision label.
- The baseline numbers it restates are 30 minutes, 10 seconds, HTTP 429, five minutes, 50%, 3,000 emails, 1,200 events, 20 access plants and "half of the engagers".
- The author self-check list for specify (`prompts/author-self-check.md`) was applied again after feedback 3.
- Governance flags:
  - record surface: Yes (D14 and privacy assessment);
  - catalogue backend: Yes (SYS-002/CON-02, SYS-021/CON-03);
  - AI: Yes (E09);
  - sending outside: No;
  - licence: No;
  - regulatory candidates: named, not decided.
- No human-owned file was edited.
- Stop events: none. **INJECTION-SUSPECT**: none.

## 8. Recommendation (the agent's, not a decision)

Approve G2. Two items are most worth a look:

- **OI-09**: approving Q3 accepts that IT-06 and the restricted letters of SIM §5.5 "Correspondence" are not met through mail until the catalogue owner and the product owner choose a route.
- **OI-08**: F-017 is safe without it, but F-018 cannot meet FS-CAP-03's 30 minutes for users who are not signed in until the security lead settles it.

Waiting for human decision on G2.
