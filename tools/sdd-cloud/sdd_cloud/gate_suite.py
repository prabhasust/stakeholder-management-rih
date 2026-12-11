"""The gate suite: a feature's full unit and integration suite in shards, gitleaks and its browser specs,
in one Cloud Run execution (spec FR-59, FR-60, NFR-16; DEC-SDDC-GATE-01; tasks T076 to T078).

- `start_suite` (`sdd-cloud gate-suite F-NNN`, on the laptop) uploads the feature branch as a bundle
  with a request naming the head commit, its merge base, the commands and the browser specs, then
  starts `sdd-gate-suite`. Its Terraform gives it shards + 1 tasks, which Cloud Run runs in parallel,
  each in its own container, each told its index (CLOUD_RUN_TASK_INDEX).
- `run_task` (each task of that job) runs one part. Task i below the shard count installs the
  packages and runs shard i+1 of the unit and integration suite. The next task runs gitleaks over
  merge base..head, then the browser specs. Any further task has nothing to do. A failed test is a
  result: the task stores it and exits 0.
- `show_report` (`sdd-cloud gate-suite F-NNN --report`, on the laptop) joins the tasks' results into
  one report under `.sdd/coordinator/gate-suite/`. The verdict is `passed` only when every task
  reported and nothing failed.
"""
from __future__ import annotations

import datetime as dt
import json
import os
import secrets
import shlex
import subprocess
import tempfile
import time
from pathlib import Path

from sdd_cloud.credentials import keep_only
from sdd_cloud.gitops import GitError, create_bundle, run_git
from sdd_cloud.layout import feature_branch, gate_suite_folder, gate_suite_task_folder
from sdd_cloud.nightly import read_json
from sdd_cloud.redact import credential_values, redact_text, scan_commits, scan_config

SUITE_JOB = "sdd-gate-suite"
GOAL_MINUTES = 25        # NFR-16: the owner's brief asks for a code gate in 20 to 25 minutes
SLOWEST_SHOWN = 20       # the slowest files in the report; part E proposes cuts from them
# What `--report` brings back for each task, when the task stored it: its log, and a shard's vitest report.
TASK_FILES = ("log.txt", "report.json")


class SuiteRefused(Exception):
    """A gate suite cannot be started or reported. The message says how to fix it."""


# What each task runs -------------------------------------------------------------------------------

def task_part(index: int, shards: int) -> tuple[str, int | None]:
    """('unit', shard number from 1) for the first `shards` tasks, then ('checks', None), then
    ('spare', None) for any task beyond the suite's needs."""
    if index < shards:
        return "unit", index + 1
    if index == shards:
        return "checks", None
    return "spare", None


def describe_part(part: str, shard: int | None, shards: int) -> str:
    return {"unit": f"shard {shard} of {shards}", "checks": "gitleaks and browser specs"}.get(part, "spare")


def unit_command(template: str, shard: int, shards: int, report: str) -> str:
    """The unit command for one shard. str.replace, not format: the command is shell text and may
    hold braces of its own."""
    return template.replace("{shard}", str(shard)).replace("{shards}", str(shards)).replace("{report}", report)


def browser_specs(repo: Path, merge_base: str, head: str, folder: str, always: list) -> list[str]:
    """Spec FR-60, after WVR-E2E-01: the always-run set, then the feature's new or changed specs under
    the browser folder (a deleted spec cannot run, and a helper is not a spec)."""
    changed = run_git(Path(repo), "diff", "--name-only", "--diff-filter=d", merge_base, head, "--", folder)
    own = sorted({Path(name).name for name in changed.splitlines() if name.endswith(".spec.ts")} - set(always))
    return list(always) + own


# Starting a suite (the laptop) ------------------------------------------------------------------------

