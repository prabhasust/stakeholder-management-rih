"""The wave merge: a feature approved at its pr gate goes into its wave's branch (phase 7, package P16;
spec FR-88; plan section 20, P16; tasks T160).

After a pr approval under wave approvals, the coordinator queues a `wave-merge` run with the approved
state, as it queues any next stage (actions.wave_merge_choice). A step job runs it here, in order:
1. it rebuilds the wave's newest base from the bucket, and lays the feature over it: its branch, its
   worktree and its own driver state, never the other features' context, which the wave's newer
   state holds;
2. it finishes the feature if its pr gate is approved but the workflow's last step has not run, as
   `land` does with `sdd advance`;
3. with merge-step settings, it brings the wave into the feature's branch with the merge step
   (FR-61), which renumbers what collides and writes the seed records (`sdd seed-record`), as on
   the laptop;
4. it merges the feature into the wave branch with `sdd merge`, replanning deferred
   (SDD_DEFER_REPLAN=1, driver change DR1), so R-F-NNN is ready for the cloud;
5. it uploads the new wave base and its driver state, but only if the wave has not moved since step
   1. If another merge saved the wave first, it starts again from the newest wave, up to MERGE_TRIES
   times.
The base and `main` are never touched. Anything that stops the merge raises WaveMergeStopped with
what the driver or the merge step said.
"""
from __future__ import annotations

import json
import shutil
import subprocess
import sys
from pathlib import Path

from sdd_cloud.config import ConfigError, load_config
from sdd_cloud.gitops import fetch_from_bundle, run_git
from sdd_cloud.layout import feature_branch
from sdd_cloud.merge_step import MergeStepStopped, merge_into
from sdd_cloud.state_archive import TO_LAPTOP, FeatureState, unpack_state
from sdd_cloud.waves import read_wave_and_generation, rebuild_wave_base, save_wave_base

MERGE_TRIES = 3   # PROPOSAL: merges into one wave rarely overlap; three tries is plenty
PACKAGE_INSTALL = ("npm", "ci", "--no-audit", "--no-fund")   # as the step job installs them (job/entrypoint.py)


class WaveMergeStopped(RuntimeError):
    """The wave merge cannot go on. The message says why, in the driver's or the merge step's words."""


def merge_into_wave(store, inputs: dict, downloads: Path, work: Path, environ: dict, at: str, driver_for) -> str:
    """Steps 1 to 5 for the run whose inputs are in `downloads`. `environ` is the job's environment
    (with the run's one credential, which `sdd advance` needs); `driver_for(repo)` is the driver to
    run in the rebuilt repository. Returns the report; raises WaveMergeStopped."""
    wave = inputs["base_branch"].removeprefix("sdd/")
    for attempt in range(1, MERGE_TRIES + 1):
        found = read_wave_and_generation(store, wave)
        if found is None:
            raise WaveMergeStopped(f"the bucket has no base for wave {wave}: its start approval is missing")
        record, generation = found
        repo = rebuild_wave_base(store, Path(work) / f"wave-merge-{attempt}", wave, record)
        lay_feature(repo, inputs, downloads)
        env = merge_environment(repo, inputs, environ)
        said = finish_and_merge(repo, inputs, env, driver_for(repo))
        saved = save_wave_base(repo, store, wave, at, generation)
        if saved is not None:
            return "\n".join([*said, f"{inputs['feature']}: merged into {inputs['base_branch']} at "
                                      f"{saved['commit'][:12]}; the new wave base is in the bucket."])
    raise WaveMergeStopped(f"another merge moved wave {wave} during each of {MERGE_TRIES} tries; queue it again")


