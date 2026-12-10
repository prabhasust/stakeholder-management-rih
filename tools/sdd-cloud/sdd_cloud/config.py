"""Read and check sdd-cloud.yaml, the one file of repository settings (spec FR-53, NFR-05).

Everything specific to a repository lives in that file (plan section 3, ADR-SDDC-12). This module
turns it into a CloudConfig, fills in the plan's defaults, and refuses a file it cannot trust with a
message that says what to fix.
"""
from __future__ import annotations

import re
from dataclasses import dataclass
from pathlib import Path

import yaml

REQUIRED_KEYS = ("base_branch", "driver", "manifest", "region", "driver_inputs",
                 "worktree_ignored_keep", "stage_classes")
OPTIONAL_KEYS = ("snapshot_exclude", "timeouts", "slots", "records", "nightly", "coordination",
                 "image_extra_tools", "laptop_only")

# Defaults from plan section 3 (PROPOSAL values the owner accepted under spec Q11).
DEFAULT_TIMEOUTS = {"heavy": "24h", "light": "6h"}
DEFAULT_SLOTS = {"total": 3, "heavy": 2}
DEFAULT_COORDINATION = {"mode": "draft", "features_from": None}

# Spec NFR-05: every resource is in an Australian region.
AUSTRALIAN_REGION_PREFIX = "australia-"

SECONDS_PER_UNIT = {"h": 3600, "m": 60}
DURATION_PATTERN = re.compile(r"^(\d+)([hm])$")


class ConfigError(ValueError):
    """sdd-cloud.yaml is missing, malformed, or breaks a rule. The message says how to fix it."""


@dataclass(frozen=True)
class CloudConfig:
    """The repository settings, checked, with defaults applied."""
    base_branch: str
    driver: str
    manifest: str
    region: str
    driver_inputs: list
    worktree_ignored_keep: list
    heavy_stages: list
    light_stages: list
    snapshot_exclude: list
    timeout_seconds: dict
    slots: dict
    records: list
    nightly: dict | None
    coordination: dict
    image_extra_tools: list
    laptop_only: list


def load_config(path: Path) -> CloudConfig:
    """Read sdd-cloud.yaml at `path` and return it checked. Raises ConfigError on any problem."""
    path = Path(path)
    if not path.is_file():
        raise ConfigError(f"no sdd-cloud.yaml at {path}. Write one from tools/sdd-cloud/docs/plan.md section 3.")
    raw = yaml.safe_load(path.read_text()) or {}
    if not isinstance(raw, dict):
        raise ConfigError(f"{path} must be a set of key: value lines.")
    check_keys(raw)
    check_region(raw["region"])
    heavy, light = read_stage_classes(raw["stage_classes"])
    return CloudConfig(
        base_branch=raw["base_branch"],
        driver=raw["driver"],
        manifest=raw["manifest"],
        region=raw["region"],
        driver_inputs=list(raw["driver_inputs"]),
        worktree_ignored_keep=list(raw["worktree_ignored_keep"]),
        heavy_stages=heavy,
        light_stages=light,
        snapshot_exclude=list(raw.get("snapshot_exclude") or []),
        timeout_seconds=read_timeouts(raw.get("timeouts") or DEFAULT_TIMEOUTS),
        slots={**DEFAULT_SLOTS, **(raw.get("slots") or {})},
        records=list(raw.get("records") or []),
        nightly=raw.get("nightly"),
        coordination={**DEFAULT_COORDINATION, **(raw.get("coordination") or {})},
        image_extra_tools=list(raw.get("image_extra_tools") or []),
        laptop_only=list(raw.get("laptop_only") or []),
    )


def check_keys(raw: dict) -> None:
    """Refuse a missing required key and any key the plan does not define (a misspelling would
    otherwise be ignored silently)."""
    for key in REQUIRED_KEYS:
        if key not in raw:
            raise ConfigError(f"sdd-cloud.yaml is missing the key '{key}'. Add it (plan section 3).")
    for key in raw:
        if key not in REQUIRED_KEYS and key not in OPTIONAL_KEYS:
            raise ConfigError(f"sdd-cloud.yaml has an unknown key '{key}'. Remove it or fix its spelling.")


def check_region(region: str) -> None:
    """Spec NFR-05: refuse a region outside Australia before anything is uploaded or started."""
    if not str(region).startswith(AUSTRALIAN_REGION_PREFIX):
        raise ConfigError(f"region '{region}' is outside Australia. Use an australia-* region (spec NFR-05).")


def read_stage_classes(classes: dict) -> tuple[list, list]:
    """Return the heavy and light stage lists. A stage may be in one class only, because the
    class decides which job (and which size) runs it (ADR-SDDC-06)."""
    heavy = list(classes.get("heavy") or [])
    light = list(classes.get("light") or [])
    for stage in heavy:
        if stage in light:
            raise ConfigError(f"'{stage}' is in both stage_classes.heavy and stage_classes.light. Put it in one.")
    return heavy, light


def read_timeouts(timeouts: dict) -> dict:
    """Turn {'heavy': '24h', 'light': '90m'} into seconds per class."""
    merged = {**DEFAULT_TIMEOUTS, **timeouts}
    return {stage_class: duration_seconds(text) for stage_class, text in merged.items()}


def duration_seconds(text: str) -> int:
    """'24h' -> 86400, '90m' -> 5400. Hours and minutes only, to keep the file easy to read."""
    match = DURATION_PATTERN.match(str(text))
    if not match:
        raise ConfigError(f"timeout '{text}' is not a number followed by h or m (for example 24h or 90m).")
    return int(match.group(1)) * SECONDS_PER_UNIT[match.group(2)]