def start_suite(repo: Path, feature_id: str, config, store, runner) -> str:
    """Send the head of the feature's branch and start one execution of the suite. Returns what it
    did and the next command (NFR-15)."""
    settings = config.gate_suite
    if not settings:
        raise SuiteRefused("sdd-cloud.yaml has no gate_suite settings. Add them (spec FR-59; DEC-SDDC-GATE-01 sets 8 shards).")
    branch = feature_branch(feature_id)
    try:
        run_git(Path(repo), "rev-parse", "--verify", "-q", f"refs/heads/{branch}")
    except GitError:
        raise SuiteRefused(f"there is no branch {branch} here. Start the feature, or pull it back from the cloud first.") from None
    return send_suite(repo, feature_id, branch, config, store, runner)[1]


def send_suite(repo: Path, feature_id: str, branch: str, config, store, runner, train: dict | None = None) -> tuple:
    """Send the head of `branch` for `feature_id` and start one execution. A train car (FR-63) passes its own branch
    and `train` ({train, car, features}), which the request and the report carry. Returns (the suite id, what it
    did and the next command)."""
    settings = config.gate_suite
    head = run_git(Path(repo), "rev-parse", "--verify", "-q", f"refs/heads/{branch}")
    merge_base = run_git(Path(repo), "merge-base", config.base_branch, branch)
    suite_id = new_suite_id(feature_id)
    folder = gate_suite_folder(suite_id)
    with tempfile.TemporaryDirectory() as temporary:
        bundle = Path(temporary) / "feature.bundle"
        create_bundle(Path(repo), bundle, [branch])
        store.put_file(f"{folder}/feature.bundle", bundle)
    specs = browser_specs(repo, merge_base, head, settings["browser_folder"], settings["browser_always"])
    request = {"suite": suite_id, "feature": feature_id, "branch": branch, "head": head, "merge_base": merge_base,
               "base_branch": config.base_branch, "shards": settings["shards"], "setup": settings["setup"],
               "unit": settings["unit"], "browser": settings["browser"], "specs": specs, "started_at": now_text()}
    if train:
        request["train"] = train
    store.put_bytes(f"{folder}/request.json", json.dumps(request, indent=2).encode())
    execution = runner.run(SUITE_JOB, {"SDD_GATE_SUITE": suite_id})
    return suite_id, "\n".join([
        f"gate suite {suite_id} started for {feature_id}: {branch} at {head[:12]}, merge base {merge_base[:12]} "
        f"on {config.base_branch}.",
        f"It runs {settings['shards']} shards of the unit and integration suite, then gitleaks and {len(specs)} browser "
        f"specs ({', '.join(specs)}), as execution {execution.rsplit('/', 1)[-1]}.",
        f"Next, in about 20 minutes: sdd-cloud gate-suite {feature_id} --report {suite_id}",
    ])


def new_suite_id(feature_id: str) -> str:
    """F-NNN-<UTC time>-<4 hex>, the form of a run id, so a feature's suites sort by when they started."""
    return f"{feature_id}-{dt.datetime.now(dt.timezone.utc):%Y%m%dT%H%M%S}-{secrets.token_hex(2)}"


# One task of the job ----------------------------------------------------------------------------------