def lay_feature(repo: Path, inputs: dict, downloads: Path) -> None:
    """The feature's branch from the run's bundle, its worktree, and its own driver state."""
    feature = FeatureState(repo, inputs["feature"], inputs["settings"]["worktree_ignored_keep"])
    branch = feature_branch(inputs["feature"])
    fetch_from_bundle(repo, Path(downloads) / "repo.bundle", branch, f"refs/heads/{branch}")
    if feature.worktree.exists():   # the wave's snapshot unpacked the feature's run state there; the archive brings it again
        shutil.rmtree(feature.worktree)
    run_git(repo, "worktree", "add", "-q", str(feature.worktree), branch)
    unpack_state(Path(downloads) / "state.tar.gz", feature, TO_LAPTOP)   # TO_LAPTOP: no other feature's older state
    use_run_identity(repo, inputs)


def use_run_identity(repo: Path, inputs: dict) -> None:
    """The run's git identity in the repository's own settings, which its worktrees share. The merge step
    commits in this process, and the job's image has no identity of its own."""
    name, email = inputs["git_identity"]
    run_git(repo, "config", "user.name", name)
    run_git(repo, "config", "user.email", email)


def merge_environment(repo: Path, inputs: dict, environ: dict) -> dict:
    """The driver's environment: the job's, in this repository, with replanning deferred (DR1)."""
    name, email = inputs["git_identity"]
    return {**environ, "SDD_CLOUD_JOB": "1", "SDD_HOME": str(repo), "SDD_DEFER_REPLAN": "1",
            "SDD_MANIFEST": str(repo / inputs["settings"]["manifest"]),
            "GIT_AUTHOR_NAME": name, "GIT_AUTHOR_EMAIL": email, "GIT_COMMITTER_NAME": name, "GIT_COMMITTER_EMAIL": email}


def finish_and_merge(repo: Path, inputs: dict, env: dict, driver: Path) -> list[str]:
    """Steps 2 to 4 in the rebuilt repository, which is checked out on the wave branch."""
    feature_id = inputs["feature"]
    said = []
    if driver_status(repo, env, driver, feature_id) == ("approved", "pr"):
        said.append(run_driver(repo, env, driver, "advance", feature_id))
    config = repository_settings(repo)
    if config is not None and config.merge_step:
        worktree = FeatureState(repo, feature_id, inputs["settings"]["worktree_ignored_keep"]).worktree
        install_packages(worktree, env, config)
        try:
            said.append(merge_into(repo, worktree, feature_id, feature_branch(feature_id), inputs["base_branch"], config))
        except MergeStepStopped as stopped:
            raise WaveMergeStopped(f"the merge step stopped:\n{stopped}") from None
    said.append(run_driver(repo, env, driver, "merge", feature_id))
    return [line for line in said if line]


def driver_status(repo: Path, env: dict, driver: Path, run_for: str) -> tuple[str, str]:
    rows = json.loads(run_driver(repo, env, driver, "status", "--json"))
    return next(((row["status"], row["detail"]) for row in rows if row["id"] == run_for), ("", ""))


def run_driver(repo: Path, env: dict, driver: Path, *args: str) -> str:
    done = subprocess.run([sys.executable, str(driver), *args], cwd=repo, env=env, capture_output=True, text=True)
    if done.returncode != 0:
        raise WaveMergeStopped(f"sdd {' '.join(args)} failed:\n{(done.stdout + done.stderr).strip()}")
    return done.stdout.strip()


def repository_settings(repo: Path):
    """sdd-cloud.yaml at the wave's commit, for the merge step's settings; None without one."""
    try:
        return load_config(repo / "sdd-cloud.yaml") if (repo / "sdd-cloud.yaml").is_file() else None
    except ConfigError as error:
        raise WaveMergeStopped(f"sdd-cloud.yaml at the wave's commit does not load: {error}") from None


def install_packages(worktree: Path, env: dict, config) -> None:
    """The merge step's `regenerate` command runs the product's own scripts, which need its packages;
    they never travel (T036 finding 4)."""
    if not config.merge_step.get("regenerate") or not (worktree / "package-lock.json").is_file():
        return
    done = subprocess.run(PACKAGE_INSTALL, cwd=worktree, env=env, capture_output=True, text=True)
    if done.returncode != 0:
        raise WaveMergeStopped(f"npm ci exited {done.returncode} before the merge step's regeneration")
