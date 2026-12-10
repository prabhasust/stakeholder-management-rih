"""Releasing a quarantined result after a person has checked its findings (phase 2 finding 2; the
coordinator's overnight retrospective of 11 Dec 2026, item 4).

A `secret-found` result keeps the stage's outputs in quarantine. Before this command, a false positive
had two ways out, both poor: `lease break` dropped the stage's work, and fetching the bundle by hand
failed with "couldn't find remote ref HEAD", because the bundle holds only the feature branch.
`sdd-cloud release-quarantine F-NNN --reason "..."` asks a person first, brings the outputs back as
`pull` does, and records who released them and why.
"""
import json

import pytest
from driver import DRIVER, FEATURE_ID
from gitrepo import git
from test_redact import stage_writes, synthetic_credential
from test_retry import queued_run
from test_round_trip import CONFIG, run_job

from sdd_cloud.cli import CliRefusal, pull, release_quarantine
from sdd_cloud.lease import read_lease

NOTES = "specs/001-probe-feature/notes.md"
PERSON = "Test Owner <owner@example.invalid>"
REASON = "a synthetic test value, checked by hand: not a secret"


def quarantined_run(tmp_path):
    """A run whose stage wrote the job's own synthetic credential into a file, so the job's scan
    held its outputs in quarantine. Stands for a finding a person has judged harmless."""
    home, store, run_id = queued_run(tmp_path)
    value = synthetic_credential()
    job = run_job(tmp_path, tmp_path / "bucket", run_id, ANTHROPIC_API_KEY=value,
                  SDD_STUB_EXTRA_FILES=stage_writes(tmp_path, {NOTES: f"{value}\n"}))
    assert job.returncode == 0, job.stdout + job.stderr
    return home, store, run_id


def laptop_trail(home):
    lines = []
    for trail in (home / ".sdd" / "audit.d").glob("*.jsonl"):
        lines += [json.loads(line) for line in trail.read_text().splitlines() if line.strip()]
    return lines


def test_a_person_releases_a_quarantined_result_and_the_stage_comes_back(tmp_path):
    home, store, run_id = quarantined_run(tmp_path)
    asked = []

    report = release_quarantine(home, FEATURE_ID, CONFIG, store, DRIVER,
                                confirm=lambda question: asked.append(question) or True, who=PERSON, reason=REASON)

    assert "claude-credential" in asked[0] and NOTES in asked[0]   # the person sees each finding first
    worktree = home / ".sdd" / "worktrees" / FEATURE_ID
    assert (worktree / NOTES).exists()   # the stage's work came back
    assert git(worktree, "rev-parse", "HEAD") == git(home, "rev-parse", f"refs/remotes/cloud/{FEATURE_ID}")
    assert read_lease(store, FEATURE_ID) is None
    assert not (home / ".sdd" / "cloud" / "leases" / f"{FEATURE_ID}.json").exists()
    released = [event for event in laptop_trail(home) if event["event"] == "quarantine_released"]
    assert released and released[0]["by"] == PERSON and released[0]["reason"] == REASON
    assert released[0]["run_id"] == run_id
    assert "released from quarantine" in report


def test_an_answer_that_is_not_yes_changes_nothing(tmp_path):
    home, store, run_id = quarantined_run(tmp_path)

    report = release_quarantine(home, FEATURE_ID, CONFIG, store, DRIVER, confirm=lambda question: False,
                                who=PERSON, reason=REASON)

    assert "still held" in report
    assert read_lease(store, FEATURE_ID).data["state"] == "held"
    assert not (home / ".sdd" / "worktrees" / FEATURE_ID / NOTES).exists()
    assert not [event for event in laptop_trail(home) if event["event"] == "quarantine_released"]


def test_a_release_needs_a_reason(tmp_path):
    home, store, _ = quarantined_run(tmp_path)

    with pytest.raises(CliRefusal, match="--reason"):
        release_quarantine(home, FEATURE_ID, CONFIG, store, DRIVER, confirm=lambda question: True,
                           who=PERSON, reason="  ")


def test_a_result_that_is_not_in_quarantine_is_pulled_instead(tmp_path):
    home, store, run_id = queued_run(tmp_path)
    assert run_job(tmp_path, tmp_path / "bucket", run_id).returncode == 0

    with pytest.raises(CliRefusal, match="sdd-cloud pull"):
        release_quarantine(home, FEATURE_ID, CONFIG, store, DRIVER, confirm=lambda question: True,
                           who=PERSON, reason=REASON)
    assert "awaiting" in pull(home, FEATURE_ID, CONFIG, store, DRIVER)