def run_task(store, work: Path, environ: dict) -> str:
    """The sdd-gate-suite job's work for the task Cloud Run says this is. Returns a line for the log."""
    suite_id = environ["SDD_GATE_SUITE"]
    index, count = int(environ.get("CLOUD_RUN_TASK_INDEX", "0")), int(environ.get("CLOUD_RUN_TASK_COUNT", "1"))
    request = json.loads(store.read(f"{gate_suite_folder(suite_id)}/request.json")[0])
    folder = gate_suite_task_folder(suite_id, index)
    part, shard = task_part(index, request["shards"])
    result = {"suite": suite_id, "task": index, "task_count": count, "part": part, "shard": shard,
              "shards": request["shards"], "commit": request["head"],
              "execution": environ.get("CLOUD_RUN_EXECUTION", "local"), "started_at": now_text()}
    store.put_bytes(f"{folder}/started.json", json.dumps(result).encode())
    began, log = time.monotonic(), []
    if part == "spare":
        log.append(f"task {index} of {count}: this suite needs {request['shards'] + 1} tasks, so nothing to do\n")
        outcome = {"exit_code": 0}
    else:
        repo, bundle = restore_feature(store, Path(work), request)
        env = keep_only(dict(environ), None)   # spec FR-60: no Claude credential reaches the suite
        if part == "unit":
            outcome = run_unit_shard(store, folder, request, shard, repo, env, Path(work), log)
        else:
            outcome = run_checks(request, repo, bundle, env, Path(work), log)
    store.put_bytes(f"{folder}/log.txt", redact_text("".join(log), credential_values(environ)).encode())
    result.update(outcome, finished_at=now_text(), seconds=round(time.monotonic() - began), log=f"{folder}/log.txt")
    store.put_bytes(f"{folder}/result.json", json.dumps(result, indent=2).encode())
    return f"task {index} ({describe_part(part, shard, request['shards'])}) of {suite_id}: exit {result['exit_code']}"


def restore_feature(store, work: Path, request: dict) -> tuple[Path, Path]:
    """A checkout of the head commit from the feature's bundle, and the bundle (gitleaks scans it)."""
    work.mkdir(parents=True, exist_ok=True)
    bundle, repo = work / "feature.bundle", work / "feature"
    store.get_file(f"{gate_suite_folder(request['suite'])}/feature.bundle", bundle)
    run_git(work, "clone", "-q", "--branch", request["branch"], str(bundle), str(repo))
    run_git(repo, "checkout", "-q", "--detach", request["head"])
    return repo, bundle


def shell(command: str, repo: Path, env: dict, log: list) -> int:
    """Run one of the suite's commands with bash, keep what it printed, and return its exit code."""
    log.append(f"$ {command}\n")
    done = subprocess.run(["bash", "-c", command], cwd=repo, env=env, capture_output=True, text=True)
    log.append(done.stdout + done.stderr + f"(exit {done.returncode})\n")
    return done.returncode


def run_unit_shard(store, folder: str, request: dict, shard: int, repo: Path, env: dict, work: Path, log: list) -> dict:
    """Install the packages, then run this task's shard. vitest's own report is kept as evidence."""
    code = shell(request["setup"], repo, env, log)
    if code != 0:
        return {"exit_code": code, "step": "setup", "files": None}
    report = work / "report.json"
    code = shell(unit_command(request["unit"], shard, request["shards"], str(report)), repo, env, log)
    if not report.exists():   # without vitest's report the files are unknown, so the suite is incomplete
        return {"exit_code": code, "step": "unit", "files": None}
    store.put_file(f"{folder}/report.json", report)
    return {"exit_code": code, "step": "unit", "files": files_from_report(report, repo)}


def files_from_report(report: Path, repo: Path) -> list[dict]:
    """Each test file in vitest's JSON report: its path in the repository, result, seconds and failed tests."""
    root = Path(repo).resolve()
    return [{"file": os.path.relpath(item["name"], root), "status": item["status"],
             "seconds": round((item["endTime"] - item["startTime"]) / 1000, 1), "failed": failed_tests(item)}
            for item in json.loads(report.read_text())["testResults"]]


def failed_tests(item: dict) -> list[str]:
    """The failed tests' full names. A file that failed before any test ran has only a message."""
    names = [test["fullName"] for test in item.get("assertionResults", []) if test["status"] == "failed"]
    if names or item["status"] != "failed":
        return names
    return [(item.get("message") or "the file failed before any test ran").splitlines()[0]]


