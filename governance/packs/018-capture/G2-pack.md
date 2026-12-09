Ready for review

# G2 pack — F-018 Capture — prepared by agent for human review

For the G2 approver: the coordinator agent as product owner delegate (DLG-001), after a new independent review. The open items name their owners.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/018-capture/spec.md` | `b7c5075083562b57fd5e4dbfd36116d37f9b740df4e7a0a19982af5735d910c3` |
| `specs/018-capture/checklists/requirements.md` | `63ea8873c7414acafc5f096080c7c18716674704f43ddaa8936c96147b37d336` |
| `specs/018-capture/clarifications-pending.md` | `187ddae71e9a3dadb879d435e7a676119c95095554319a224045b1a0452aa3ae` |
| `.specify/feature.json` | `dbf762db01a3d05ab8ca50142a431f0728f0102c7138b46c43dacbe94ce4845c` |

These hashes come from `check_gate.py --hash`, run after the last edit to each file.

## 2. Summary in five lines

- **Capture (FS 6.4)**: save one chosen email or meeting through an Outlook add-in, opt in to calendar matching, paste notes; then confirm or dismiss. 10 stories, 45 FRs, 3 NFRs, 13 SCs.
- **Private by rule**: only roles that create interactions use capture; items and the four per-user records are owner-only (an access-model change); nothing is saved until the user confirms.
- **Matching** runs only on a request from the user's signed-in app, stores no token, uses no change notifications, and matches only meetings that end after the current opt-in.
- **One interaction** for one meeting or email: the second colleague sees "Already recorded", checked again at confirm. "Add me" is gone.
- **Also**: attachments through CON-05; Teams tab package; each user sees only their own capture rate; no AI.

## 3. What is not met, and what to look at first

| Baseline | Position | Open item |
|---|---|---|
| FS-INT-05: open a meeting's source | **Partial (N1 interim)**. The event reference is kept, from the user's own capture item, through a narrow change to F-016's write door. "View source" stays unavailable for meetings | OI-11 (DEC-F016-09, CR-F016-06) |
| FS workflow 8.2 step 5, IT-09: "Add me" | **Not met**, replaced by "Already recorded" (feedback B3). A decision under DLG-001 does not change the baseline | OI-07 |
| FS-CAP-03, NFR-PERF-07: 30 minutes | Only for users signed in when the meeting ends | OI-05 |
| IT-06, SIM §5.5 restricted letter | Not met | OI-06 |
| NFR-AVL-11: "none lost" | Two exceptions: a deleted email (Q5), and a waiting reference its user can no longer read (**Proposal**, P-19) | P-19 |
| FS-CAP-10: overall rate | Recorded per user; no team or overall figure | OI-08 |
| IT-114: subscriptions | Capture sets up none; F-017's connector tests still prove them | OI-05 |

**Please look at these**

- **P-19** is new and is not in feedback 2. It records what the owner-only rule leads to when a user loses a scope or clearance, and who sees a document that has no label yet.
- **Meeting save without opt-in** (FR-038) needs a calendar read close to CR-F016-06, which DLG-001 does not cover. It is not built unless the security lead approves OI-09.
- **Sandbox**: capture's confirm is refused outside simulated mode wherever F-016's is (DEC-F016-CR09).
- **Eleven review points from pass 1** are applied as proposals (mainly P-11 to P-17). Strike any you do not want.

## 4. Trace coverage

**Inferred** (checked by reading, not by script): each baseline ID the spec claims has a row in its Scope coverage table, marked Covered, Partial or Out of scope.

## 5. Decisions and open items

Q1 to Q5, findings B1 to B10 and N1 to N3 are applied and marked "(decided - coordinator under DLG-001, 8 Dec 2026)". They are not the product owner's own decisions.

| Question | Decision |
|---|---|
| Q1 | A: the Outlook add-in saves one chosen item; the mailbox is never watched |
| Q2 | A, for this build: reads only while the user is signed in |
| Q3 | C, for this build: attachments take the user's chosen sensitivity (settles F-017 OI-09) |
| Q4 | A: no AI |
| Q5 | A: no content held |
| N1 | Keep the meeting's reference at confirm; "View source" unavailable |
| N2 | "Add notes" refused without the column profile |
| N3 | The four per-user records are owner-only, with scope and sensitivity |

**Open items for the owner**

| Item | What | Owner | Due |
|---|---|---|---|
| OI-05 | Q2 option B: stored delegated grant, with its own change request | Security lead | Later; does not block |
| OI-06 | Q3 option B: baseline change request for IT-06 | Product owner; catalogue owner | Before G7 |
| OI-07 | Baseline change request for "Add me", or restore it | Product owner; security lead | Before G7 |
| OI-08 | Capture figures for S&E leads, teams and overall | Compliance owner; product owner | F-031 |
| OI-09 | CON-03 change request: shared meeting identity, and reading one chosen event without opt-in | Tech lead; security lead | G3 |
| OI-10 | Owner-only access-model change: items and the four per-user records | Security lead | G3 |
| OI-11 | Meeting "View source": decide DEC-F016-09 / CR-F016-06 | Product owner; security lead; privacy and compliance owner | Before G7 |

Also open from before: OI-01 (delegated scopes still `proposed`), OI-02 (Entra app registration, now also the add-in), OI-03 (`features.yml` lacks F-007), OI-04 (no retention rule for waiting items).

**Assumptions** A-01 to A-05 and A-07 and **proposals** P-01 to P-08 and P-10 to P-19 are in `spec.md`. P-09 is decided.

**Assessments triggered before G3**: ring-fencing and residency (D14); privacy and automated-decision (D12); connector specifications (D11) for CON-02, 03, 05, 08; field classification (D06); E09 for agent-written pack text under WVR-002; cost model (D13), zero with the reason.

**Regulatory rows for the compliance owner**: REG-001, 002, 003, 004 and 009.

## 6. Changes since last submission

Gate rejected with feedback 2 (`specs/018-capture/review/spec-feedback-2.md`). Changed: meeting source at confirm (FR-016), the four per-user records (FR-041), notes need the column profile (FR-025, FR-042), "already recorded" again at confirm (FR-020). Added: read logging (FR-045), scenarios in Stories 3, 4 and 6, OI-11, P-19, and pack cases in FR-035. Downstream effects, the N1 interim included, are in `review/impact.md`.

## 7. Agent self-check

- **Observed**: no `[NEEDS CLARIFICATION]` marker and no "assumed - pending review" line in `spec.md`; 16 of 16 checklist items ticked; `clarifications-pending.md` ends `assumed=0 open=0`.
- **Observed**: `check_gate.py --baseline` passed. No human-owned file was edited.
- **Not run**: no independent review of this version; no traceability script; no build or tests (documents only).
- **Injection suspects**: none.

## 8. Recommendation

**Agent's recommendation, not a decision**: send for a new independent review, then decide G2. Look at OI-11, P-19 and OI-07 first.

Waiting for a decision on G2.
