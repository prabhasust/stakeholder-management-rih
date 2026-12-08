# sdd-cloud implementation notes

Anything the builder needs to record that is not a ticked box in `docs/tasks.md` goes here
(tasks.md, "Rules for every task"). Newest phase first.

## Phase 1

### How the checks run on this laptop

| Check | Command | Why it differs from tasks.md |
|---|---|---|
| build | `uv run --python 3.11 python -m compileall -q tools/sdd-cloud` | The laptop's `python3` is 3.9; the module needs 3.10 or later, like `tools/sdd.py`. |
| test | `uv run --python 3.11 --with pytest --with pyyaml pytest tools/sdd-cloud/tests -q` | The settings file is YAML, read with PyYAML, which the driver already uses. |
| lint, type check | `terraform fmt -check -recursive`, `terraform validate` in `tools/sdd-cloud/terraform` | From T013; nothing to check before it. |
| security scan | `gitleaks dir tools/sdd-cloud` and `gitleaks git --log-opts="<task commit>^!"` | As tasks.md. |

### T016: which stage an action runs

`stage_classes` in `sdd-cloud.yaml` names stages, but `sdd status` gives a status and a gate or
step. `actions.py` joins them:

- `ready` runs `specify`. An approved gate runs the stage after it, in the order of the steps in
  the workflows (Observed in `workflows/sdd-feature-governed.yml`, `sdd-constitution.yml` and
  `sdd-replan.yml`): spec → `plan`, plan → `tasks`, tasks → `implement`, pr, constitution and
  replan → `finish`. After the convergence gate comes the second build round
  (`round2`), which the file names `convergence`. **ASSUMPTION:** that is what `convergence`
  in the heavy class means.
- A rejected gate runs `revise:<gate>`. A failed step runs `retry:<step>`.
- A stage in neither class is refused with a message that says to add it to the file. Nothing is
  guessed. With today's file that refuses `revise:convergence`, `revise:constitution`,
  `revise:replan`, and a retry of any step other than implement, verify, fix and converge (for
  example `reverify` or the round-two steps `implement-2` to `converge-2`).
  **PROPOSAL for the owner:** add `revise:convergence` and the round-two retries to `heavy`, and
  `retry:reverify` to `heavy`, if those should run in the cloud. The file is the plan's (section
  3), so the builder has not changed it.

### T001: the "region-free file" in the task

The plan's `sdd-cloud.yaml` (plan section 3) has no region key, but T001 asks that "a
region-free file" be refused. Read as: the settings file names the region, and the module refuses
a file with no region or with a region outside Australia (spec NFR-05: the module checks Google
regions itself). `region` is therefore a required key in `sdd-cloud.yaml`. The project ID and the
bucket name are not in it: they are the owner's values (spec Q3) and reach the command line from
the environment (T019).
