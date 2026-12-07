# Impact of spec feedback — F-019

The written decisions, in order: spec feedback 1 (`review/spec-feedback-1.md`, 2026-12-04,
**Decision SF1**), spec feedback 3 (`review/spec-feedback-3.md`, 2026-12-05, **Decision SF2**, the
pass-2 decision) and spec feedback 4 (`review/spec-feedback-4.md`, 2026-12-05, **Decision SF3**, the
pass-3 decision). Spec feedback 2 (`review/spec-feedback-2.md`) is a duplicate of feedback 1,
re-issued after a usage-limit crash, and decides nothing. The four findings of review pass 2 were
first settled as assumptions A-09 (revised) to A-13. SF2 decides A-09 and A-10, and SF3 confirms
A-11 to A-13. This note lists what else the changes touch.

## Downstream feature artifacts

None exist yet. `plan.md`, `research.md`, `data-model.md`, `contracts/`, `quickstart.md` and
`tasks.md` have not been written for F-019 (**Observed**: the feature folder holds only `spec.md`,
`clarifications-pending.md`, `checklists/requirements.md`, `review/` and `reviews/`). The plan must
start from the revised spec:

- No spend cap: no usage count, cap setting, 70% / 90% alert or "AI paused" state (FR-020
  withdrawn). Instead, the connector refuses sandbox and live mode while no AI spend cap is recorded
  as in force for CON-11 (FR-014, Story 7 scenario 10, SC-015, A-11). The plan names where that
  "cap in force" record is read from, alongside the processing location (FR-015).
- No hidden-field (`opinion`) content in the assistant seed, in anything sent to SYS-009 or in any
  answer (FR-005, FR-025, FR-028). The new pack version adds a CON-11 `FILTER-…` plant with
  `content: "opinion-field"` that holds a planted opinion marker (A-10). The seed-build check
  matches markers and free-text hidden-field values (`srih_notes`, `srih_comment`), never plain
  sentiment words (A-09).
- New reply "write refused" and AI query outcomes "refused" and "withheld – unapproved source"
  (FR-002, FR-004, FR-021). Deleted or archived sources fall under "withheld – unapproved source"
  with no permission alert (A-12).
- NFR-PERF-05 as "30 seconds for 90% of questions", measured as Proposal P-02; a total wait per
  question and the "throttled at once" rule are plan values (FR-008, FR-009).
- The CON-11 access plant is re-mapped to seeded hub users (A-08) in the new pack version. The four
  permission-test users are fixed by `hubUserId` (A-13); the plan re-confirms them against the new
  pack version.

## Other files (not edited at this gate)

