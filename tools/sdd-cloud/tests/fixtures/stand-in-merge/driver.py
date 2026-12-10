"""A stand-in for the SDD driver's `seed-record F-NNN` in the merge step tests (spec FR-62; task T086). Synthetic.

Like `sdd seed-record`, it works in the feature's worktree under SDD_HOME, writes a review record for the newest
seed in the generation log and commits it, says when every seed already has its record, and refuses (exit 1,
nothing written) when a marker file says the seed changed in more than its version.
"""
import json
import os
import subprocess
import sys
from pathlib import Path

command, feature_id = sys.argv[1], sys.argv[2]
if command != "seed-record":
    sys.exit(f"the stand-in driver knows only seed-record, not {command}")
worktree = Path(os.environ["SDD_HOME"]) / ".sdd" / "worktrees" / feature_id
newest = json.loads((worktree / "data/generated/log.json").read_text())["entries"][-1]["id"]
if (worktree / "data/config/seed-refused").exists():
    sys.exit(f"{feature_id}: no seed record written: data/generated/seed.json ({newest}) differs from the approved "
             "seed in more than the pack version. The product owner reviews it.")
record = f"governance/approvals/900-sample-feature/seed-review-{newest}.yaml"
if (worktree / record).exists():
    print(f"{feature_id}: every seed has its approved review record; nothing to record")
    sys.exit(0)
(worktree / record).parent.mkdir(parents=True, exist_ok=True)
(worktree / record).write_text(f"seed: data/generated/seed.json\ngeneration: {newest}\nreviewer: claude-coordinator\n")
subprocess.run(["git", "add", "--", record], cwd=worktree, check=True)
subprocess.run(["git", "commit", "-q", "-m", f"chore({feature_id}): seed review record under WVR-SEED-01"],
               cwd=worktree, check=True)
print(f"{feature_id}: wrote and committed {record} (reviewer claude-coordinator, WVR-SEED-01)")
