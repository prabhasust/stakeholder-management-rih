"""The owner's rule changes for phase 7's wave approvals (spec FR-84; plan 20.2, P11; tasks T146).

Two approvals per wave (FR-83 to FR-93) go against six human-owned rules as they stand: constitution
Article 2.1, AGENTS.md's G5 rule, A1 rule 8, guardrail GR-O1, the authority matrix's Git and
delivery row, and the context manifest, which loads no design inputs. This session cannot edit them,
so the change is one patch for the owner to apply (docs/proposals/phase7-rule-changes.patch).

These tests check that the patch applies to this branch (or is already in it), that it touches
those six files only, and that, applied to a copy, every exception it adds still keeps merging into
the base or `main`, and releasing, a person's act.
"""
import shutil
import subprocess
from pathlib import Path

import pytest
from conftest import MODULE_DIR
from driver import REPO_ROOT

PATCH = MODULE_DIR / "docs" / "proposals" / "phase7-rule-changes.patch"
CONSTITUTION = ".specify/memory/constitution.md"
AGENTS = "AGENTS.md"
A1 = "governance/prompts/A1-system-baseline.md"
GUARDRAILS = "governance/harness/guardrails.md"
AUTHORITY = "governance/agentic/agent-authority-matrix.md"
CONTEXT = "governance/harness/context-manifest.yaml"
FILES = [CONSTITUTION, AGENTS, A1, GUARDRAILS, AUTHORITY, CONTEXT]


def patch_applies(*options: str, folder: Path = REPO_ROOT) -> bool:
    return subprocess.run(["git", "apply", "--check", *options, str(PATCH)], cwd=folder,
                          capture_output=True).returncode == 0


@pytest.fixture(scope="module")
def patched(tmp_path_factory) -> Path:
    """A copy of the six files as they are once the patch is applied."""
    folder = tmp_path_factory.mktemp("rules")
    for name in FILES:
        (folder / name).parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(REPO_ROOT / name, folder / name)
    if not patch_applies("--reverse", folder=folder):
        subprocess.run(["git", "apply", str(PATCH)], cwd=folder, check=True, capture_output=True)
    return folder


def test_t146_the_patch_applies_to_this_branch_or_is_already_in_it():
    assert patch_applies() or patch_applies("--reverse")


def test_t146_the_patch_touches_the_six_rule_files_only():
    touched = {line[6:].strip() for line in PATCH.read_text(encoding="utf-8").splitlines()
               if line.startswith("+++ b/")}
    assert touched == set(FILES)


def test_t146_article_2_1_keeps_the_base_main_and_releases_a_persons(patched):
    text = (patched / CONSTITUTION).read_text(encoding="utf-8")
    assert "Agents never approve, merge, release or change" in text
    assert "Merging into the base branch or `main`, and every release, stay a person's act" in text
    assert "**Version:** 2.0.0" in text
    assert "| 2.0.0 | 2026-12-19 |" in text


def test_t146_agents_md_g5_covers_every_merge_into_the_base_or_main(patched):
    text = (patched / AGENTS).read_text(encoding="utf-8")
    assert "Every merge into the base branch or `main` needs a human code-owner review (G5)." in text
    assert "Every merge needs a human code-owner review (G5).\n" not in text


def test_t146_a1_guardrails_and_authority_name_the_same_exception(patched):
    a1 = (patched / A1).read_text(encoding="utf-8")
    guardrails = (patched / GUARDRAILS).read_text(encoding="utf-8")
    authority = (patched / AUTHORITY).read_text(encoding="utf-8")
    for text in (a1, guardrails, authority):
        assert "Article 2.1" in text and "`sdd/*`" in text
        assert "version: 2.8.0" in text
    assert "8. Never approve, merge, tag a release, change branch rules, or mark a gate passed." in a1
    assert "Merge into the base or `main`" in authority


def test_t146_screen_stages_may_load_the_design_inputs(patched):
    import yaml
    manifest = yaml.safe_load((patched / CONTEXT).read_text(encoding="utf-8"))
    assert manifest["version"] == "2.8.0"
    for stage in ("plan", "implement", "converge"):
        assert "design/**" in manifest["stages"][stage]
    assert "design/**" not in manifest["stages"]["specify"]