def run_checks(request: dict, repo: Path, bundle: Path, env: dict, work: Path, log: list) -> dict:
    """Spec FR-60: gitleaks over merge base..head, with the merge base's own config so the feature
    cannot change the rules it is checked by; then install the packages and run the browser specs."""
    revisions = f"{request['merge_base']}..{request['head']}"
    scan = work / "scan"
    scan.mkdir()
    rules = scan_config(repo, request["merge_base"], scan)
    findings = [finding.as_dict() for finding in scan_commits(bundle, revisions, rules, scan, {})]
    log.append(f"gitleaks over {revisions}: {len(findings)} finding(s)\n")
    checked = {"gitleaks_range": revisions, "findings": findings, "specs": request["specs"]}
    code = shell(request["setup"], repo, env, log)
    if code != 0:
        return {**checked, "exit_code": code, "step": "setup"}
    specs = " ".join(shlex.quote(spec) for spec in request["specs"])
    code = shell(request["browser"].replace("{specs}", specs), repo, env, log)
    return {**checked, "exit_code": code, "step": "browser"}


# Joining the results (the laptop) -----------------------------------------------------------------------

def suite_report(store, suite_id: str) -> dict:
    """Every task's result, joined, with the verdict (spec FR-59) and the evidence (FR-60)."""
    request = read_json(store, f"{gate_suite_folder(suite_id)}/request.json")
    if request is None:
        raise SuiteRefused(f"there is no gate suite {suite_id} in the bucket.")
    shards = request["shards"]
    tasks = [task_state(store, suite_id, index, shards) for index in range(shards + 1)]
    files = sorted(({**item, "shard": task["shard"]} for task in tasks for item in task.get("files") or []),
                   key=lambda item: item["file"])
    checks = tasks[-1]
    finished = [task["finished_at"] for task in tasks if task["state"] == "reported"]
    return {
        "suite": suite_id, "feature": request["feature"], "branch": request["branch"], "commit": request["head"],
        "merge_base": request["merge_base"], "base_branch": request["base_branch"], "shards": shards,
        "verdict": verdict(tasks), "started_at": request["started_at"], "last_finished_at": max(finished, default=None),
        "wall_minutes": minutes_between(request["started_at"], max(finished, default=None)),
        "tasks": tasks, "files": files, "slowest": sorted(files, key=lambda item: -item["seconds"])[:SLOWEST_SHOWN],
        "gitleaks_range": f"{request['merge_base']}..{request['head']}", "findings": checks.get("findings", []),
        "specs": request["specs"], "notes": notes(tasks, shards), "train": request.get("train"),
    }


def task_state(store, suite_id: str, index: int, shards: int) -> dict:
    """The task's result, or what is known when it has none: whether it started."""
    folder = gate_suite_task_folder(suite_id, index)
    result = read_json(store, f"{folder}/result.json")
    if result is not None:
        return {**result, "state": "reported"}
    part, shard = task_part(index, shards)
    started = read_json(store, f"{folder}/started.json")
    return {"task": index, "part": part, "shard": shard, "shards": shards,
            "state": "started" if started else "not started", "started_at": (started or {}).get("started_at")}


def task_failed(task: dict) -> bool:
    return (task["exit_code"] != 0 or bool(task.get("findings"))
            or any(item["status"] == "failed" for item in task.get("files") or []))


def verdict(tasks: list[dict]) -> str:
    """Spec FR-59: `failed` if anything that reported failed; otherwise `incomplete` if a task has no
    result, or a shard has no file list; `passed` only when every task reported and nothing failed."""
    reported = [task for task in tasks if task["state"] == "reported"]
    if any(task_failed(task) for task in reported):
        return "failed"
    if len(reported) < len(tasks) or any(task["part"] == "unit" and task.get("files") is None for task in reported):
        return "incomplete"
    return "passed"


