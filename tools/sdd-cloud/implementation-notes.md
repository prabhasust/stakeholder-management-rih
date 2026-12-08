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

### T001: the "region-free file" in the task

The plan's `sdd-cloud.yaml` (plan section 3) has no region key, but T001 asks that "a
region-free file" be refused. Read as: the settings file names the region, and the module refuses
a file with no region or with a region outside Australia (spec NFR-05: the module checks Google
regions itself). `region` is therefore a required key in `sdd-cloud.yaml`. The project ID and the
bucket name are not in it: they are the owner's values (spec Q3) and reach the command line from
the environment (T019).
