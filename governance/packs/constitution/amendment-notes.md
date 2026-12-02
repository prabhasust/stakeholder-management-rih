# Constitution Amendment Notes: F-005 Replanning

**Ready for review.** **Decision (proposed): no amendment.** The constitution stays at 1.1.1.
`constitution.draft.md` is left exactly as it is. It matches `.specify/memory/constitution.md`
byte for byte (SHA-256 `189269216006…`, **Observed**), and that hash is the one approved in
`governance/approvals/project/G1.yaml` (**Observed**).

## Evidence reviewed

- `specs/005-record-store-connector-and/spec.md`, `plan.md`, `analysis.md`
- `specs/005-record-store-connector-and/tasks.md`: there is no `## Phase N: Convergence` section
  and all 98 tasks are ticked (**Observed**)
- `specs/005-record-store-connector-and/implementation-notes.md`
- `specs/005-record-store-connector-and/reviews/pr-review.md`, `review/pr-feedback-1.md` to `-4.md`
  and `review/replanning-items.md`
- The F-004 amendment notes this file replaces (in git history), so the reasoning stays consistent

## Tests against `prompts/replan.md`

| Reason to amend | Found in F-005? | Evidence |
|---|---|---|
| A recurring failure the principles did not prevent | The gap recurred, but the 1.1.1 principle did what it was written to do | See "P10 after 1.1.1" |
| A decision every later feature must follow | Not at constitution level | Candidates 2 to 4 |
| A principle that proved wrong or unworkable | No | `analysis.md` §"Constitution alignment" finds no breach; P7 and P12 are conditions, not breaches |

## P10 after 1.1.1 (why it is not amended again)

**Source:** `implementation-notes.md` §"Tests written after the code" (lines 57–75) and
§"Tests added after their code, by name"; `pr-feedback-4.md`; `pr-review.md` item 4.

- T045, T046, T048, T049, T072, T074 and T075, plus `tests/unit/records-handoff-notes.test.ts`,
  were written after their code. So this is the fourth feature in a row with a fail-first gap
  (F-011, F-043, F-004, F-005).
- The 1.1.1 clarification worked as written. The implementer reported each test as a P10 gap
  rather than as a pass. The coordinator raised it at pr feedback #4, citing "constitution
  1.1.1". The gap was then handled before G5, with Observed break-and-restore evidence for each
  test. In F-004, by contrast, the reviewer called the missing red runs "not blocking".
- Phases 1, 2 and US6 do record Observed red-before-green runs. So the gap is limited to
  specific tasks; it is not general.
- Rewording P10 again would not prevent the gap. It is caused by the order the work is done in,
  not by unclear text. The stronger fix is still the human-owned controls first proposed after
  F-043, and none of them is installed yet. A grep of `governance/prompts`, `governance/scripts`,
  `governance/evals`, `governance/gates` and `.specify/templates` for "fail-first", "first
  failing run" or "red run" finds nothing (**Observed**). `.specify/templates/tasks-template.md`
  line 182 still says "Tests (if included)".

**Threshold for a future amendment (PROPOSAL).** If a feature built after these controls are
installed still shows code written before its tests, consider a MINOR amendment. That
amendment would make a missing Observed red run block G5 unless a waiver exists under Part C
rule 5. Until then, keep the text as it is.

## Candidates looked at and not amended

1. **How the F-005 gap was accepted.** The F-004 notes say a mutation check done after the code
   "is a waiver under Part C rule 5 and not part of the constitution". At F-005 the product owner
   directed the break-and-restore check in pr feedback #4, under WVR-001. No separate waiver with
   an owner, compensating control and expiry is recorded in `implementation-notes.md`.
   **Needs human decision:** whether the feedback #4 instruction counts as that waiver, or
   whether a waiver record should be written. This is a matter of applying the rule, not of
   changing it.
2. **Shared connector pieces** F-005 added or extended:
   - `connectors/shared/rate-limiter.ts`
   - one OpenAPI contract loader shared by the connector and the mock (`openapi-contract.ts`)
   - `ConnectorError.fieldName` and `.ruleId`
   - the write-once rule (a timed-out save is never repeated)
   - vendor column names allowed only in `mapping.ts` (T-MAP-01)

   Later connectors should reuse these. They are mechanisms under P5, P11 and P18, so they belong
   in ADRs and the connector standard, not in the constitution. **PROPOSAL:** the architect
   records them in an ADR or in the connector standard (human-owned).
3. **Real Dataverse solution feature (threat S-16), carrier for NFR-PRV-05 and DC-10, NFR-DAT-10
   for F-028** (`review/replanning-items.md`). These are backlog items for the product owner in
   `features.yml`. P7, P8 and P20 already cover them in principle.
4. **Tools refused or missing (fifth time).** Spectral contract lint is `not run` again
   (`implementation-notes.md` §"Contract lint"). As before, this is a permission and tooling
   matter, not a principle. **PROPOSAL** (repeated): allow or install Spectral, gitleaks and
   depcruise through an approved route.
5. **One task per commit.** `pr-review.md` noted that nothing was committed. The merge landed as
   a single `feat(F-005)` commit. This is an AGENTS.md workflow rule enforced by a person at
   merge, not a constitutional principle.

## Outcome

- No text changes. `constitution.draft.md` = `.specify/memory/constitution.md` = 1.1.1
  (`189269216006…`).
- No MUST was loosened. The mission and tech stack are unchanged. No file under `specs/` was
  touched.
- Affected open features: none, because nothing changed. The gate can auto-approve the
  unchanged constitution.

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `prompts/replan.md` | Unversioned | `1d5e867dbc10` |
| `.specify/memory/constitution.md` | 1.1.1 (approved) | `189269216006` |
| `governance/packs/constitution/constitution.draft.md` | 1.1.1, unchanged | `189269216006` |
| `specs/005-record-store-connector-and/tasks.md` | 98 of 98 ticked, as merged | see git `c816c87` |
| `specs/005-record-store-connector-and/analysis.md` | G4, as merged | see git `c816c87` |
| `specs/005-record-store-connector-and/implementation-notes.md` | After pr feedback #4 | see git `c816c87` |
| `specs/005-record-store-connector-and/reviews/pr-review.md` | Pass 4 | see git `c816c87` |
| `specs/005-record-store-connector-and/review/replanning-items.md` | 2026-12-01 | see git `c816c87` |