def notes(tasks: list[dict], shards: int) -> list[str]:
    """What a person needs to know about tasks that did not report, or a job with too few tasks."""
    lines = []
    for task in tasks:
        name = f"task {task['task']} ({describe_part(task['part'], task['shard'], shards)})"
        if task["state"] == "not started":
            lines.append(f"{name}: no result: it has not started")
        elif task["state"] == "started":
            lines.append(f"{name}: no result: it started at {task['started_at']} and has not finished "
                         "(still running, or it timed out or crashed)")
        elif task["part"] == "unit" and task.get("files") is None:
            lines.append(f"{name}: no file list: vitest wrote no report (step {task.get('step')}, exit {task['exit_code']})")
    counts = {task["task_count"] for task in tasks if task["state"] == "reported"}
    if counts and min(counts) < shards + 1:
        lines.append(f"the job ran {min(counts)} tasks, and this suite needs {shards + 1}: set gate_suite_shards "
                     f"in the Terraform to {shards}, as in sdd-cloud.yaml")
    return lines


def minutes_between(start: str, end: str | None) -> float | None:
    if end is None:
        return None
    return round((dt.datetime.fromisoformat(end) - dt.datetime.fromisoformat(start)).total_seconds() / 60, 1)


# The written report -----------------------------------------------------------------------------------

def report_text(report: dict) -> str:
    """The report as Markdown, for the coordinator and the person at the pr gate."""
    files, shards = report["files"], report["shards"]
    failed = [item for item in files if item["status"] == "failed"]
    checks = report["tasks"][-1]
    wall = "not finished" if report["wall_minutes"] is None else f"{report['wall_minutes']} min"
    lines = [
        f"# Gate suite {report['suite']}: {report['verdict'].upper()}", "",
        f"- **Feature:** {report['feature']}, branch `{report['branch']}` at `{report['commit']}` (the commit tested)",
        f"- **Merge base:** `{report['merge_base']}` on `{report['base_branch']}`",
        *train_lines(report),
        f"- **Started:** {report['started_at']}; **last task finished:** {report['last_finished_at'] or 'none yet'}; "
        f"**wall time:** {wall} (NFR-16: {GOAL_MINUTES} min or less)",
        f"- **Unit and integration suite:** {len(files)} files in {shards} shards: {len(files) - len(failed)} passed, "
        f"{len(failed)} failed",
        f"- **gitleaks** over `{report['gitleaks_range']}`: {len(report['findings'])} finding(s)",
        f"- **Browser specs** ({checks_word(checks)}): {', '.join(report['specs'])}",
    ]
    if report["notes"]:
        lines += ["", "## Notes", ""] + [f"- {note}" for note in report["notes"]]
    lines += ["", "## Tasks", "", "| Task | Part | Result | Seconds | Log |", "|---|---|---|---|---|"]
    lines += [f"| {task['task']} | {describe_part(task['part'], task['shard'], shards)} | {task_word(task)} "
              f"| {task.get('seconds', '')} | {task.get('log', '')} |" for task in report["tasks"]]
    if failed:
        lines += ["", "## Failed tests", ""] + [f"- `{item['file']}`: {name}" for item in failed for name in item["failed"]]
    if report["findings"]:
        lines += ["", "## gitleaks findings", ""] + [f"- {item['rule']} in `{item['file']}` ({item['commit'][:12]})"
                                                     for item in report["findings"]]
    lines += ["", f"## Slowest {len(report['slowest'])} files", "", "| File | Seconds | Shard |", "|---|---|---|"]
    lines += [f"| `{item['file']}` | {item['seconds']} | {item['shard']} |" for item in report["slowest"]]
    lines += ["", "## Every file", "", "| File | Result | Seconds | Shard |", "|---|---|---|---|"]
    lines += [f"| `{item['file']}` | {item['status']} | {item['seconds']} | {item['shard']} |" for item in files]
    lines += ["", "Each task's log is in the state bucket, at the path in the Tasks table, and next to this report as "
                  "task-<n>/log.txt once `--report` has brought it back (with a shard's vitest report, task-<n>/report.json)."]
    return "\n".join(lines) + "\n"


