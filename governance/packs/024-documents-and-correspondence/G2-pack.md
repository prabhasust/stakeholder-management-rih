Needs input

# G2 pack — F-024 Documents and correspondence — prepared by agent for human review

Addressed to the product owner (also security lead and architect under waiver WVR-001). The compliance owner is asked about Q4.

**Needs input** because five questions (Q1 to Q5) carry an assumed default that no person has decided yet (section 5). The spec is otherwise ready for review.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/024-documents-and-correspondence/spec.md` | `45fc96181b301e677c66b532e9fc83452270019d93ff79281869ddfc2ccb2d25` |
| `specs/024-documents-and-correspondence/checklists/requirements.md` | `0efc8048295d5e64f539141be6f92968d3bb46d522afcd6a33476c740b40e083` |
| `specs/024-documents-and-correspondence/clarifications-pending.md` | `dfb052484d1807f0bf8929817cd346d65f690ec1d3ff8660f9bbd7c08a2efd5e` |
| `.specify/feature.json` | `7be0610be1b2fcdf925fba569ff180c05916d2283f5a2012322da8ebf7b43a73` |

These hashes come from `check_gate.py --hash`, run after the last edit to each file.

## 2. Summary in five lines

- FS 6.9 (FS-DOC-01 to 04). Users upload a file to any record they may open. It is stored in that record's folder in SharePoint through F-007's store step, with the sensitivity label and a retention label matching the parent. The hub keeps no copy. 7 stories, 30 FRs, 3 NFRs, 12 SCs.
- Documents are found on a Documents tab on each record page (opened by F-050's "Documents" quick link), with type, topic, role and date filters. Each document has its own page with labels, links and history. Links from the assistant and other features land on that page.
- One document can be linked to several records with the same scope and sensitivity, and to people with roles. Links never move the file or grant access.
- "Edit in Microsoft 365" opens the file in place, for users with update rights. Co-authoring itself is proved by a person in the sandbox (NFR-INT-11).
- The pack generator and answer key gain every document case (FR-027), including:
  - Document records for the 17 existing files;
  - a parent of every record kind;
  - restricted letters in both scopes;
  - a multi-linked document, the "label not applied" and missing-file cases;
  - generated upload files at and over the 4 MB limit;
  - synthetic document settings.

## 3. Trace coverage

**Observed**: every baseline id cited in `spec.md` has a row in its Scope coverage table (checked by the author self-check; no script covers the specify stage: `check_traceability.py` accepts only the tasks, implement and converge stages).

| Status | IDs |
|---|---|
| Covered | FS-DOC-01, 02, 03, 04 (FS-DOC-03 needs sandbox evidence from a person); FS 6.9; FS 12 BR-10; FS section 4, FS-ACC-01 to 04, 08; FS 2.2; FS D12, D20; FS-DM-08; BRU-10; FS 9.3, 9.5 to 9.7; FS 5.2; BI-15; design reference section 5; NFR-UX-01, 03 to 07, 09, 10; NFR-SEC-A10, A11, D03, D07, D08; NFR-DAT-01, 06; NFR-AVL-12; NFR-INT-03, 06, 09 to 11, 13; NFR-ARC-02; NFR-RF-01; SIM 3.2; SIM-CON-04, 08; SIM-MCK-05, 15, 16; SIM-DAT-01 to 03, 06 to 10; IT-30, 31, 109, 115, 121; SYN 12.2 (FS-DOC), SYN 6.2, SYN 8, 8.4, 9.1, 9.6; SYN-PRN-04, 07; SYN-KEY-01, 04, 06; SYN-SEED-01 to 04; SYN-CHK-02, 08, 11, 15, 16; SYN-TIM-01; SYN-SAF-01, 03, 06, 09, 10; SYN-GEN-03, 06; constitution P10 |
| Covered in part | FS-ACC-07 and BRU-11 (the move is F-006 and F-007); FS-DM-01, 04, 05 and FS-ROL-01 (role lens chip: F-015); FS-DM-06, FS-REG-08, FS-ADM-01, 02, BRU-09 (admin screens: F-034); FS-REG-09, S4, S5 (F-014); FS-INT-04, FS-INT-05 (F-016); FS-ASK-02 (F-028); NFR-PERF-02 (load test: F-036); NFR-DAT-03, 05 (records design and disposal: F-008 D-Q5 feature); NFR-AI-08 (F-019, F-028); **IT-122** (see section 5) |
| Out of scope | FS-CAP-09 (F-018); FS-ACC-10 (F-008); NFR-PERF-01, 09, NFR 3.1 (F-036); NFR-DAT-09 (F-031); NFR-AI-04 (F-019, F-028); NFR open item N9 (client records management); IT-25 (F-008 D-Q5 feature, F-036); SYN 9.2 (Pilot pack) |

## 4. Review results

- **Observed**: in the requirements checklist, 16 of 16 items are ticked after two iterations. The iteration 1 findings and fixes are in its Notes.
- **Observed** (grep): `spec.md` has 0 `[NEEDS CLARIFICATION]` markers and 18 lines tagged "assumed - pending review". `clarifications-pending.md` ends `assumed=5 decided=1 open=0`.
- **Not run**: no independent review of this spec has run yet. No traceability script runs at the specify stage.

## 5. Assumptions and open questions

**Assumed defaults, not decided by anyone** (`prompts/clarify-headless.md` step 3):

| Question | Default applied | Why | What changes if you pick another option |
|---|---|---|---|
| Q1 Where do users work with documents? | A: a Documents tab on each record page (F-050 quick link and tab) and a page per document; no hub-wide list or menu item | FS 9.3 and 9.4 name no Documents screen; F-050 already placed the tab and link | B: a new Documents list under Engagement with cross-document search, a wider ring-fence surface and a design entry |
| Q2 What is a "tag"? | A: one document type from a list plus topics from the topic list; no free text | Controlled values (NFR-DAT-06); same topics as interactions | B: type only (no data-model change); C: free text (breaks NFR-DAT-06) |
| Q3 What may a document be linked to? (F-007 P-02) | A: only records with the same scope and the same sensitivity as the document | Keeps BRU-11 true for every link; most restrictive; relaxable later | B: same scope, any sensitivity (stricter-of link); C: any record the user may open |
| Q4 Which retention label matches the parent? | A: a setting maps each parent record kind to a retention label; no mapping means the upload is refused; the client supplies values (N9) | Literal reading of FS-DOC-04; fails closed | B: one label for all; C: by sensitivity level |
| Q5 Maximum file size | A: 1 to 4,194,304 bytes (F-007 DEC-F007-07); larger refused | No connector change; already approved | B: upload sessions, a CON-05 and mock change with an ADR at G3 |

**Q6, IT-122 against D12: decided.** IT-122 (with NFR-INT-03 and NFR-AVL-11) says a document is "queued and stored after recovery". D12 and F-007 Q3 say the hub keeps no copy. The product owner decided on 10 Dec 2026: option A, nothing is saved or queued, no file is held outside the store, and the user is told to try again (FR-005, Story 1 sc. 7). Options B (hold and store later) and C (save the record with a file pending state) were not chosen. IT-122 is marked covered in part and needs a baseline change request, which the product owner raises. F-007 OI-04 (b) asks this plan to carry an end-to-end IT-122 test; it will test this refusal path. If you want uploads held and stored later, a place to hold the file must be decided, and that conflicts with D12.

**Proposals, not decided by anyone** (each fills a gap no source settles; approving G2 accepts them):

| Proposal | Where |
|---|---|
| Header facts: type, date, "Stored with" parent, responsible person | FR-014 |
| Newest document date first; filters by type, topic, role and date; title keyword | FR-013 |
| "Label not applied" shown in words, with a retry for users who may update | FR-003 |
| The parent link cannot be ended | FR-009 |
| "Being moved" message during a parent's move; a non-parent link never moves the file | FR-020 |
| Allowed file-type list as a setting | FR-004, FR-008 |
| Title filled in from the file name | FR-001 |
| Pipeline measurement of the 3-second page target in simulated mode | NFR-001 |
| Pack case names (`DOC-MULTI` and others) | FR-027 |

**Assumptions** A-01 to A-09 are in `spec.md`. Check in particular:
- **A-03, A-04**: the Document schema has no retention label, label state, topics or links to record kinds other than interactions. The plan decides how these are held, with an ADR for any schema change.
- **A-05**: F-007's store step applies only the sensitivity label today. Adding the retention label changes F-007's operation and mock (a change request at G3).
- **A-07**: opening or downloading a file is treated as a read, not an export. The security lead confirms.
- **A-08**: an F-050 implementation note expected an "Email" action from F-024. It is not built, because FS 6.9 has no such requirement.
- **A-09**: F-007 OI-05 asked to add F-007 to F-024's `depends_on` in `features.yml`. That is a roadmap change for a person. Both F-007 and F-008 are merged, so nothing is blocked.

**Proposal P-01**: the client supplies the document type list, allowed file types and retention mapping, with records management (N9). Owner: product owner; due before F-036.

**Assessments triggered before G3:**
- ring-fencing and residency (D14), for every new surface including incoming links;
- privacy and automated-decision (D12), for files that may hold views about people;
- updates to the CON-05, CON-12 and CON-08 connector specifications and the documents, labels and records mock specifications (D11, D15);
- an E09 check for agent-written pack content (WVR-002);
- the cost model (D13), for metered label calls of USD 0.00185 per upload in sandbox and live;
- an NFR-INT-06 decision on "Edit in Microsoft 365".

**Regulatory rows for the compliance owner**: REG-001, 002, 003, 004, 006, 007 and 008. The spec decides none of them.

## 6. Changes since last approval

None. This is the first G2 pack for F-024.

## 7. Agent self-check

- G0 and G1 were checked with `check_gate.py --gate G0 --gate G1` before the core step: **Observed** "GATE CHECK PASSED" (single-approver waiver WVR-001 noted). The baseline hashes were checked with `--baseline`: passed.
- The `before_specify` hook (`speckit.govgates.check`) was run as that same gate check. The Spec Kit script `create-new-feature.sh` was not run. Its steps (folder, template, `.specify/feature.json`) were done by hand. No branch was created; the run is on `sdd/F-024`.
- The specify list of `prompts/author-self-check.md` was applied. The fixes are in the checklist Notes.
- No human-owned file was edited. No agent context file was updated. No stop event. **INJECTION-SUSPECT**: none.

## 8. Recommendation

**Agent's recommendation, not a decision**: confirm Q1 to Q5 (Q6 is decided), then approve G2 if the Proposals in section 5 are acceptable. Running `/speckit.clarify` first is optional: there are no open markers, only assumed defaults to confirm.

Waiting for human decision on G2.
