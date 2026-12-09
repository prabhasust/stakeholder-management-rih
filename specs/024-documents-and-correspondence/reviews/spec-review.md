# Independent review: spec gate

Pass: 1

Blocking findings: 1

Reviewed: `spec.md` (sha256 `1f4f0ff0c324…`, matches the G2 pack), `clarifications-pending.md` (`0dc633600a19…`, matches), the G2 pack, against E01 and the specify list of `prompts/author-self-check.md`. Earlier gates: G0 and G1 were not re-run; I relied on the pack's record of them. No file under `governance/`, `prompts/` or `AGENTS.md` was checked for run changes beyond the paths I read.

## Blocking
- `spec.md` Story 1 sc. 7, FR-005, Scope coverage row IT-122; `clarifications-pending.md` (no entry); `governance/baseline/integration-simulation-spec.md:889`: The spec resolves a conflict between two approved sources on its own. IT-122 (baseline) says "Documents mock down → the record is saved; the document is queued and stored after recovery". NFR-INT-03 says "never lose an item" and NFR-AVL-11 says failed items are "retried and none lost". The spec instead says nothing is saved, nothing is queued and the user retries (following D12 and F-007 Q3). A4 rule 4 says do not choose; raise G02. The spec makes the choice and describes it as "confirmed at F-007 G2". The F-007 approval record (`governance/approvals/007-document-store-connector/G2.yaml`) has no note about Q3; F-007's own spec still lists Q3 as "assumed - pending review" and asks the approver to confirm it explicitly. The conflict appears only in the G2 pack (section 5) and a Scope coverage cell. It is not a question in `clarifications-pending.md`, and the spec's Clarifications section does not mention it. Fix: add it as Q6 in `clarifications-pending.md` and in the spec's Clarifications section, with options (A no queue, user retries; B hold the upload for storing after recovery, which needs a place to hold the file and conflicts with D12; C record saved with a "file pending" state and no queued file), a recommended default marked `(assumed - pending review)`, and the effect on IT-122 and NFR-INT-03. Remove "confirmed at F-007 G2" from FR-005, Story 1 sc. 7 and the coverage row, or cite a record that shows it. Update the pack's counts (five questions becomes six). The pack already asks the person to decide this, so the fix is to record it as an open question in the same way as Q1 to Q5.

## Worth fixing
- `spec.md` FR-009 and FR-010, FR-001: "person" is both a record kind that can be linked under FR-009 (same scope and sensitivity required) and a person linked with a role under FR-010 (no such rule). It is unclear which applies to a person link. FR-010 as written lets a Ministerial – restricted document be linked to a General person, which is what Q3 default A was meant to stop. Nothing leaks, because FR-012 still checks access on both sides. State whether FR-010 links are subject to FR-009's same-level rule, or say plainly that they are exempt and why. Add a pack case for it (FR-027 item 5 or 6).
- `spec.md` FR-001, FR-013, FR-027 item 2, SC-001: Issue and position are valid parents, but F-022 has not built their pages, so no screen exists to upload from. FR-013 says only that the tab is placed "when F-022 builds them". Say how upload and linking to these two kinds are tested on this base (route test through the backend-for-frontend, no screen), so FR-025's "reached by at least one test" and SC-001 are not read as needing a screen that does not exist.
- `spec.md` FR-008, Story 4 sc. 4: Only the hub administrator may change the four lists, and the admin screens are F-034. The spec does not say how the administrator makes a change in this build, so the "applies with no code release" scenario has no observable action. Name the route to settings changes in this build (for example the settings records through the backend-for-frontend, tested without a screen), or mark the scenario as proved at F-034 and carry it there.
- `spec.md` FR-016 with FR-004: "Edit in Microsoft 365" depends on Word, Excel and PowerPoint file types being on the allowed list. The allowed list is a Proposal setting, so the synthetic list must include them. Add that to FR-027 item 13.
- `spec.md` Story 1 sc. 8, FR-005: How the hub recognises a repeated upload (what makes two arrivals "the same") is not stated. The outcome can be tested only if the answer key states what counts as the same upload. Add one sentence, without choosing a technique.
- `clarifications-pending.md` Q4: the question affects the compliance owner (the pack says so), but the file does not name the owner. Add it so the right person is asked.

## Checked and found sound
- Coverage table: every baseline id cited in the spec has a row, with status, covering FR and scenario, or a carrying feature. Quoted baseline texts I opened match (FS-DOC-01 to 04, FS-ACC-07, NFR-AVL-12, NFR-UX-10, NFR-DAT-06, NFR-INT-13, NFR-PERF-02: 3 seconds for 95%). DEC-F007-07, DEC-F019-09 and DEC-F028-06 exist in the files cited.
- Numbers are restated where they are used: 4,194,304 bytes (and 4,194,305 as the refusal edge), 15 minutes, 3 seconds at 95%, 7 years, 10-second delay, HTTP 429, the five fault modes, 5% reconcile, 10/40/150 Local pack counts, 17 existing files.
- Facts in the spec about the existing pack: 17 file entries in the documents seed, and the records seed document rows, are consistent with A-01 (checked by count in this run for the records seed; the 17 files taken from the spec and pack, **Inferred**).
- Every story has observable scenarios, and every FR is covered by at least one. SC-001 to SC-012 are measurable.
- Technology: the spec names SharePoint, Dataverse and Microsoft 365 only as the baseline names them (FS-DOC-01, catalogue ids). It leaves schema, route shape and label mechanism to the plan (A-03, A-04, A-05, FR-017).
- Assumptions are labelled, owned and dated; Proposals are separated from Sources; Q1 to Q5 defaults are marked `(assumed - pending review)` and none is a `[NEEDS CLARIFICATION]` marker. Each is the most restrictive or lowest-cost option, so none weakens a control or adds scope.
- Scope and out-of-scope are clear. No CRM, media tool, external portal, or outbound sending is introduced (A-08 refuses the "Email" action; NFR-INT-13 cited).
- Actors, data classes (including new fields marked for classification at plan), and touchpoints by SYS and CON id are filled. The `SYS-010` data-class discrepancy is observed and handed to the plan.
- Governance flags are all answered; each "yes" names its assessment (ring-fencing D14, privacy D12, connector specs D11 and D15, E09 for agent-written content under WVR-002, cost D13, NFR-INT-06 decision). The AI flag is Yes, correctly, for build-time agent-written content. No flag decides a legal obligation.
- Baseline decisions 1 to 6 are applied. The glossary has no document terms; the spec lists them as proposed.

## Assumed defaults for the approver

| Question | Default applied | Contradicts a source? |
|---|---|---|
| Q1 Documents tab on each record page and a document page; no list or menu item | A | No |
| Q2 Tag means document type plus topics from the list; no free text | A | No |
| Q3 Further links only at the same scope and sensitivity (F-007 P-02) | A | No (but see the person-link finding above) |
| Q4 Retention label set by parent record kind; no mapping refuses upload | A | No |
| Q5 File size 1 to 4,194,304 bytes | A | No |
| IT-122 (not yet a question) | No queue; user retries | **Yes**, IT-122 and NFR-AVL-11; see Blocking |

Verdict: one blocking finding, which is a recording fix, not a redesign.
