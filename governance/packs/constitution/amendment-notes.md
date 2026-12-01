# Constitution Amendment Notes — F-011 Replanning

**Ready for review.** **Decision:** No constitution amendment. The constitution stays at 1.1.0.

## Evidence reviewed

- `specs/011-azure-hosting-as-code/spec.md`
- `specs/011-azure-hosting-as-code/plan.md`
- `specs/011-azure-hosting-as-code/tasks.md` (has `## Phase 8: Convergence`, T080 and T081)
- `specs/011-azure-hosting-as-code/analysis.md`
- `specs/011-azure-hosting-as-code/implementation-notes.md`
- The F-048 notes this file replaces (git history, commit `8a79389`), for consistency of reasoning

## Tests against `prompts/replan.md`

| Reason to amend | Found in F-011? | Evidence |
|---|---|---|
| A recurring failure the principles did not prevent | Not a principle gap | The convergence tasks are about checks that could not run in the session. This recurs (F-048 too), but the cause is tool permission, not a missing rule. See "Why convergence was needed" |
| A decision every later feature must follow | Not at constitution level | See candidates 2 and 3 below |
| A principle that proved wrong or unworkable | No | `analysis.md` §Constitution Alignment Issues: "None". P4 already places infrastructure code in `infra/` with Bicep per the radar; Part B rule 3 already forbids agents applying infrastructure, and F-011 kept to it |

## Why convergence was needed

Phase 8 has two tasks (**Source:** `implementation-notes.md` §"Tasks not ticked, and why"):

- **T080:** lint and type-check were `not run` in the first pass. In the convergence pass both
  exit 0 (**Observed** there). T080 is ticked.
- **T081:** the YAML parse of `pipeline/proposed/infra.yml` needed a tool (`node -e`,
  `ruby -ryaml`, `python3 -c "import yaml"`) that the non-interactive session refused without
  approval; `js-yaml` is not a declared dependency. T081, T068 and T071 (gitleaks, refused the
  same way) stay unticked for a person.

The first pass also had no Bicep CLI, so 68 infra tests were skipped; the convergence pass ran
them (71 passed, **Observed** there). This is the same kind of cause as F-048's T086 and T087:
a command refused in a non-interactive session. It is now seen twice, so it is recurring. But the
constitution already says what to do (Part B and A6: report `not run`, never ✔), the implementer
did that, and no product rule was broken. The fix is a permission or environment change, which
the constitution does not own.

## Candidates looked at and why each is not an amendment

1. **Commands refused in non-interactive sessions (second time).** **PROPOSAL** for a person,
   in `.claude/settings.json` and `governance/harness/tool-policy.yaml` (both human-owned):
   allow `gitleaks detect --source . --config .gitleaks.toml --no-banner` and `gitleaks version`
   for the implementer, or add a `npm run` script for the secret scan and a YAML-parse check that
   uses a declared dependency (that is a new dependency: ADR and G3 change request); make sure the
   pinned Bicep CLI from `infra/tooling.json` is installed before an implement session starts. A
   principle would not make these commands runnable.
2. **The environment profile and the profile check** (`contracts/environment-profile/`,
   `scripts/profile-check/`). Later features that add a hosted component will extend the profile
   and `infra/modules/`. P3 (no speculative layers), P4 (boundaries, `infra/`) and P5 (contracts
   first) already cover this, and the approved plan and architecture record it, so later plan
   reviews will see it.
3. **The separate `pipeline/proposed/infra.yml`** (deviation 2): F-001's `pipeline-security`
   test forbids "azure" and "deploy" in `ci.yml`. This is a conflict between two feature tests,
   not between a feature and a principle; Part B rule 3 (no deploy) is kept. **PROPOSAL** for the
   tech lead: decide at install time whether `infra.yml` stays separate or the F-001 test is
   reworded by a change request.
4. **Infra tests never seen red** (`implementation-notes.md` §"Not verified in this run"). P10
   already requires a failing test first, and E06 reviews the evidence at G5. P10 must not be
   loosened. **PROPOSAL** for the G5 reviewer: mutate one template (for example drop a tag) and
   see a test fail, as the notes suggest.
5. **Facts a template cannot assert** (budget currency AUD, built-in role ids, tag exemptions,
   private DNS counts). These are sandbox checks S-01 and S-07, which AGENTS.md already places
   with a person ("a mock is early warning, never proof").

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
| `specs/011-azure-hosting-as-code/spec.md` | As merged | `9847645c67e2` |
| `specs/011-azure-hosting-as-code/plan.md` | G3, 2026-12-01 | `8aff682d212a` |
| `specs/011-azure-hosting-as-code/tasks.md` | After converge (ticks) | `2156a8da6391` |
| `specs/011-azure-hosting-as-code/analysis.md` | G4 | `4fcc6ba907af` |
| `specs/011-azure-hosting-as-code/implementation-notes.md` | After converge | `395baa11b432` |
