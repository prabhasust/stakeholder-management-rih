"""Who is running sdd-cloud: a person at a terminal, or an agent in a Claude Code session (spec
FR-47, FR-48; plan section 7.2, "Spoofing"; tasks T031, T032).

Claude Code sets CLAUDECODE=1 in the shells it starts (implementation-notes.md T031). In such a
session `decide` is allowed only to the coordinator, within the product owner's written delegation
DLG-001, and `records` not at all: records and decisions in the owner's name come from the owner.
"""
from __future__ import annotations

import importlib.util
from pathlib import Path

import yaml

AGENT_SESSION_VARIABLE = "CLAUDECODE"
COORDINATOR = "claude-coordinator"

# Gates DLG-001 does not delegate. Its not_delegated list starts "Constitution amendments".
NOT_DELEGATED_GATES = ("constitution",)


def in_agent_session(environ) -> bool:
    return environ.get(AGENT_SESSION_VARIABLE) == "1"


def delegation_refusal(repo: Path, driver: Path, feature_id: str, gate: str, by: str | None) -> str | None:
    """Why `decide` may not record this decision from an agent session, or None if DLG-001 allows
    it. The login and expiry rule is the driver's own (sdd_governed.delegated_agent)."""
    if by != COORDINATOR:
        return (f"in a Claude Code session, decide accepts only --by {COORDINATOR}, within DLG-001. "
                "The owner decides from their own terminal.")
    governed = load_sdd_governed(driver)
    delegation = Path(repo) / governed.DELEGATION
    if not delegation.is_file():
        return f"there is no DLG-001 ({governed.DELEGATION}), so no decision is delegated to {COORDINATOR}."
    if not governed.delegated_agent(by, Path(repo)):
        return f"DLG-001 does not name {by}, or it has expired. The owner decides."
    if feature_id not in (yaml.safe_load(delegation.read_text()).get("features_named") or []):
        return f"DLG-001 does not name {feature_id}. The owner decides."
    if gate in NOT_DELEGATED_GATES:
        return f"DLG-001 does not delegate the {gate} gate. The owner decides."
    return None


def load_sdd_governed(driver: Path):
    """The driver's sdd_governed module, from beside the driver, so both read DLG-001 the same way."""
    spec = importlib.util.spec_from_file_location("sdd_governed", Path(driver).parent / "sdd_governed.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module
