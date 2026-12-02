#!/usr/bin/env python3
"""Carry the build driver's local state to another machine, so paused features can be resumed there.

The feature code and the approval records are in git, on the `sdd/F-...` branches. Two things are NOT
in git, because they are local working state:
  - `.sdd/` in the main folder: which stage each feature is at, the decisions made at each gate;
  - `.specify/workflows/runs/` in each feature folder: where Spec Kit's workflow run stopped.
Without them the driver on a new machine would treat a paused feature as not started.

On the machine that has the state, from the repository root:

    python3 governance/handoffs/resume-kit/sdd_resume_kit.py pack

It writes `governance/handoffs/resume-kit/sdd-state.tgz`. Commit and push it with the rest.

On the new machine, after cloning the repository and checking out the base branch, from the root:

    python3 governance/handoffs/resume-kit/sdd_resume_kit.py restore

It recreates a worktree for each feature still in flight from its remote branch, puts the state
back, and rewrites the old machine's folder path to this one. It does not start any build.

STATUS: `pack` was run and checked on the first machine. `restore` has NOT been run on a second
machine; treat its first use as a test and check `uv run tools/sdd.py status` afterwards.
Standard library only.
"""
import json
import subprocess
import sys
import tarfile
from pathlib import Path

ROOT = Path.cwd()
KIT = ROOT / "governance/handoffs/resume-kit/sdd-state.tgz"
MANIFEST = "resume-manifest.json"
# Driver state that is small and worth carrying. Logs and review packs are left behind.
DRIVER_PARTS = ["state", "approvals", "audit.jsonl"]


def in_flight():
    """Feature ids that have a worktree, with the branch each one is on."""
    features = {}
    for folder in sorted((ROOT / ".sdd/worktrees").glob("*")):
        if (folder / ".git").exists():
            branch = subprocess.run(["git", "-C", str(folder), "rev-parse", "--abbrev-ref", "HEAD"],
                                    capture_output=True, text=True).stdout.strip()
            features[folder.name] = branch
    return features


def pack():
    if not (ROOT / ".sdd").is_dir():
        sys.exit("No .sdd folder here. Run this from the repository root on the machine that ran the builds.")
    features = in_flight()
    with tarfile.open(KIT, "w:gz") as kit:
        for part in DRIVER_PARTS:
            path = ROOT / ".sdd" / part
            if path.exists():
                kit.add(path, arcname=f"sdd/{part}")
        for feature in features:
            specify = ROOT / ".sdd/worktrees" / feature / ".specify"
            for name in ("workflows/runs", "feature.json"):
                if (specify / name).exists():
                    kit.add(specify / name, arcname=f"worktrees/{feature}/.specify/{name}")
        manifest = ROOT / ".sdd" / MANIFEST
        manifest.write_text(json.dumps({"old_root": str(ROOT), "features": features}, indent=2))
        kit.add(manifest, arcname=MANIFEST)
        manifest.unlink()
    print(f"Wrote {KIT.relative_to(ROOT)} ({KIT.stat().st_size // 1024} KB) for: {', '.join(features) or 'no feature in flight'}")


def restore():
    if not KIT.is_file():
        sys.exit(f"{KIT.relative_to(ROOT)} not found. Pull the base branch first.")
    if (ROOT / ".sdd/state").exists():
        sys.exit("This folder already has driver state in .sdd/. Nothing was changed.")
    with tarfile.open(KIT) as kit:
        manifest = json.loads(kit.extractfile(MANIFEST).read())
        old_root, features = manifest["old_root"], manifest["features"]
        for feature, branch in features.items():       # 1. a worktree for each feature, from its remote branch
            folder = ROOT / ".sdd/worktrees" / feature
            if not folder.exists():
                folder.parent.mkdir(parents=True, exist_ok=True)
                subprocess.run(["git", "fetch", "origin", branch], check=True)
                subprocess.run(["git", "worktree", "add", "-B", branch, str(folder), f"origin/{branch}"], check=True)
        restored = []
        for member in kit.getmembers():                # 2. the state, back where it was
            if member.name == MANIFEST or not member.isfile():
                continue
            kind, _, rest = member.name.partition("/")
            target = ROOT / ".sdd" / (rest if kind == "sdd" else f"worktrees/{rest}")
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(kit.extractfile(member).read())
            restored.append(target)
    changed = 0
    for path in restored:                              # 3. the old machine's folder path becomes this one
        if path.suffix in (".json", ".jsonl"):
            text = path.read_text(errors="replace")
            if old_root in text:
                path.write_text(text.replace(old_root, str(ROOT)))
                changed += 1
    print(f"Restored {len(restored)} files for {', '.join(features)}; rewrote the folder path in {changed}.")
    print("Now run: uv run tools/sdd.py status   and read governance/handoffs/ for what to do next.")


if __name__ == "__main__":
    action = sys.argv[1] if len(sys.argv) > 1 else ""
    if action == "pack":
        pack()
    elif action == "restore":
        restore()
    else:
        sys.exit("Use: sdd_resume_kit.py pack   or   sdd_resume_kit.py restore")
