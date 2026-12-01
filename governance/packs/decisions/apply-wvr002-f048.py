#!/usr/bin/env python3
"""Extend waiver WVR-002 to feature F-048. A PERSON runs this, from the repository root:

    python3 governance/packs/decisions/apply-wvr002-f048.py

The waiver is human-owned, so an agent may not edit it. Running this is the product owner's
decision that the build's coding agent may also write the invented static content of F-048
(name lists, phrase banks, canaries, traps, write attempts, the screening test list and probes).

Why: F-048 builds the Local size of the same synthetic data pack that F-003 started. It was split
out of F-003, so the same activity, the same audit trail and the same review conditions apply.
Nothing else changes: the waiver still covers no AI in the hub, no AI in a mock at run time and
no client data, and the client's approval is still required before any client sees the content.

Safe to run twice. It commits nothing.
"""
import sys
from pathlib import Path

WAIVER = Path("governance/decisions/WVR-002-build-time-ai-writer.md")
OLD = "the synthetic data pack (feature F-003), once, at build time."
NEW = ("the synthetic data pack (feature F-003, and feature F-048, which builds the Local size of\n"
       "  the same pack), once per feature, at build time.")


def main():
    if not WAIVER.is_file():
        sys.exit("Run this from the repository root (the folder that holds features.yml).")
    text = WAIVER.read_text()
    if NEW in text:
        print("WVR-002 already names F-048; nothing to do.")
        return
    if text.count(OLD) != 1:
        sys.exit("The waiver wording has changed; nothing written. Edit it by hand.")
    WAIVER.write_text(text.replace(OLD, NEW))
    print(f"Updated {WAIVER}: the waiver now covers F-003 and F-048.")
    print("Check with `git diff governance/decisions/`, then commit.")


if __name__ == "__main__":
    main()
