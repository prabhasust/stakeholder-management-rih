#!/usr/bin/env python3
"""The job's command: run one driver action for one feature from the inputs in the bucket, then
put the results back (plan section 6; spec FR-13 to FR-19, FR-27, FR-30).

Phase 1 has steps 1 to 5, 8, 11 and 13 to 15 of plan section 6. It exits 0 whenever the stage
ran, whatever the stage's answer, and 1 only for an infrastructure fault, so Cloud Run's single
retry is used only for those (FR-30).
"""
from __future__ import annotations

import datetime as dt
import json
import os
import platform
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))   # tools/sdd-cloud, for sdd_cloud

from sdd_cloud.backends import open_store                                          # noqa: E402
from sdd_cloud.backends.base import AlreadyExists                                  # noqa: E402
from sdd_cloud.claude_settings import (RepositorySettingsIgnored, check_repository_settings_apply,  # noqa: E402
                                       trust_repository)
from sdd_cloud.credentials import keep_only, mode_in                               # noqa: E402
from sdd_cloud.gitops import commit_wip, create_bundle, run_git, tree_hash         # noqa: E402
from sdd_cloud.layout import attempt_folder, feature_branch, input_folder, result_key  # noqa: E402
from sdd_cloud.lease import move_lease, read_lease                                 # noqa: E402
from sdd_cloud.manifest import download_with_manifest, sha256_file, upload_with_manifest  # noqa: E402
from sdd_cloud.state_archive import TO_JOB, TO_LAPTOP, FeatureState, pack_state, unpack_state  # noqa: E402

# Where the image keeps its pinned copy of the SDD package (spec FR-02).
DEFAULT_PACKAGE_DIR = "/opt/sdd-cloud/sdd-package"


class InfrastructureError(Exception):
    """The job could not run the stage at all. Cloud Run may retry the task once."""


def main() -> int:
    run_id, feature_id = os.environ["SDD_RUN_ID"], os.environ["SDD_FEATURE"]
    execution = os.environ.get("CLOUD_RUN_EXECUTION", "local")
    attempt = int(os.environ.get("CLOUD_RUN_TASK_ATTEMPT", "0")) + 1   # Cloud Run counts retries from 0
    work = Path(os.environ.get("SDD_CLOUD_WORK", "/work"))
    store = open_store()
    try:
        lease = start_lease(store, feature_id, run_id, execution, attempt)
        inputs = download_with_manifest(store, input_folder(feature_id, run_id), work / "inputs")
        repo = restore(inputs, work / "inputs", work / "repo")
        env = job_environment(repo, inputs, execution)
        deny_laptop_only_scripts(inputs["settings"]["laptop_only"])
        apply_repository_settings(repo, env)
        driver = run_stage(repo, inputs, env)
        finish(store, lease, repo, inputs, env, driver, execution, attempt)
    except InfrastructureError as error:
        print(f"sdd-cloud job: infrastructure-error: {error}", file=sys.stderr)
        return 1
    return 0


def start_lease(store, feature_id: str, run_id: str, execution: str, attempt: int):
    """Step 2: take the feature from `queued` to `running`, or carry on a retried attempt."""
    lease = read_lease(store, feature_id)
    if lease is None or lease.data["run_id"] != run_id:
        raise InfrastructureError(f"the lease for {feature_id} does not name run {run_id}")
    if lease.data["state"] == "queued":
        return move_lease(store, lease, "running", execution=execution, attempt=attempt)
    if lease.data["state"] == "running":
        return lease   # attempt 2 after a crash: the lease already says running
    raise InfrastructureError(f"the lease for {feature_id} is {lease.data['state']}, not queued or running")


def restore(inputs: dict, downloads: Path, repo: Path) -> Path:
    """Step 4: the repository on its base branch, the feature's worktree on its branch, and the
    driver state, with the worktree's tree checked against the laptop's."""
    run_git(downloads, "clone", "-q", "--branch", inputs["base_branch"], str(downloads / "repo.bundle"), str(repo))
    feature = FeatureState(repo, inputs["feature"], inputs["settings"]["worktree_ignored_keep"])
    if inputs["feature_head"]:
        branch = feature_branch(inputs["feature"])
        run_git(repo, "worktree", "add", "-q", "-b", branch, str(feature.worktree), f"origin/{branch}")
    unpack_state(downloads / "state.tar.gz", feature, TO_JOB)
    if inputs["feature_head"]:
        restored = tree_hash(feature.worktree, inputs["settings"]["snapshot_exclude"])
        if restored != inputs["tree_hash"]:
            raise InfrastructureError(f"restored tree {restored} differs from the laptop's {inputs['tree_hash']}")
    return repo


def job_environment(repo: Path, inputs: dict, execution: str) -> dict:
    """Step 5: the environment the driver runs in."""
    env = keep_only(dict(os.environ), mode_in(os.environ))   # one credential only (plan section 7.3)
    env.pop("SRIH_BROWSER_CHANNEL", None)   # the tests then use Playwright's Chromium (spec Q14)
    name, email = inputs["git_identity"]
    env.update(
        SDD_CLOUD_JOB="1", SDD_HOME=str(repo), SDD_MANIFEST=str(repo / inputs["settings"]["manifest"]),
        SDD_AUDIT_FILE=f".sdd/audit.d/{execution}.jsonl", SDD_RUN_ENVIRONMENT=run_environment(execution),
        DISABLE_UPDATES="1", CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC="1",
        GIT_AUTHOR_NAME=name, GIT_AUTHOR_EMAIL=email, GIT_COMMITTER_NAME=name, GIT_COMMITTER_EMAIL=email,
    )
    return env


