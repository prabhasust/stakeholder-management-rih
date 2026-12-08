Ready for review

# G2 pack — F-018 Capture — prepared by agent for human review

For the G2 approver: the coordinator agent as product owner delegate (DLG-001), after a new independent review. The open items name their owners.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/018-capture/spec.md` | `a2e8ae8b8779d3534bd21cfb313b2f89adfa7cbcbb6b59db86128fa89138b48d` |
| `specs/018-capture/checklists/requirements.md` | `f6067f504844b9b3c6ff8e4c1ec57cd22607b77a7b463ea816cc7775b5ede854` |
| `specs/018-capture/clarifications-pending.md` | `ab5ab094030b4febce0f54636232d193288b3cb89ad555687858c98dbb55c480` |
| `.specify/feature.json` | `dbf762db01a3d05ab8ca50142a431f0728f0102c7138b46c43dacbe94ce4845c` |

These hashes come from `check_gate.py --hash`, run after the last edit to each file.

## 2. Summary in five lines

- **Capture (FS 6.4)**: save one chosen email or meeting through an Outlook add-in, opt in to calendar matching, paste notes; then confirm or dismiss. 10 stories, 44 FRs, 3 NFRs, 13 SCs.
- **Private by rule**: only roles that create interactions use capture; each item is owner-only (an access-model change); nothing is saved until the user confirms.
- **Matching** runs only on a request from the user's signed-in app, stores no token, uses no change notifications, and matches only meetings that end after the current opt-in.
- **One interaction** for one meeting or email: the second colleague sees "Already recorded". "Add me" is gone.
- **Also**: attachments through CON-05; Teams tab package; each user sees only their own capture rate; no AI.

## 3. What is not met, and what to look at first

| Baseline | Position | Open item |
|---|---|---|
| FS workflow 8.2 step 5, IT-09: "Add me" | **Not met**, replaced by "Already recorded" (feedback B3). A decision under DLG-001 does not change the baseline | OI-07 |
| FS-CAP-03, NFR-PERF-07: 30 minutes | Only for users signed in when the meeting ends | OI-05 |
| IT-06, SIM §5.5 restricted letter | Not met | OI-06 |
| NFR-AVL-11: "none lost" | Exception: an email deleted before its attachment is stored | accepted by Q5 |
| FS-CAP-10: overall rate | Recorded per user; no team or overall figure | OI-08 |
| IT-114: subscriptions | Capture sets up none; F-017's connector tests still prove them | OI-05 |

**Eleven further review points.** Feedback 1 accepts "all four" worth-fixing points, but pass 1 of the review lists fifteen. The other eleven are applied as proposals (mainly P-11 to P-17). Strike any you do not want.

## 4. Trace coverage

**Observed**: the baseline IDs found in `spec.md` by search have a row, or fall in a row's range, in its Scope coverage table. Each row gives Covered, Partial or Out of scope.

## 5. Decisions and open items

Q1 to Q5 and findings B1 to B10 are applied and marked "(decided - coordinator under DLG-001, 8 Dec 2026)". They are not the product owner's own decisions.

| Question | Decision |
|---|---|
| Q1 | A: the Outlook add-in saves one chosen item; the mailbox is never watched |
| Q2 | A, for this build: reads only while the user is signed in |
| Q3 | C, for this build: attachments take the user's chosen sensitivity (settles F-017 OI-09) |
| Q4 | A: no AI |
| Q5 | A: no content held |

**Open items for the owner**

| Item | What | Owner | Due |
|---|---|---|---|
| OI-05 | Q2 option B: stored delegated grant, with its own change request | Security lead | Later; does not block |
| OI-06 | Q3 option B: baseline change request for IT-06 | Product owner; catalogue owner | Before G7 |
| OI-08 | Capture figures for S&E leads, teams and overall | Compliance owner; product owner | F-031 |
| OI-09 | CON-03 change request: shared meeting identity, and reading one chosen event without opt-in | Tech lead; security lead | G3 |
| OI-07 | Baseline change request for "Add me", or restore it | Product owner; security lead | Before G7 |
| OI-10 | Owner-only access-model change | Security lead | G3 |

OI-09's second part was found while applying B1: CON-03 1.0.0 refuses to read any event for a user who is not opted in.

Also open from before: OI-01 (delegated scopes still `proposed`), OI-02 (Entra app registration, now also the add-in), OI-03 (`features.yml` lacks F-007), OI-04 (no retention rule for waiting items).

**Assumptions** A-01 to A-05 and A-07 and **proposals** P-01 to P-08 and P-10 to P-18 are in `spec.md`. P-09 is now decided.

**Assessments triggered before G3**: ring-fencing and residency (D14); privacy and automated-decision (D12); connector specifications (D11) for CON-02, 03, 05, 08; field classification (D06); E09 for agent-written pack text under WVR-002; cost model (D13), zero with the reason.

**Regulatory rows for the compliance owner**: REG-001, 002, 003, 004 and 009.

## 6. Changes since last submission

Gate rejected with feedback 1 (`specs/018-capture/review/spec-feedback-1.md`). Added: meeting save and the add-in package (FR-038, FR-039), roles (FR-040), item scope and owner-only access (FR-041), opinion text (FR-042), audit (FR-043), unit and unknown senders (FR-044). Rewritten: matching (FR-007 to FR-009), one interaction (FR-020), attachments (FR-023, FR-024), capture rate (FR-027). Downstream effects are in `review/impact.md`.

## 7. Agent self-check

- **Observed**: no `[NEEDS CLARIFICATION]` marker and no "assumed - pending review" line in `spec.md`; 16 of 16 checklist items ticked; `clarifications-pending.md` ends `assumed=0 open=0`.
- **Observed**: `check_gate.py --baseline` passed. No human-owned file was edited.
- **Not run**: no independent review of this version; no traceability script; no build or tests (documents only).
- **Injection suspects**: none.

## 8. Recommendation

**Agent's recommendation, not a decision**: send for a new independent review, then decide G2. Look at OI-07 first.

Waiting for a decision on G2.
