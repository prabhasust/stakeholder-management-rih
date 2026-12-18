# Independent review: spec gate

Pass: 1

Blocking findings: 1

Reviewed against E01, `prompts/author-self-check.md` (specify and clarify), the baseline and the catalogue. I did not run the G2 check. The pack's hashes for `spec.md`, `clarifications-pending.md`, the checklist and `feature.json` match the files (I re-hashed them).

## Blocking
- `spec.md` Actors and access (row "Watch read (service identity)"), Integration touchpoints (row SYS-006 / CON-08), FR-001, FR-006, FR-010: The watch read runs with no user present. It reads people and issues across the item's scope to build suggestions, writes watch items, suggestions and receipts, and refreshes receipts. NFR-SEC-A11 says work with no user present uses a service identity "listed with its reason in the connector inventory (D19)". Catalogue v2.7.0 SYS-006 `acts_as` lists only two such uses: the directory sync and the commitment reminder read. This new use is not listed. The spec treats it as settled and does not raise it as an open item. It is an access decision a person must make: a service reading Sensitive issues and external people to compute suggestions. Fix: add an open item (owner: Catalogue owner and security lead; due before the plan) that names this service use, its least permission (create watch items, suggestions and receipts; read people and issues in the item's scope; change no other record) and its reason. Change the SYS-006 touchpoint row to say it is not yet listed. Say in FR-006 whether the suggestion rule runs as the service or on behalf of each viewing user. Running it per viewer would avoid the exception, but it would change the answer-key design and the "raised once" rule. A person should pick one.

## Worth fixing
- `spec.md` FR-006 and Q2: Suggestions are raised only "when a watch item is first stored". A person added to the organisation later, or an issue opened later, never produces a suggestion for an item already listed, while the item stays Open for weeks. Say this is intended (hand link covers it), or add a re-check. Add an edge case and an answer-key case either way.
- `spec.md` Actors and access (Hub Administrator row) and FR-013: The Administrator sets the approved source list. NFR-INT-04 requires an *approved* list, and SIM Q7 leaves approval of real sources to the client. State that a source added to the list needs a recorded approval, or that only the simulation's two mocks may be listed until one exists. As written, the setting alone can widen what the hub reads.
- `spec.md` Integration touchpoints (SYS-023 row) and Data and classification: The portal read is shown as `public`, `general`. Catalogue SYS-023 `data_classes` is `["public"]` only. The status is `general` per F-037 Q3. Record this as a point for the Catalogue owner, next to OI-04. It is not a new decision in this feature.
- `spec.md` FR-010 and US3: The receipt identifier is typed by a user and then sent to the portal on every watch read. No length or format limit is stated, and nothing says a pasted name or other hub text is refused. NFR-INT-08 and F-037 FR-010 allow only the portal's own identifier. Add an input rule and an acceptance scenario for an identifier that is not of the portal's form. Take the form from F-037.
- `spec.md` US3-1: The receipt status "Closed" shares a word with a consultation's "Closed". Label them differently on screen, for example "Submission: Closed", so a user cannot mistake the two.
- `spec.md` Governance flags (flag "Scores, ranks..."): The answer is No with a note that REG-004 is "to confirm". That is acceptable. Make sure the plan's privacy-impact run (P-03) is a named gate item, not only a proposal.

## Checked and found sound
- Coverage table: every ID the brief and the spec trace to has a row. Rows are covered, covered in part (with the reason and the open item) or out of scope with a carrier. FS-R2-05 and FS-R3-03 are out of scope with reasons. I checked FS-R2-19, SIM 5.4, SIM 5.5, IT-52, IT-53, IT-127, IT-42, IT-109, SIM-MCK-05, SIM-MCK-10, FS-ACC-01 to 04 and 08, FS-DM-01, FS-DM-04, FS-DM-07, FS-POS-02, FS-REG-07, FS-REG-09, BRU-10, NFR-INT-03, NFR-INT-04, NFR-INT-08, NFR-INT-13 and NFR-AVL-11 against the baseline. Each exists and says what the spec cites. SIM-CON-04 is cited for "not found". It lists the shared error taxonomy, which includes "not found", so the citation is acceptable.
- Decisions already made are applied: F-037 Decisions Q1, Q2 and Q5, and BASELINE-MANIFEST decisions 2 and 4. The CON-15 versus CON-16 conflict (OI-02) is named, with owners and a due date. The spec does not choose between conflicting approved sources on its own. It applies a recorded decision.
- Numbers are restated in the requirements that use them: 21 days, 8 months, the 10-second delay, HTTP 429, 5%, and 10/40/150.
- Every requirement has an acceptance reference, and every scenario is observable. There are 0 `[NEEDS CLARIFICATION]` markers. The count of 22 `(assumed - pending review)` lines in the pack matches the file.
- Open questions Q1 to Q5 are in `clarifications-pending.md` with options and a recommended default. The defaults are the restrictive options and none weakens a control.
- Touchpoints are named by SYS and CON ID. The AI flag is No, with its reason and the consequence if Q2 changes. No technology is chosen. Out of scope is respected: nothing lodges at a portal, there is no live mode, and no customer CRM or media tool is brought in.
- Test data comes from the pack generator and the answer key, with no hand-written data. The answer key is never loaded. The FR-022 case list is concrete and covers the access, fault and recovery cases.

## Assumed defaults for the approver
| Question | Default applied | Contradicts a source, weakens a control or adds scope? |
|---|---|---|
| Q1 CON-16 only reads a receipt recorded by hand | Receipt and status only; no tracker | No |
| Q2 Fixed organisation rule, no AI | Rule-based suggestions | No. REG-004 is left to the compliance owner |
| Q3 Scope and sensitivity per source (Network, General) | Restrictive | No |
| Q4 S&E Lead and Data Steward act | Narrowest useful group | No |
| Q5 Once a day, as a setting | Proposal | No |
