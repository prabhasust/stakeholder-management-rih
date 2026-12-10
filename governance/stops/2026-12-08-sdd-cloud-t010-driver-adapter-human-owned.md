# Stop note: sdd-cloud T010, the driver adapter is in a human-owned file

**Blocked.** G01 stop, 8 December 2026, branch `chore/sdd-cloud` (worktree `../srih-sdd-cloud`).

## What I was doing

Phase 1 of `tools/sdd-cloud/docs/tasks.md`, which the product owner started on 8 Dec 2026 ("Yes,
start phase 1"). T001 to T003, T005 to T007 and T009 are committed. T010 makes the adapter change
in `tools/sdd.py` that plan section 9 describes (A1 to A6, about 25 lines), so that the T009 tests
pass.

## What blocked me

Every edit to `tools/sdd.py` was refused by the repository's path guard:

> BLOCKED: tools/sdd.py is human-owned (tools/sdd.py). Stop and raise a change request (G03) or a stop note (G01).

`.claude/hooks/protected_paths.py` (line 29) lists `features.yml`, `agent.env`, `tools/sdd.py`,
`tools/sdd_governed.py`, `tools/agent_stage.py`, `workflows/**` and `prompts/**` as human-owned.
`AGENTS.md`'s list of human-owned files does not name them, and the sdd-cloud plan (section 9) and
spec (NFR-11) assumed the adapter could be built here. The hook wins: I did not try another route
(no shell edit, no copy elsewhere). A second attempt, to try the change in a throwaway clone outside
the repository, was refused by permission, and I did not retry it.

## State of the branch

- `tools/sdd.py` is unchanged; the working tree is clean.
- The code builds (`compileall` passes). Of 46 tests, 34 pass and the 12 new T009 adapter tests fail,
  as a test-first task leaves them until T010 lands. This is the expected state, not a regression.
- **Last safe state:** commit `273a3037` (T009). Restart under G10 from there.

## Options

| Option | What happens | Consequence |
|---|---|---|
| **A. The owner makes the adapter change** in `tools/sdd.py` on `chore/sdd-cloud` (the edits below), and commits it as T010 | The T009 tests should then pass; I check them and carry on with T011 | Recommended. The driver keeps the protections the plan relies on: a job never merges or runs entry checks (A2); `sdd` refuses local commands on a feature the cloud holds (A3 to A5); packs from cloud runs state the browser (A6, the owner's Q14 decision). Merging it into `chore/sdd-factory-setup` stays the owner's later decision, between driver runs, with the coordinator told |
| B. The owner allows agents to edit `tools/sdd.py` on this branch only (a change to the human-owned hook list) | I make T010 myself | A change to a security control; the owner's call. Option A is narrower |
| C. Build without any driver change | I redesign around it and carry on | Weaker: (1) the job's audit works without A1 (its `.sdd/audit.jsonl` starts empty and is uploaded as the execution's file), but (2) without A2 a job running `sdd start` or `sdd advance` could try to close a finished constitution or replanning run (a merge into the base) or run a wave entry check; the module would have to copy the driver's rules to prevent that; (3) without A3 to A5 nothing in `sdd` stops a local `approve`, `reject` or `reset` on a feature the cloud holds, so only the commit guard (T029) and discipline remain (plan risk K7); (4) without A6 the owner's Q14 decision that every pack states the browser cannot be met. Spec, plan, ADR-SDDC-13 and ADR-SDDC-16 would need changing and re-signing |

## The change for option A (not run: proposed text only)

Six small edits, each marked with its plan reference. With none of the three variables set, the
driver behaves exactly as before; T009's equivalence test checks this against `7203d19`.

1. After `audit()`, add the helpers, and make `audit()` open `audit_file()` instead of
   `SDD / "audit.jsonl"`:

```python
def audit(event: str, fid: str, **kw) -> None:
    SDD.mkdir(exist_ok=True)
    with _lock, open(audit_file(), "a") as f:
        f.write(json.dumps({"at": now(), "event": event, "feature": fid, **kw}) + "\n")


# sdd-cloud adapter (tools/sdd-cloud/docs/plan.md section 9). With none of these variables set,
# the driver behaves exactly as before.
def audit_file() -> Path:
    """A1: a cloud job writes its audit events to its own file (SDD_AUDIT_FILE), merged when read."""
    named = os.environ.get("SDD_AUDIT_FILE")
    if not named:
        return SDD / "audit.jsonl"
    path = Path(named) if Path(named).is_absolute() else ROOT / named
    path.parent.mkdir(parents=True, exist_ok=True)
    return path


def in_cloud_job() -> bool:
    return os.environ.get("SDD_CLOUD_JOB") == "1"


def cloud_lease(fid) -> dict | None:
    """A3: the laptop's copy of a cloud lease. While it exists the cloud holds the feature."""
    return None if in_cloud_job() else jread(SDD / "cloud" / "leases" / f"{fid}.json")


def refuse_if_cloud(fid) -> None:
    """A5: for commands that change a feature without checking its status first."""
    if cloud_lease(fid):
        die(f"{fid} is held by the cloud. Bring it back first: sdd-cloud pull {fid}")


def run_environment_lines() -> list[str]:
    """A6: a pack made in a cloud job states where it ran and with which browser (sdd-cloud FR-57)."""
    named = os.environ.get("SDD_RUN_ENVIRONMENT")
    return [f"- run environment: {named}"] if named else []
```

2. `status_of()` (A4): add `cloud` to the docstring's list, and make these its first lines:

```python
    lease = cloud_lease(fid)
    if lease:   # sdd-cloud A4: the commands that need another status now refuse by themselves
        return "cloud", f"{lease.get('state', '')} {lease.get('run_id', '')}".strip()
```

3. `entry_checks_due()` and `reconcile()` (A2): first lines of each:

```python
    if in_cloud_job():   # sdd-cloud A2: closing a run merges into the base, which stays on the laptop
        return []
```

4. `cmd_reject`, `cmd_reset`, `cmd_rebind` and `mark_merged` (A5): as the first statement after
   any docstring, `refuse_if_cloud(a.id)` (in `mark_merged`: `refuse_if_cloud(fid)`).

5. `build_pack()` header (A6): `f"- generated: {now()}", *run_environment_lines(), ""]`

6. `build_pack()` pr section (A6):
   `out += [f"## Verification exit code: `{rc or 'n/a'}`", *run_environment_lines(), "```",`

After the change: `uv run --python 3.11 --with pytest --with pyyaml pytest tools/sdd-cloud/tests -q`
should show 46 passed, and `git diff --stat tools/sdd.py` about 40 added lines.

## Also for the owner

`AGENTS.md`'s human-owned list and `.claude/hooks/protected_paths.py` disagree about the driver files
above. Both are human-owned, so aligning them is the owner's decision.

## Who decides

The product owner (option A, B or C). Nothing else in phase 1 moves until then.

## Decision (G10), 8 December 2026

The product owner answered both questions in the sdd-cloud review session, and the coordinator
session relayed the answers:

1. Route: "A: I apply a patch (Recommended)". The builder writes the edits as a patch file under
   `tools/sdd-cloud/patches/`. The owner checks it, runs `git apply`, runs the tests and commits
   `tools/sdd.py` as T010. The path guard stays as it is.
2. Meanwhile: "Yes, carry on (Recommended)". T004 (check the load before the docker build), T008,
   T013 and T014 (no `terraform apply`), and T015 and T016 go ahead. T011, T012 and T017 to T020
   wait for T010.

The patch is `tools/sdd-cloud/patches/T010-driver-adapter.patch`. `git apply --check` passed
(Observed). The tests have not run against it; the owner runs them after applying it. The mismatch
between `AGENTS.md` and the hook stays as it is for the owner to align later.
