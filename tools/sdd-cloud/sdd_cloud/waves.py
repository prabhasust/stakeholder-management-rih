"""Two approvals per wave: the wave's own branch and base in the bucket (phase 7, package P14; spec
FR-83; plan D24; tasks T156). Later tasks add to it: the end pack (T159, T162), the wave merge (T160)
and the approval commands (T169 to T171).

Under wave approvals, each wave is built on its own branch, sdd/W<n>, which the owner's start
approval makes from the base. The bucket keeps that branch's newest commit, with the driver state
that goes with it, as it keeps the repository's base (ADR-SDDC-17):
- `waves/W<n>/base/<commit>.bundle`: the wave branch;
- `waves/W<n>/state/<commit>.tar.gz`: the driver state at that commit;
- `waves/W<n>/latest.json`: the newest commit, its two files and the wave's approvals. It is
  written last, so it never names a file that is not there yet.
The starter sends a wave's features with this base, so each branches from the wave and merges back
into it, never into the base. The bucket's copy is what the jobs work from; pushes to GitHub are
copies for the owner to follow (D24).
"""
from __future__ import annotations

import dataclasses
import json
import tempfile
from pathlib import Path

from sdd_cloud.gitops import create_bundle, run_git
from sdd_cloud.layout import wave_bundle_key, wave_latest_key, wave_state_key
from sdd_cloud.state_of_record import pack_driver_state, unpack_driver_state


def wave_branch(wave: str) -> str:
    """The wave's own branch (FR-83)."""
    return f"sdd/{wave}"


def save_wave_base(repo: Path, store, wave: str, at: str) -> dict:
    """Upload the newest commit of the wave branch in `repo`, and the driver state that goes with it,
    then name them in the wave's latest.json, last. The approvals already recorded are kept.
    Returns the new record."""
    branch = wave_branch(wave)
    commit = run_git(Path(repo), "rev-parse", branch)
    with tempfile.TemporaryDirectory() as folder:
        bundle, state = Path(folder) / "wave.bundle", Path(folder) / "state.tar.gz"
        create_bundle(Path(repo), bundle, [branch])
        pack_driver_state(Path(repo), state)
        store.put_file(wave_bundle_key(wave, commit), bundle)
        store.put_file(wave_state_key(wave, commit), state)
    earlier = read_wave(store, wave) or {}
    record = {"wave": wave, "branch": branch, "commit": commit, "bundle": wave_bundle_key(wave, commit),
              "state": wave_state_key(wave, commit), "saved_at": at, "approvals": earlier.get("approvals", {})}
    store.put_bytes(wave_latest_key(wave), json.dumps(record, indent=2).encode())
    return record


def read_wave(store, wave: str) -> dict | None:
    """The wave's newest record, or None before its start approval."""
    if not store.list(wave_latest_key(wave)):
        return None
    return json.loads(store.read(wave_latest_key(wave))[0])


def started_waves(store) -> list[str]:
    """Every wave with a base in the bucket, in order."""
    return sorted(key.split("/")[1] for key in store.list("waves/") if key.endswith("/latest.json"))


def rebuild_wave_base(store, work: Path, wave: str) -> Path:
    """The wave branch's newest commit, checked out on its branch with its driver state unpacked into
    it, in `work`. Returns the checkout."""
    record = read_wave(store, wave)
    work = Path(work)
    work.mkdir(parents=True, exist_ok=True)
    bundle, repo = work / "wave.bundle", work / "wave"
    store.get_file(record["bundle"], bundle)
    run_git(work, "clone", "-q", "--branch", record["branch"], str(bundle), str(repo))
    store.get_file(record["state"], work / "state.tar.gz")
    unpack_driver_state(work / "state.tar.gz", repo)
    return repo


def config_for_wave(config, wave: str):
    """The settings a wave's feature is sent with: the wave branch as its base (FR-83). The job then
    starts the feature from that branch, and the driver merges it back there, as features.yml names
    no base branch of its own (plan section 20.3)."""
    return dataclasses.replace(config, base_branch=wave_branch(wave))


def wave_records(store) -> list[dict]:
    """Every started wave's newest record, for `sdd-cloud status`."""
    return [read_wave(store, wave) for wave in started_waves(store)]


def wave_line(record: dict) -> str:
    """A wave in `sdd-cloud status`: its branch, its newest commit and its two approvals."""
    approvals = record.get("approvals") or {}
    start, end = approvals.get("start"), approvals.get("end")
    return (f"wave {record['wave']}: {record['branch']} at {record['commit'][:12]}, saved {record['saved_at']}; "
            f"start: {'approved ' + start['at'] if start else 'not recorded'}; "
            f"end: {'approved ' + end['at'] if end else 'waiting'}")
