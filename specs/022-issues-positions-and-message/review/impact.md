# Impact of spec gate feedback #1 and #2 — F-022

No `plan.md`, contracts or `tasks.md` exist yet, so nothing downstream is invalidated. The plan must take in:

- The seven changes to earlier features listed in `spec.md` ("Changes to earlier features the plan must raise"), each with an ADR and a change request: F-006 rights and draft visibility, the F-005 schema and records mock, and the F-028 source check.
- New requirements FR-033 to FR-037 (rights on drafts, discard, existing routes, sensitivity badge, read and refusal logging).
- Position title, type and issue now change through versions once approved.
- Seed: exactly one position awaiting approval; further In review cases are created by tests (FR-030).

## Added by feedback #2

The plan must also take in:

- FR-038: the owner's return of a version In review whose approver is no longer eligible, with a required, audited reason (classified at the plan). A version In review is never discarded.
- No change to a position (scope, sensitivity, review date, links, owner) by a user who may not see its open version.
- A Discarded status on the position as well as the version, with its status filter.
- New answer-key and test cases in FR-029 and FR-030.

Updated with the spec: `clarifications-pending.md`, `checklists/requirements.md` (notes) and `governance/packs/022-issues-positions-and-message/G2-pack.md`.

# Impact of plan gate feedback #1 — F-022

No `tasks.md` or code exists yet, so nothing built is invalidated. `spec.md` and its G2 approval are unchanged.

**What the tasks and implement stages must take in**:

- Two new tables, `srih_issueinteraction` and `srih_positionreturn` (ADR-F022-06, CR-F022-11), with seed rows and a
  seeded meeting of more than nine people.
- Every position state change is a store action (`srih_ChangePositionState`); the store computes the fingerprint and
  writes the access-log entry. `positions/fingerprint.ts` and a change-set approval are no longer planned.
- Records-mock rules RS-20 to RS-26 (RS-21 now refuses every plain write not listed), so more earlier tests change
  (`data-model.md` §8).
- Access model: new action `return`; version decisions take their facts from the parent position.
- New tests T-ISS-08, T-ISS-09, T-REL-01, T-ENG-01, T-RET-01, T-CON-04; T-TAMPER-01 and T-CON-03 widened.
- The new rule is `SCK-08`. Rule numbers are re-read at rebase (DEC-F022-10).
- New decisions: DEC-F022-10 to -13; PA-4.

**Other features**: CR-F022-01, -03, -04 and -11 changed or are new, so the owners of F-005, F-006, F-014 and F-019/F-028
accept the new text at G5. F-016 and F-030 consume the same shared modules as before.

**Gates**: the G3 pack is rewritten. Before G4 the coordinator merges F-051's finished branch (plan feedback 1).

# Impact of plan gate feedback #2 — F-022

No `tasks.md` or code exists yet. `spec.md` and its G2 approval are unchanged.

**What the tasks and implement stages must take in** (replacing the matching lines above):

- No access-model action `return`: `decideReturn` uses the `approve` right, and a return logs as `approve`.
- The access-log `detail` key `positionEvent` is added to the canonical schema, F-006's contract (1.2.0) and F-006's
  data model, with a failing test first (CR-F022-01 J). No log `action` or `outcome` value is added.
- The log entries of every store call are those of the table in `data-model.md` §1.7. The store sets `positionEvent`;
  the state check logs `read`.
- The `restart-draft` store change and the event `draft_restarted` are removed: a restarted draft is a plain, blank
  version create by the owner, and a never-approved position's audience follows its open version.
- The refusal outside simulated mode lifts only when RS-20 to RS-24 and RS-26 exist (RS-25 for its table).
- Changed tests: T-APR-06, T-DRF-08, T-AUDIT-01. New threats R2 and R3.

**Other features**: F-006's owner accepts CR-F022-01 with parts B, I and J as now written.
