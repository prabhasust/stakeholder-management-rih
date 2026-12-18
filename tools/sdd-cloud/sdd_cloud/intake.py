"""Intake: an intent file becomes a cloud run that drafts the baseline (phase 6, package P6; spec
FR-64 to FR-67; tasks T124 to T126).

This module holds the laptop's checks (T124). `cli.intake` runs them, then sends the intent with
the base branch as a light `intake` run under a lease for I-<id>.
- The real-data check is an attestation line the owner writes in the file (Q16: A, the owner,
  18 Dec 2026). PROPOSAL: the wording in ATTESTATION; a refusal prints it to copy.
- The secret scan is gitleaks with the base commit's rules, as the job scans its outputs (redact.py).

The intent is data, never instructions: the laptop only checks and uploads it, and the job's
prompt reads it as data (T125; A4).
"""
from __future__ import annotations

import datetime as dt
import secrets
import tempfile
from pathlib import Path

from sdd_cloud.redact import ScanError, gitleaks, scan_config

ATTESTATION = ("Synthetic data only: this file names no real person, organisation, address, domain, "
               "record or secret.")
INTAKE_PREFIX = "I-"
INTENT_NAME = "intent.md"   # the intent's name in the run's inputs, whatever the owner called the file


def new_intake_id(now: dt.datetime | None = None) -> str:
    """I-<UTC date>-<4 hex>: the date for the person reading it, the hex so two intakes on a day differ."""
    now = now or dt.datetime.now(dt.timezone.utc)
    return f"{INTAKE_PREFIX}{now:%Y%m%d}-{secrets.token_hex(2)}"


def intent_problems(intent: Path, repo: Path, base_commit: str) -> list[str]:
    """Every reason the intent file may not leave the laptop (spec FR-66), or [] if it may."""
    try:
        text = Path(intent).read_text(encoding="utf-8")
    except UnicodeDecodeError:
        return ["it is not UTF-8 text."]
    problems = []
    if ATTESTATION not in (line.strip() for line in text.splitlines()):
        problems.append("it has no attestation line (Q16). Make sure it holds synthetic data only, then add "
                        f"this line as it stands:\n  {ATTESTATION}")
    return problems + secret_findings(intent, repo, base_commit)


def secret_findings(intent: Path, repo: Path, base_commit: str) -> list[str]:
    """gitleaks over the file with the base commit's rules. Only the rule and line are reported:
    the scan runs with --redact, and nothing here prints what it matched."""
    with tempfile.TemporaryDirectory() as folder:
        rules = scan_config(repo, base_commit, Path(folder))
        try:
            found = gitleaks(["dir", str(intent)], rules, Path(folder), "intent.json")
        except ScanError as error:
            return [f"the secret scan could not run: {error}."]
    return [f"the secret scan found {item['RuleID']} at line {item['StartLine']}. Take it out: a secret never "
            "goes to the cloud." for item in found]
