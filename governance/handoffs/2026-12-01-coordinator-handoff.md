# Coordinator hand-off, 1 December 2026

For whoever coordinates the build next (a new session or a different account). Everything the build
needs is on disk in this repository; nothing depends on the account that ran it.

## State of the batch (branch `chore/sdd-factory-setup`, base for the driver)

| Feature | State |
|---|---|
| F-001, F-002, F-003, F-012 | Merged and closed |
| F-048 Local data pack | Code gate approved and committed on `sdd/F-048`. A merge of the base branch is IN PROGRESS and uncommitted in `.sdd/worktrees/F-048` (36 conflicts with F-012). The build agent is applying four decisions (below). Do NOT run `sdd merge F-048` until the resolution is reviewed, every check passes and the merge is committed |
| F-004 Sign-in | Building (code gate sent back to continue from T019). Stops by design at T104 (needs F-048 merged) and T125 (directory review record) |
| F-005 Record store connector | Building |
| F-008 Audit, labels, monitoring, privileged access | Building. T086 to T096 held until CON-12 register entries and Graph facts are confirmed; Dataverse adapter tasks wait for F-005 |
| F-011 Azure hosting | Building, second round, Bicep 0.37.4 now installed |
| F-043 Scenario engine | Building |

`uv run tools/sdd.py status` shows the live state. Logs: `.sdd/logs/<id>.log`. Decisions: `.sdd/audit.jsonl`.

## The four F-048 merge decisions (product owner, 1 Dec 2026)
1. Pack is `srih-local-pack` 2.0.0; F-012's tests read version and counts from the pack, not fixed numbers.
2. F-048's pack contract allows flow-run items; an item visible only to a service identity is exempt from the two-persona rule.
3. One fault-fixture rule for all 24 seeds (two inside each seed's records); the flows mock and its contract follow it.
4. CON-09's one access plant is `PLANT-ACCESS-017`, shaped as a flow run; `FLOW-RUN-004` becomes an ordinary flow run.
After the agent finishes: review its changed tests (nothing deleted or weakened), run generate, validate, reconcile,
build, lint, type-check and test in the worktree, commit the merge on `sdd/F-048`, then the person runs `sdd merge F-048`.

## How the work is run
- The coordinator never runs decision commands (approve, reject, merge, rebind): the person does. Give one
  command per decision; long notes go in `governance/packs/gate-feedback/<id>-<gate>*.txt` and are passed with `-m "$(cat ...)"`.
- Start runs with the scratchpad helpers or directly: `uv run tools/sdd.py advance <id>` with CLAUDE*/ANTHROPIC* variables unset.
- Human-owned files are changed only by scripts the person runs, under `governance/packs/decisions/`.
  The main one, `apply-solo-operator.py`, reinstalls the driver from `../../speckit-orchestrator` and writes `agent.env`.
- The orchestrator repository (`Acclerator/speckit-orchestrator`, branch `feat/governed-sdd-bridge`) has uncommitted
  changes from today: build-until-done loop, tasks gate re-approving changed plan files, later-pass review stage,
  skip stages by risk, per-feature trial. Commit only when the person asks.
- Models (agent.env): Opus 5.5 medium for specify, plan, analyze, constitution; Sonnet 5.5 medium for the rest;
  Haiku 5.5 medium trial on F-008 for checklist and later-pass reviews (worked; not yet extended).
- Every gate report opens with: built so far, what this stage adds, alignment with intent and FS/NFRs, overarching
  requirement; the coordinator runs the checks itself, reads the code at code gates, and offers one differentiator idea.

## Known traps
- `npm test` in the main folder also collects tests under `.sdd/worktrees/`; use `npx vitest run --exclude '.sdd/**'`.
- The build agent may not run `npm install` or `git commit`. New packages are installed by the person on the base
  branch, then the base branch is merged into the feature branch.
- After any change to a human-owned file on the base branch, merge the base branch into the feature branches that need it.
- Features that extend the data generator conflict at merge (F-004, F-005, F-008 still to come). Merge one at a time,
  regenerate seeds, never hand-merge generated files.
- All features edit `docs/architecture/architecture.md`; keep every feature's section.

## Owed to the product owner
- CON-12 Graph permission register entries and a check of the Graph and Dataverse facts against Microsoft's documentation.
- An import rule that product code never imports `tests/stand-ins/`.
- Fill `governance/harness/glossary.yaml` (still the template) before the first pilot review.
- Decide: one YAML library (`yaml`) across features; per-task commits; extend Haiku to all features.
- Replanning list: deployment pipeline feature; retention, legal hold and disposal; real Dataverse solution;
  privileged access for system and shared-service administrators; tenant-side access set-up; mock package image
  and health endpoint; carrier for find, correct and export on request; NFR-DAT-10 in F-028's brief.
- Before F-010: Follow button and activity feed against the founding principle "leave out profiles, posts, likes and follows".
- F-004 and F-011 each define an environment profile; make them one, or two clearly separate files.

## Sources used
| Path | Version | Hash |
|---|---|---|
| `.sdd/audit.jsonl`, `tools/sdd.py status` | live state, 1 Dec 2026 | n/a |
