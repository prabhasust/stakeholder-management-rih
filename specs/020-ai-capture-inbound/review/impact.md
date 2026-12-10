# Impact of spec feedback 1

No plan, tasks, data model or contracts exist yet for F-020, so nothing downstream is invalidated.

For the plan stage:

- Q4 overrides F-019 FR-019's default of Suggest for the sentiment field only; the plan lists it as a change to F-019's default.
- Q2 (option C): the plan sends no note text to SYS-009 and needs no catalogue or F-019 FR-015 change. The CON-11 proposal operation (OI-01) covers email and meeting content only.
- Q1 (option A): the plan's constitution check records P8 as read per the product owner's decision of 10 Dec 2026, and cites it.

# Impact of plan feedback 1

`spec.md` is unchanged. No `tasks.md` exists yet, so no task is invalidated; the tasks stage must include the items below.

Files changed in the plan set: `plan.md`, `research.md`, `data-model.md` (sections 3.3 and 8), `test-strategy.md`, `threat-model.md`, `privacy-assessment.md`, `connector-specification-update.md`, `quickstart.md`, `ring-fencing-residency.md`, `contracts/ai-capture-bff.openapi.yaml` (descriptions only), `architecture/ADR-F020-03`, `ADR-F020-05`, `WVR-F020-01-draft.md`, `architecture/change-requests.md`, and `docs/architecture/architecture.md` section 20.4 (S1 failure paths).

For the tasks stage:

- New tests: T-LOG-10 (RS-24b same-confirm target), T-LOG-11 (F-008 security event on every refused write), T-SEN-07 (sentiment outside simulation), and T-MODE-01 widened (two more sandbox conditions). Each runs before the code it covers.
- New settings the connector reads: `CON11_LOG_WRITER_CONTROL_VERIFIED`, `CON11_NFR_AI_12_APPROVED`, `CON11_SENTIMENT_CLASS_DECIDED`.
- T-CTR-01 stays the first task: parse and lint every contract and check a data class on every scalar before any door is built.
- E09 runs again at G5 on the instruction file content.

Reviewer notes (for the reviewer to decide):

- **ASSUMPTION (SM-02):** "a released sign-off record" is a record in a sign-off register the hub reads. No approved source names that register or its statuses, and the feedback did not either. The tasks stage needs its shape from a person, or the check stays refused. This is stricter than spec FR-023 and Story 5 scenario 2 ("a recorded sign-off") and does not contradict them; no spec wording change is made here.
- **PROPOSAL:** OI-08 is a plan-level open item (the spec's OI-01 to OI-07 are untouched). Owner: product owner with the compliance owner; gate: before sandbox.
- **Superseded by plan feedback 2:** the ASSUMPTION above (a sign-off register) is withdrawn; `CON11_SENTIMENT_CLASS_DECIDED` is no longer a setting anyone reads.
- **WVR-F020-01** is decided but not yet filed. The product owner files it under `governance/decisions/`; the agent cannot.
- PA-01 to PA-03 gates are proposals (PA-01 before G5, PA-02 before sandbox, PA-03 before G7); the owner may change them.

# Impact of plan feedback 2

`spec.md` changes (FR-023, Story 5 scenarios 2 and 3, SC-005; `checklists/spec-changes.md` row 5), so G2 is stale until the person re-approves with G3. No `tasks.md` exists yet.

Files changed: `spec.md`, `plan.md` (sentiment gate, AC-02, AC-03), `data-model.md` (SM-02, SM-03, RS-24e, section 1.4 row, section 8), `research.md` R-08, `test-strategy.md` (T-SEN-05 to T-SEN-07, T-LOG-11, T-CNF-02, T-CNF-04, T-CNF-05, T-DRF-02, T-WAIT-02), `threat-model.md`, `privacy-assessment.md`, `connector-specification-update.md` (sections 8, 12), `contracts/ai-capture-bff.openapi.yaml` (descriptions only), `checklists/spec-changes.md`.

For the tasks stage:

- Sentiment: one rule, refuse Suggest outside simulation always; no setting and no register. T-SEN-07 runs before the code.
- `CON11_LOG_WRITER_CONTROL_VERIFIED` and `CON11_NFR_AI_12_APPROVED` are read only by the CON-11 start-up check in `connectors/assistant/`; the BFF reads neither.
- New tests: T-CNF-04 (duplicate valueId), T-CNF-05 (vague-date or no-owner draft only edited), T-LOG-11 user-token case.
- The "discarded" late reply writes no suggestion row and exactly one AI query entry.

# Impact of tasks feedback 1

Only `tasks.md` (and `analysis.md`, counts and a resolved-findings note) change. `spec.md`, `plan.md`, `data-model.md` and `contracts/` are untouched, so G2 and G3 are not made stale by this round.

- Task count 82 → 87: new T016a (seed schema before the seed), T033a (mover test before T034 and T047), and T037 split into T037, T037a, T037b, T037c. Ids are lettered so no other id moves.
- T019 and the T026 to T032 tests go green at T037c.
- Plan documents the tasks will update, now listed in `tasks.md` "Dependencies and order": seed schema (T016a), port contract (T025), BFF contract (T057), connector and mock specification updates (T075), `nfr-verification-plan.md` (T078), `cost-model.md` (T081, confirm only) and architecture §20 (T075). G3 will show stale for these at the code gate, as the stale-approval rule allows.
- Reviewer note: the reviewer asked for tasks, not a plan change, for item 5; no plan document was edited here.
- Analysis C8 to C10 stay deferred as the report says.