def run_environment(execution: str) -> str:
    """Where the stage ran and with which browser and font, for the pack (adapter A6; FR-57)."""
    playwright = os.environ.get("SDD_PIN_PLAYWRIGHT", "version not recorded")
    font = "not checked"
    if shutil.which("fc-match"):
        font = subprocess.run(["fc-match", "sans-serif"], capture_output=True, text=True).stdout.strip()
    return f"cloud job {execution}; {platform.system()}; browser: Playwright Chromium (Playwright {playwright}); sans-serif: {font}"


def deny_laptop_only_scripts(patterns: list) -> None:
    """Step 5, spec FR-58: refuse the laptop-only scripts to the agent, in the job user's own Claude
    Code settings. Never in the repository's .claude/settings.json, and not through an environment
    variable, which the driver's agent.env could override."""
    settings_file = Path.home() / ".claude" / "settings.json"
    settings = json.loads(settings_file.read_text()) if settings_file.exists() else {}
    deny = settings.setdefault("permissions", {}).setdefault("deny", [])
    for pattern in patterns:
        rule = f"Bash(npm run {pattern})"
        if rule not in deny:
            deny.append(rule)
    settings_file.parent.mkdir(parents=True, exist_ok=True)
    settings_file.write_text(json.dumps(settings, indent=2))


def apply_repository_settings(repo: Path, env: dict) -> None:
    """Step 5, spec FR-05: trust the restored repository as the laptop trusts its main checkout, so
    the repository's own .claude/settings.json applies; then check before the stage starts."""
    trust_repository(Path.home(), repo)   # the same home as deny_laptop_only_scripts
    try:
        check_repository_settings_apply(repo, env)
    except RepositorySettingsIgnored as error:
        raise InfrastructureError(str(error))


def driver_path(repo: Path, inputs: dict) -> Path:
    """The driver from the restored commit, or the image's pinned copy for a repository that has
    none (spec FR-02). The outcome records which one ran."""
    own = repo / inputs["settings"]["driver"]
    if own.exists():
        return own
    return Path(os.environ.get("SDD_PACKAGE_DIR", DEFAULT_PACKAGE_DIR)) / "tools" / "sdd.py"


def run_stage(repo: Path, inputs: dict, env: dict) -> Path:
    """Step 8: one driver action. Its own log goes to .sdd/logs/<F-NNN>.log as on the laptop."""
    driver = driver_path(repo, inputs)
    done = subprocess.run([sys.executable, str(driver), inputs["action"], inputs["feature"]], cwd=repo, env=env,
                          capture_output=True, text=True)
    print(done.stdout, end="")
    print(done.stderr, end="", file=sys.stderr)
    return driver


def finish(store, lease, repo: Path, inputs: dict, env: dict, driver: Path, execution: str, attempt: int) -> None:
    """Steps 11, 13 and 14: commit the stage's work, upload the outputs, write the result once, and
    leave the lease `held` for `pull`."""
    feature_id, run_id = inputs["feature"], inputs["run_id"]
    feature = FeatureState(repo, feature_id, inputs["settings"]["worktree_ignored_keep"])
    status = stage_status(repo, env, driver, feature_id)
    answer = f"{status['status']} {status['detail']}".strip()
    commit_wip(feature.worktree, f"wip({feature_id}): cloud {inputs['stage']} {execution} ({answer})",
               inputs["settings"]["snapshot_exclude"], identity=tuple(inputs["git_identity"]))

    with tempfile.TemporaryDirectory() as folder:
        folder = Path(folder)
        files = {"repo.bundle": folder / "repo.bundle", "state.tar.gz": folder / "state.tar.gz",
                 "log.txt": folder / "log.txt", "audit.jsonl": folder / "audit.jsonl"}
        create_bundle(repo, files["repo.bundle"], [feature_branch(feature_id)])
        pack_state(feature, files["state.tar.gz"], TO_LAPTOP)
        copy_or_empty(repo / ".sdd" / "logs" / f"{feature_id}.log", files["log.txt"])
        copy_or_empty(repo / env["SDD_AUDIT_FILE"], files["audit.jsonl"])
        upload_with_manifest(store, attempt_folder(feature_id, run_id, attempt), files, {
            "run_id": run_id, "feature": feature_id, "execution": execution, "attempt": attempt,
            "action": inputs["action"], "stage": inputs["stage"], "status": status["status"],
            "detail": status["detail"], "feature_head": run_git(feature.worktree, "rev-parse", "HEAD"),
            "tree_hash": tree_hash(feature.worktree, inputs["settings"]["snapshot_exclude"]),
            "driver": str(driver), "driver_sha256": sha256_file(driver),
            "run_environment": env["SDD_RUN_ENVIRONMENT"],
            "finished_at": dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"),
        })

    result = json.dumps({"attempt": attempt, "execution": execution}).encode()
    try:
        store.create(result_key(feature_id, run_id), result)
    except AlreadyExists:
        raise InfrastructureError(f"run {run_id} already has a result; this attempt's outputs are kept apart") from None
    move_lease(store, lease, "held", execution=execution, attempt=attempt)
    print(f"sdd-cloud job: {feature_id} {answer} (run {run_id}, attempt {attempt})")


def stage_status(repo: Path, env: dict, driver: Path, feature_id: str) -> dict:
    """The feature's row of `sdd status --json` after the stage."""
    done = subprocess.run([sys.executable, str(driver), "status", "--json"], cwd=repo, env=env,
                          capture_output=True, text=True, check=True)
    return next(row for row in json.loads(done.stdout) if row["id"] == feature_id)


def copy_or_empty(source: Path, target: Path) -> None:
    target.write_bytes(source.read_bytes() if source.exists() else b"")


if __name__ == "__main__":
    sys.exit(main())
