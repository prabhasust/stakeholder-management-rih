# Constitution Amendment Notes — F-043 Replanning

**Ready for review.** **Decision:** No constitution amendment. The constitution stays at 1.1.0.

## Evidence reviewed

- `specs/043-scenario-engine-and-simulation/spec.md`
- `specs/043-scenario-engine-and-simulation/plan.md`
- `specs/043-scenario-engine-and-simulation/tasks.md` (has `## Phase 9: Convergence`, T132 to T136)
- `specs/043-scenario-engine-and-simulation/analysis.md` (§"Constitution alignment": "No principle is breached")
- `specs/043-scenario-engine-and-simulation/change-requests.md` (CR-F043-03 to 07)
- `implementation-notes.md` (repository root; it is F-043's notes)
- The F-011 notes this file replaces (git history), for consistency of reasoning

## Tests against `prompts/replan.md`

| Reason to amend | Found in F-043? | Evidence |
|---|---|---|
| A recurring failure the principles did not prevent | Recurring, but not a principle gap | T135 (checks `not run`) and T136 (fail-first runs not recorded) recur from F-048 and F-011. Existing rules already forbid both outcomes and the process caught them. See "Why convergence was needed" |
| A decision every later feature must follow | Not at constitution level | See candidates 3 and 4 below |
| A principle that proved wrong or unworkable | No | `analysis.md` §"Constitution alignment": no breach. P7 and P19 held: the probe is reported as early warning only |

## Why convergence was needed

Phase 9 has five tasks. **Source:** `tasks.md` Phase 9 and `implementation-notes.md` §"Pr gate feedback 1".

- **T132 (HIGH, ticked):** the first build ran an approved-source conflict through code (reading
  R-1: a passing `probe_result` expectation hid the probe's own `fail` or `incomplete`), against
  the `data-model.md` "Result rule". A4 rule 4 already says "do not choose; raise G02". The rule
  exists and convergence enforced it: CR-F043-03 was decided by the product owner and the code now
  follows the data-model. This was a lapse in applying a rule, not a missing rule.
- **T133 (ticked):** the plan's path `mocks/environments/` is denied by the agent's permission
  rules. The implementer did not work around the denial (correct under A1 rule 9 and the
  permission rules); CR-F043-05 settled the path. Tool permission, not a principle.
- **T134 (ticked):** package scripts drifted from the plan's commands (simulated today). Settled
  by CR-F043-06. The existing change-request route handled it.
- **T135 (open):** `depcruise`, `gitleaks` and Spectral are `not run` because the
  non-interactive session refuses them. **Third time** (F-048 T086/T087, F-011 T081, F-043 T135).
  The constitution and A6 already say what to do (report `not run`, never ✔), and the implementer
  did. The fix is a permission or environment change, which the constitution does not own.
- **T136 (open):** test groups for US2, US4, US5 and T119 were not run before their code; their
  fail-first evidence is **Inferred**. **Second time** (F-011 candidate 4: infra tests never seen
  red). P10 already makes this a MUST ("write a test that fails before implementation"), AGENTS.md
  repeats it, the tasks template asks for the "First failing run" record, and E06 reviews it at G5.
  The gap was found by those existing controls. Re-stating P10 would not make it more binding.

## Candidates looked at and why each is not an amendment

1. **Commands refused in non-interactive sessions (third time).** **PROPOSAL** for a person, in
   `.claude/settings.json` and `governance/harness/tool-policy.yaml` (both human-owned): allow the
   exact commands `npx depcruise --config .dependency-cruiser.cjs <paths>`,
   `gitleaks detect --source . --config .gitleaks.toml --no-banner` and
   `npx spectral lint --ruleset .spectral.yaml <contract files>` for the implementer, or wrap each
   in an `npm run` script that is already allowed. A principle would not make them runnable.
2. **Fail-first evidence missing (second time).** No change now; P10 must not be loosened and is
   already a MUST. **PROPOSAL** for the tech lead: (a) at G5, E06 should reject a pack whose
   "First failing run" section has **Inferred** entries without a reason a person accepts;
   (b) consider a check (human-owned, under `governance/scripts/`) that compares, per task pair,
   the first commit of a test file with the first commit of the code it exercises. **If a third
   feature shows the same gap after those controls, a PATCH clarification to P10 ("record the
   observed failing run before writing the code") would then be earned.**
3. **One YAML library, `mocks/shared/parse-yaml.ts` on `yaml` 2.8.0 (CR-F043-04, ADR-001
   change).** Later features reading YAML should reuse it. P3 (no speculative layers), the
   technology radar and the new-dependency rule (ADR plus G3 change request) already cover this;
   the ADR records it, so plan reviews will see it.
4. **Mock control extension, simulated clock and the scenario engine** (`mocks/shared/`,
   `mocks/scenario-engine/`). Later features add scenario checkers and door adapters to it. P5
   (contracts first), P7 (mock is early warning, never proof) and AGENTS.md "Connectors and mock
   services" already govern this. The ring-fence probe stays early warning; G5 and F-036 hold the
   evidence (P19 UNRESOLVED unchanged).

## Outcome

The default no-change outcome applies. `.specify/memory/constitution.md` and
`governance/packs/constitution/constitution.draft.md` are unchanged and byte-identical
(SHA-256 `9d434b4e4a81…`). No MUST was loosened, and the mission and tech stack are unchanged.
No file under `specs/` was touched. `G1-pack.md` is unchanged because there is no new draft to
approve.

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `prompts/replan.md` | Unversioned | `1d5e867dbc10` |
| `.specify/memory/constitution.md` | 1.1.0 | `9d434b4e4a81` |
| `governance/packs/constitution/constitution.draft.md` | 1.1.0 | `9d434b4e4a81` |
| `specs/043-scenario-engine-and-simulation/spec.md` | As merged | `cd55dda472ea` |
| `specs/043-scenario-engine-and-simulation/plan.md` | As merged (re-approval at G5) | `4e2a34329364` |
| `specs/043-scenario-engine-and-simulation/tasks.md` | After converge (ticks) | `430dbacf97cc` |
| `specs/043-scenario-engine-and-simulation/analysis.md` | G4 | `51b594033cca` |
| `specs/043-scenario-engine-and-simulation/change-requests.md` | As merged | `720b4da00f1b` |
| `implementation-notes.md` | F-043, after pr gate feedback 1 | `e2b73e119b91` |
| `specs/011-azure-hosting-as-code/implementation-notes.md` | After converge | `395baa11b432` |