def train_lines(report: dict) -> list:
    """For a train car (FR-63): what the commit tested holds besides the feature."""
    train = report.get("train")
    if not train:
        return []
    earlier = train["features"][:train["car"] - 1]
    on_top = f"on top of {', '.join(earlier)}" if earlier else "with the base merged in"
    return [f"- **Merge train:** {train['train']}, car {train['car']} of {len(train['features'])}: {report['feature']} "
            f"{on_top}. Whether it counts for {report['feature']}'s gate: `sdd-cloud train --report {train['train']}`"]


def task_word(task: dict) -> str:
    if task["state"] != "reported":
        return f"no result ({task['state']})"
    return f"exit {task['exit_code']}" + (f" at {task['step']}" if task["exit_code"] and task.get("step") else "")


def checks_word(checks: dict) -> str:
    if checks["state"] != "reported":
        return "no result yet"
    return f"exit {checks['exit_code']}" if checks.get("step") == "browser" else f"not run: {task_word(checks)}"


def latest_suite(store, feature_id: str) -> str:
    """The feature's newest suite. Suite ids start with the time, so the newest sorts last."""
    suites = sorted({key.split("/")[1] for key in store.list(f"gate-suite/{feature_id}-") if key.endswith("/request.json")})
    if not suites:
        raise SuiteRefused(f"there is no gate suite for {feature_id} in the bucket. Start one: sdd-cloud gate-suite {feature_id}")
    return suites[-1]


def show_report(repo: Path, feature_id: str, suite_id: str | None, store) -> str:
    """Join the suite's results, write the report for the coordinator, and say what it found."""
    suite_id = suite_id or latest_suite(store, feature_id)
    report = suite_report(store, suite_id)
    if report["feature"] != feature_id:
        raise SuiteRefused(f"gate suite {suite_id} is for {report['feature']}, not {feature_id}.")
    folder = Path(repo) / ".sdd" / "coordinator" / "gate-suite" / feature_id / suite_id
    folder.mkdir(parents=True, exist_ok=True)
    (folder / "report.json").write_text(json.dumps(report, indent=2))
    (folder / "report.md").write_text(report_text(report))
    fetch_task_files(store, suite_id, report["tasks"], folder)
    failed = [item for item in report["files"] if item["status"] == "failed"]
    lines = [f"gate suite {suite_id}: {report['verdict']} at {report['commit'][:12]} "
             f"({len(report['files'])} files, {len(failed)} failed; {len(report['findings'])} gitleaks finding(s); "
             f"wall time {report['wall_minutes']} min)"]
    lines += [f"  {note}" for note in report["notes"]]
    lines += [f"  slow: {item['file']} {item['seconds']} s" for item in report["slowest"][:5]]
    lines += [f"report: {folder / 'report.md'}", next_step(report)]
    return "\n".join(lines)


def fetch_task_files(store, suite_id: str, tasks: list, folder: Path) -> None:
    """Each task's files that the bucket holds, into task-<n>/ next to the report, so a failure can be read on the
    laptop (FR-60)."""
    for task in tasks:
        stored = gate_suite_task_folder(suite_id, task["task"])
        for name in TASK_FILES:
            key = f"{stored}/{name}"
            if key in store.list(key):
                target = folder / f"task-{task['task']}" / name
                target.parent.mkdir(parents=True, exist_ok=True)
                store.get_file(key, target)


def next_step(report: dict) -> str:
    feature = report["feature"]
    if report.get("train"):
        return f"Next: whether this counts for {feature}'s pr gate: sdd-cloud train --report {report['train']['train']}"
    if report["verdict"] == "passed":
        return f"Next: cite this report at {feature}'s pr gate; it holds for commit {report['commit'][:12]} only."
    if report["verdict"] == "failed":
        return f"Next: read the failed tests and findings in the report; after the fix, sdd-cloud gate-suite {feature}"
    return (f"Next: if the suite started under {GOAL_MINUTES + 5} minutes ago, run this again later; "
            f"otherwise start a new one: sdd-cloud gate-suite {feature}")


def now_text() -> str:
    return dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds")
