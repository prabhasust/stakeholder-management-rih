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
- **WVR-F020-01** is decided but not yet filed. The product owner files it under `governance/decisions/`; the agent cannot.
- PA-01 to PA-03 gates are proposals (PA-01 before G5, PA-02 before sandbox, PA-03 before G7); the owner may change them.
