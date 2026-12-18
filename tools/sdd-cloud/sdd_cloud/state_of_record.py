"""The driver's state of record in the bucket (phase 6, package P1; spec FR-70; ADR-SDDC-17; tasks T114).

The driver keeps its state in `.sdd/state/`, which is git-ignored and exists only in the laptop's
main checkout. For the cloud to work out `sdd status` without the laptop, the laptop uploads that
state as a snapshot at each `sync-base` (and each `run`, which calls it):

  state/<commit>.tar.gz   the laptop's `.sdd/state/*.json`, named by the base commit it goes with
  state/latest.json       which snapshot is the newest, written only after the snapshot exists

The same states already travel in every run's state archive (`context/`, state_archive.py), so
the snapshot sends nothing new to the bucket. As there, it names no laptop folder or user: each
worktree path is stored relative, and file owners are blanked.
"""
from __future__ import annotations

import json
import tarfile
import tempfile
from pathlib import Path, PurePosixPath

from sdd_cloud.layout import STATE_LATEST_KEY, state_snapshot_key
from sdd_cloud.state_archive import add_json


class SnapshotError(ValueError):
    """The snapshot holds a path it must not, so nothing is unpacked."""


def upload_snapshot(repo: Path, store, commit: str, at: str) -> str:
    """Upload the laptop's driver state for the base `commit`, then name it in state/latest.json.
    Returns the snapshot's key."""
    key = state_snapshot_key(commit)
    with tempfile.TemporaryDirectory() as folder:
        archive = Path(folder) / "state.tar.gz"
        pack_driver_state(Path(repo), archive)
        store.put_file(key, archive)
    store.put_bytes(STATE_LATEST_KEY, json.dumps({"commit": commit, "snapshot": key, "uploaded_at": at}).encode())
    return key


def pack_driver_state(repo: Path, out: Path) -> None:
    """Write every `.sdd/state/*.json` of the driver root `repo` to the gzip tar `out`."""
    with tarfile.open(out, "w:gz") as tar:
        for state_file in sorted((repo / ".sdd" / "state").glob("*.json")):
            state = json.loads(state_file.read_text())
            if "worktree" in state:   # a laptop folder: stored relative, as in a run's state archive
                state["worktree"] = f".sdd/worktrees/{state_file.stem}"
            add_json(tar, f"state/{state_file.name}", state)


def unpack_driver_state(archive: Path, repo: Path) -> None:
    """Restore a snapshot into the driver root `repo`. Every path is checked before anything is
    written. Each worktree path names the folder that feature would have under `repo`, as the
    driver expects an absolute one (state_archive.context_state_for_job does the same)."""
    with tarfile.open(archive) as tar:
        members = tar.getmembers()
        for member in members:
            check_member(member)
        folder = Path(repo) / ".sdd" / "state"
        folder.mkdir(parents=True, exist_ok=True)
        for member in members:
            state = json.loads(tar.extractfile(member).read())
            name = PurePosixPath(member.name).name
            if "worktree" in state:
                state["worktree"] = str(Path(repo) / ".sdd" / "worktrees" / Path(name).stem)
            (folder / name).write_text(json.dumps(state, indent=2))


def check_member(member: tarfile.TarInfo) -> None:
    """Only plain files directly in `state/`, each a .json file: anything else could write outside the
    driver's state folder."""
    path = PurePosixPath(member.name)
    if not member.isfile() or path.is_absolute() or len(path.parts) != 2 or path.parts[0] != "state" \
            or path.suffix != ".json" or ".." in path.parts:
        raise SnapshotError(f"the state snapshot holds '{member.name}', which is not state/<id>.json. "
                            "Nothing was unpacked; upload a fresh one with: sdd-cloud sync-base")
