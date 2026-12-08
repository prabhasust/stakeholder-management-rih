#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.10"
# dependencies = ["pyyaml==6.0.4"]
# ///
"""sdd-cloud: run the SDD driver's feature stages as cloud jobs (tools/sdd-cloud/docs/spec.md).

    tools/sdd-cloud/sdd-cloud.py run F-NNN     send the feature's next stage to the cloud
    tools/sdd-cloud/sdd-cloud.py pull F-NNN    bring the finished stage back

Like tools/sdd.py, this is a uv script: uv installs the pinned dependencies above on first use.
The Google Cloud client libraries join them with the Google Cloud backend (T019).
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))   # the sdd_cloud package beside this file

from sdd_cloud.cli import main  # noqa: E402

if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