| File | What it needs | Who, when |
|---|---|---|
| `docs/roadmap.md` | Add OI-09 (carrier for the AI spend cap, NFR-AI-09 and IT-76; F-034 recommended) and OI-10 (F-028 carries NFR-AI-13's 90-day text retention). Exact text is in `spec.md`, Assumptions and proposals. | Next replanning (R-F-019); product owner, cost owner |
| `features.yml` | F-019 `depends_on` could name F-002 to F-009, F-013 and F-043 (OI-06). | Product owner, at replanning |
| `governance/semantics/integration-catalogue.yaml` | No change. SYS-009 `data_classes` stays without `opinion` (Q7 / OI-03 decided B). Any later widening needs the catalogue owner and the compliance owner. | — |
| `data/synthetic/generated/plants.json` and the generator | New pack version: CON-11 opinion-field plant (A-10); ACCESS-019 re-mapped to seeded hub users (A-08). Built by script in F-019's implementation, not now. | F-019 implement (after G4) |
| `governance/packs/019-assistant-connector-and-ai/G2-pack.md` | Refreshed in revision 3 (feedback 2), revision 4 (feedback 3: hashes, counts, decisions) and revision 5 (feedback 4: SF3, decision order, hashes, counts). | Done by the agent |
| Other features | F-028 picks up NFR-AI-13 text retention and the real assistant's knowledge configuration that leaves hidden fields out. The carrier of the spend cap picks up NFR-AI-09 and IT-76, and must record the cap as in force for CON-11 to lift the block from A-11. | At their own spec gates |

## Spec feedback 3 (Decision SF2)

Spec feedback 3 (`review/spec-feedback-3.md`, 2026-12-05) decides the pass-2 blocking finding. It
turns A-09 and A-10 from assumptions into decisions (`clarifications-pending.md` Q8) and adds one
rule: the reply-side tests (FR-005, FR-033, Story 2 scenarios 3 and 8, SC-001, SC-014) fail on a
planted opinion marker **or a free-text hidden-field value** of the records seed (`srih_notes`,
`srih_comment`), and never on an ordinary word such as "positive". What this touches downstream:

- The plan, the generator and the test design take the marker list and the free-text hidden-field
  values from the records seed as the one match list, for both the seed-build check and the reply
  check. No sentiment word is in that list; `WRITE-005` must pass the seed build.
- The new pack version's CON-11 `opinion-field` plant (A-10) is now a decided requirement, not an
  assumption, for F-019's implementation.
- No other feature artifact exists yet, so nothing else needs re-checking.

## Spec feedback 4 (Decision SF3)

Spec feedback 4 (`review/spec-feedback-4.md`, 2026-12-05; it calls itself "spec feedback 3")
confirms A-11, A-12 and A-13 as written. It makes OI-05 a person's check before any sandbox use of
CON-11, and fixes the order in which the decisions are cited. No requirement, scenario or success
criterion changes. What this touches downstream:

- OI-09 gains an item for the product owner and the cost owner, due before F-019's convergence
  gate: because of A-11, the sandbox run of the 50-question permission pack (FR-033, NFR-AI-05,
  FS-ACC-06) cannot be produced until the cap's carrier is built. The convergence pack must show
  how this item was settled.
- The plan keeps the FR-014 block (A-11); nothing new is added.
- No other feature artifact exists yet, so nothing else needs re-checking.

## Plan feedback 1 (Decision PF1, plan gate)

Plan feedback 1 (`review/plan-feedback-1.md`, 2026-12-05) decides the plan review's blocking
finding on the fail-closed side: a cited source not found as the user (record or document, deleted
or hidden) is `denied` and raises the AI permission test failure alert. An archived record the user
may still open stays `withheld_unapproved_source` with no alert. This changes the approved spec
(FR-004, the deleted-or-archived edge case, Story 2 scenario 6, SC-012, A-12), listed in
`checklists/spec-changes.md` rows 5 to 10 for re-approval at G3. What this touches:

| Artifact | Change | State |
|---|---|---|
| `plan.md`, `data-model.md` (SCK-02 to SCK-04), ADR-F019-02, `research.md` R-03 | Aligned with PF1; DEC-F019-05 decided (security lead, confirmed before G5) | Done in this revision |
| `test-strategy.md` | T-SCK-03 names the archived-but-openable record; new T-SCK-06 for a deleted record and a deleted document; SC-012 mapping updated | Done |
| `docs/architecture/architecture.md` §10.4 S1, S2, S3; boundary 3 | Not-found = denied; the assistant's 401/403 → `ai_unavailable`; refusals before a valid question; field list; on-behalf-of exchange | Done |
| `threat-model.md` | S-03 (on-behalf-of exchange), I-09, E-03; boundary coverage line (GTE-SEC-03) | Done |
| `contracts/` | `AnswerSource` kind rule; ask-route text for 401/403/429 and `ai_unavailable`; field-mode path limited to the AI-enabled field list | Done; not parsed by a tool (DEC-F019-11) |
| `clarifications-pending.md` | A-12 row marked as changed by PF1 | Done |
| `governance/packs/019-assistant-connector-and-ai/G3-pack.md` | Hashes, §4 G2 statement, decisions | Done |
| `tasks.md` (not yet written) | 40 tasks or fewer; no task edits `spec.md` (DEC-F019-14); the first implement task parses the contracts (DEC-F019-11) | At the tasks stage |
| F-006 (merged) | None: PF1 reuses F-006's existing "not found" answer | — |
| F-028 (later) | The real agent will raise the alert for sources deleted in Dataverse or SharePoint after indexing; the security lead triages them | At F-028's spec gate |

## Plan feedback 2 (Decision PF2, plan gate)

Plan feedback 2 (`review/plan-feedback-2.md`, 2026-12-05) decides every finding of the E12 review (2 blocking, W1 to W10) and the E09 review (E09-01 to E09-08). Two items change `spec.md` (OI-02 gains the cross-region condition; new OI-11 for F-028), listed in `checklists/spec-changes.md` rows 11 to 13 for re-approval at G3. No requirement, scenario or success criterion changes. What this touches:

| Artifact | Change | State |
|---|---|---|
| `contracts/assistant-copilot-studio.openapi.yaml` (1.0.0 → 1.1.0) | `x-data-class` on every field; `Activity.type` open string; Retry-After seconds or date; `x-srih-mock-run` declared; 502, 504 declared; retry rule stated | Done; not parsed by a tool (DEC-F019-11) |
| `contracts/assistant-bff.openapi.yaml` (1.0.0 → 1.1.0) | `x-data-class` on every field; plain-text rule on `answerText`; `outcome` decided by `answer-view.ts` | Done; not parsed by a tool |
| `contracts/assistant-seed.schema.json`, `assistant-answer-key.schema.json` | `x-data-class` on every field (W8) | Done; the validator must register the keyword (DEC-F019-11) |
| `contracts/assistant-port.md` (1.0.0 → 1.1.0) | `AssistantReply` kinds `message`, `no_message`, `write_refused`; retry rule; breaker rule; 404/500 not retried | Done |
| `connector-specification.md` | §5 classes from the contract and location per mode; §6 retry set, breaker set, per-user limit, Retry-After date; §7 errors; §8 cross-region flag and who set it; §10 uncited content and platform tools; §12 checklist | Done |
| `data-model.md` | §1 rows; §2 `AssistantReply`; §7 every trap document cited; §9 `mapping.ts` and the semantics gap; §10.1 lead-in (every source checked); §11 classes; §12 new settings, location per mode, who set each flag | Done |
| `research.md` R-05, R-06, R-12; `mock-specification.md` | Retry and breaker sets; `mapping.ts`; header from settings; contract 1.1.0 | Done |
| `threat-model.md` | A-08 (platform-side agency), A-03, A-05, A-07, D-02 (T-LOG-03), L-01; boundary coverage | Done |
| `test-strategy.md` | T-ASK-03, T-SCK-04, T-WRT-02, T-INJ-01, T-DCF-01, T-MODE-03 changed; new T-FLT-08 to T-FLT-11, T-HDR-01; by a person T-OBO-01 (4), T-SBX-00, T-SBX-01, T-WRT-03 | Done |
| `docs/architecture/architecture.md` §10 | Flows 2 and 3; S1, S5, S6 failure paths; new S7 sign-in sequence | Done |
| `ring-fencing-residency.md`, `quickstart.md` | Cross-region condition; sandbox flag record | Done |
| `plan.md` | "Plan feedback 2" table; Constitution Check P5, P8, P9, P17, P18; dependencies; structure (`mapping.ts`); map; decisions DEC-F019-06, 11, 15, 16, OI-11, E09 and E12 run | Done |
| `governance/packs/019-assistant-connector-and-ai/G3-pack.md` | Revision 3: hashes, reviews, decisions | Done |
| `tasks.md` (not yet written) | Tasks for T-FLT-08 to T-FLT-11, T-HDR-01, the changed T-DCF-01 and T-INJ-01; the first task also checks `x-data-class` on every property | At the tasks stage |
| F-002 (merged) | None: `parseRetryAfter`, `createPerUserRateLimiter` and `retryConnectorCall` are used as they are (non-retryable failures are returned, not thrown, so the retry loop never sees them) | — |
| F-028 (later) | OI-11 roadmap line: plain-text rendering, hidden fields out of knowledge sources, web search off, the write-refusal topic, no other tool or action, versioned prompts | Next replanning; before F-028's spec gate |
| Roadmap (`docs/roadmap.md`, human-owned at replanning) | OI-11 line proposed, not written | Next replanning |

## Tasks feedback 1 (Decision TF1, tasks gate)

Tasks feedback 1 (`review/tasks-feedback-1.md`, 2026-12-05) decides the two blocking findings and every worth-fixing item of `reviews/tasks-review.md`. No requirement, scenario, success criterion, plan document or contract changes. What this touches:

| Artifact | Change | State |
|---|---|---|
| `tasks.md` | T028 (T-CTL-11 in-flight switch, T-CTL-12 read rule grant U1 / refusal U5, T-CTL-13 `listAiFieldModes`); T029 builds `listAiFieldModes` and the read rule; T010, T035 six operations; T019 (T-INJ-01 counts and trap guard, T-ID-01 both calls, T-ASK-05 entry); T024 T-PERM-05 (U6); T030, T032 breaker clock seam; Phase 5 STOP; T001, T035 first-failing pointer; T037 F-028 carrier and G4 lint condition; T039 new test ids; users U5, U6 named by A-13. Still 39 tasks | Done |
| `analysis.md` | Re-check table after TF1; critical count still 0 | Done |
| `test-strategy.md` (G3) | Not edited. New ids T-CTL-11 to T-CTL-13, T-PERM-05 and the six-operation T-START-01 part are listed by T039 for the strategy's next revision | At G5 or the next plan revision (a person) |
| `governance/approvals/019-assistant-connector-and-ai/G4.yaml` | Lists `test-strategy.md`, `connector-specification.md`, `mock-specification.md`, `architecture/change-requests.md`, ADR-F019-01 to 05 with hashes; records the Spectral lint condition (due by G5) | The coordinator, when approving G4 |
| `governance/packs/019-assistant-connector-and-ai/G4-pack.md` | Hashes, findings states, recommendation | Done by the agent |

## Convergence feedback 1 (Decision CF1, convergence gate)

Convergence feedback 1 (`review/convergence-feedback-1.md`, 2026-12-06) is the coordinator's G10 decision under DLG-001, carrying the product owner's "One bump, F-014 first":
- F-019 does not raise the pack version on this branch; F-014 alone takes 2.6.0.
- F-019's version is assigned at merge.
- DEC-F019-01 is superseded.

No requirement, scenario, success criterion, plan document or contract of F-019 changes. What this touches:

| Artifact | Change | State |
|---|---|---|
| Pack and seeds | Pack back to 2.5.0; seeds regenerated. `sys-001.json` = GEN-010 and `sys-001-changes.json` = GEN-009-R1, byte for byte (**Observed**) | Done |
| F-006 and F-009 contract schemas; F-006, F-007, F-009 and F-013 version tests; F-009 generation log and scenario file | Restored to `868205b` | Done |
| `implementation-notes.md` | §10 records CF1, the revert, both hashes, the one test expected to fail for the version, and DEC-F019-01 as superseded. §2, §5, §7 and §9 point to it | Done |
| `tasks.md` | Only Phase 11 T040 changes: the version edits leave the CR; the remaining unnamed edits are listed. T007, T012 and the Phase 3 goal still say 2.6.0; under CF1 item 3 they are read through `implementation-notes.md` §10 and not edited | Done; G4 re-approved at the code gate |
| `governance/stops/2026-12-05-019-implement-gen-011-review.md` | "Answered" section added; stop closed | Done |
| `governance/packs/019-assistant-connector-and-ai/G6-pack.md`, `uat.md` | G6 pack marked withdrawn (premature convergence run); `uat.md` pack version corrected. Both are revised when convergence runs after implement | Done |
| `tests/unit/assistant-seed.test.ts` T-SEED-01 "records the new pack version" | Fails on this branch by design (CF1 item 2); its expected value is set when the coordinator assigns the version at merge | Code gate (coordinator) |
| `docs/architecture/architecture.md` (lines naming `sys-009 (2.6.0)`) | Not edited at this gate; brought in line with the version assigned at merge | T038 or merge |
| Implement | Resumes at T008; stops at the Phase 5 checkpoint after T022 | Next run |

## pr feedback 1 (2026-12-06)

| Artifact | Effect | Status |
|---|---|---|
| `data-model.md` §5.2 | Document sources are logged as uuid v5 of `<driveId>:<itemId>` (option (a)). F-006 AM-15 and its contract are unchanged, so no F-006 artifact changes | Done; re-approved at G5 |
| `architecture/change-requests.md` | Proposal note under CR-F019-05 marked decided (a) | Done |
| `uat.md` UAT-06, UAT-19, UAT-20; `release-notes.md`; `sandbox-handoff.md` T-OBO-01 | Document-id gap removed; sandbox token-source precondition added (T043) | Done |
| `governance/packs/019-assistant-connector-and-ai/G5-pack.md`, `G6-pack.md` | Refreshed to match T043, T044 and the decision | Done |
| `governance/decisions/` | Decision record is a PROPOSAL in `implementation-notes.md` §11 (human-owned folder) | Product owner |

## pr feedback 2 (2026-12-06, rebase round)

| Artifact | Effect | Status |
|---|---|---|
| `plan.md`, `research.md`, `data-model.md` §12, `connector-specification.md`, `mock-specification.md`, `contracts/assistant-copilot-studio.openapi.yaml` (server URL), `quickstart.md`, `run-book.md`, `uat.md`, `release-notes.md` | Assistant mock port 3445 to **3447** (F-017's Outlook mocks hold 3445 and 3446); DEC-F019-08 changes | Done; re-approved at G3 and G5 |
| `docs/architecture/architecture.md` | F-019 section renumbered 12 (was 10); port 3447 | Done |
| `specs/006-access-model/contracts/access-answer-key.schema.json`, two F-009 contracts | packVersion const 2.8.0 (CR-F019-06) | Done; re-approved at G5 |
| `tasks.md` | T012 ticked, nothing else | Done |
| `governance/approvals/` | GEN-014 and GEN-009-R4 reviews | Product owner (not written by the agent) |
| `governance/packs/019-assistant-connector-and-ai/G5-pack.md` | Hashes and counts predate the rebase; not refreshed here | Coordinator or next pack run |
