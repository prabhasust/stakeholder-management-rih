# Constitution Amendment Notes: Wave W1 Replanning

**Ready for review.** **Decision: two MINOR amendments, 1.3.0 → 1.4.0 (P3 reuse rule, P10
served-when-started rule).** `.specify/memory/constitution.md` was not edited. Before this run it
was byte-identical to the draft (`diff` empty, **Observed**). The proposal is in
`constitution.draft.md`. The two amendments are separate edits, so a person may accept one and
reject the other. The text changes, so the gate cannot auto-approve.

## Test applied

`prompts/wave-replan.md` §1: amend only for a lesson that **recurred across more than one feature**
(the same convergence gap, the same convention reinvented, the same review rejection).
`prompts/replan.md`: default is no change, never loosen a MUST, follow Part C.

## Evidence reviewed (wave W1: F-001 to F-008, F-010, F-011, F-012, F-043, F-048; F-009 moved to W2)

- Every `## Phase N: Convergence` section in `specs/0*/tasks.md` (**Observed**, one grep):
  F-003 (T061, T062), F-006 (T117 to T124), F-007 (T096 to T100), F-010 (T108 to T112), F-011
  (T080, T081), F-043 (T132 to T136), F-048 (T085 to T087).
- `docs/roadmap.md` notes for each merged feature (its "Not run" and "deliberately leaves out").
- `specs/006-access-model/implementation-notes.md` (door value, RS-14, hub-roles take-over).
- `specs/008-audit-labels-security-monitoring/handoff.md` and `tasks.md` (start-local).
- The 1.3.0 amendment notes (F-006 replanning), which set a threshold for the wiring lesson.

## Amendment 1: P10, served when started

| Feature | Convergence task | What was built but not served |
|---|---|---|
| F-007 | T098 | `npm run probe` ran none of the four document doors, so a document leak could not fail the probe |
| F-006 | T120 | `start-backend.ts` passed no access services, so every F-006 route answered 503 outside tests; `startBackgroundService` refused every job action |
| F-008 | (handoff) | **Not counted:** `handoff.md` says T098, T099, T102 and T112 wait because `start-local.ts` does not mount the mocks. `tasks.md` ticks all four, and the code now mounts `sys-010` to `sys-012` through F-043's `mocks/scenario-engine/local-environment.ts:66-68`, which `scripts/start-local.ts:18` starts (**Inferred**, read at W1 replanning). `handoff.md` is stale. A person confirms this |

**Why it qualifies.** The same convergence gap occurred in two features. In both cases the tests
passed, because each test wired the part by hand. G4 did not catch either one. The 1.3.0 notes
proposed only a tasks-template line and said to "revisit the constitution if a third feature
repeats it". With the wave-level threshold ("more than one feature") and the possible F-008 case,
the lesson now earns a rule. It is close to an access rule: an unserved door is also an untested
ring-fence surface (P7).

**Change.** P10 adds: a new route, door, job or mock counts as built only when the system started
by the one start command serves it in simulated mode. At least one test reaches it through that
start path, and a door that returns records is also run by the access probe. Hand-wired-only
parts are reported as gaps.

## Amendment 2: P3, one definition per shared concept

| Concept | First definition | Second definition | State |
|---|---|---|---|
| Group-to-role mapping | F-010 `services/bff/src/auth/hub-roles.ts` | F-006 `packages/access-model` `rolesOfGroups` | Two mapping rules exist (F-006 notes §5) |
| Door value | F-008 door registry `bff` | F-006 / F-043 `backend-for-frontend` | Not reconciled (F-006 notes, round 4 item 2) |
| Mock rule id | F-008 RS-14 (table privileges) | F-006 RS-14 (bound action) | CR-F006-02, moved to F-049 (T121) |
| Fail-closed default | F-008 | F-012 | Each made the same decision separately (1.2.0 log row) |

**Why it qualifies.** This is "the same convention reinvented", recurring across four features.
Each was caught late, at convergence, at the PR review or at replanning. Each left a decision for
a person. P3 says to avoid speculative layers, but no rule tells a plan to look for an existing
definition first.

**Change.** P3 adds: each shared concept has one definition. A plan reuses the merged one. A
second definition, or a change to the first, goes through a change request on the owner's
artifact. The Constitution Check names what was reused and what is new.

**Version.** MINOR (Part C rule 2: materially new rules). Both only add restrictions. Mission and
tech stack are unchanged. Security-lead consultation: not required by Part C rule 1, since neither
amendment touches agent guardrails, tool governance or human approval.

## Recurring lessons looked at and not amended

| Lesson | Features | Why not a constitution change |
|---|---|---|
| Tests written after their code | F-004, F-005, F-006, F-007, F-008, F-010, F-011, F-043 | P10 1.1.1 already makes these reported gaps, and they were reported. The missing piece is a control (E06 reject rule, commit-order check, tasks-template wording), repeated as a W2 prerequisite |
| Checks left "not run" (security scan, gitleaks, Spectral, `npm ci`, YAML parse) | F-004, F-005, F-006, F-007, F-011, F-043, F-048 (convergence tasks in F-006, F-011, F-043, F-048) | A6 rule 2 already forbids "done" without checks. The cause is tooling: there is no security scan command, and Spectral needs an ADR. This goes to the W2 foundation |
| Edits to another feature's contract with no task | F-006, F-007, F-008, F-010 | Article 8 rule 2 already requires re-approval or a change request, and the change-request route caught each one. **PROPOSAL (repeated):** a CI check for edits under another feature's `specs/` folder; an API-standard rule that an additive change is a minor version |
| Glossary terms left for a person | F-004, F-005, F-006, F-008, F-010, F-043, F-048 | Article 3 works as designed (the term owner approves). This is debt, carried to W2 |
| Person-run sandbox evidence outstanding | every connector feature | P18 is working as written: an agent runs simulated mode, a person runs sandbox |

## Outcome

- `constitution.draft.md` is 1.4.0. Only the sync report, version line, P3, P10, two log rows and
  three source rows changed.
- Not fixed (patch-level, for a person): Part C rule 6 still says the roadmap "is not present in
  this checkout"; it is (`docs/roadmap.md`).
- `.specify/memory/constitution.md`, `features.yml`, `specs/` and all templates are unchanged.
  `docs/roadmap.md` gained the W2 handoff section (proposed items only).

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `prompts/wave-replan.md` | Unversioned | see G1 pack |
| `prompts/replan.md`, `prompts/roadmap.md` | Unversioned | see G1 pack |
| `.specify/memory/constitution.md` | 1.3.0 (current) | see G1 pack |
| `specs/0*/tasks.md` Convergence sections | As merged (up to `008617e`) | not re-hashed |
| `specs/006-access-model/implementation-notes.md` | As merged | `8528a64a8334` |
| `specs/007-document-store-connector/tasks.md` | As merged | `610b6a5f47ed` |
| `specs/008-audit-labels-security-monitoring/handoff.md`, `tasks.md` | As merged (`23b6202`) | not re-hashed |
| `features.yml` (F-009 moved to W2) | As in `008617e` | not re-hashed |
