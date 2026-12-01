#!/usr/bin/env python3
"""Correct the brief of feature F-003 in the backlog. A PERSON runs this, from the repository root:

    python3 governance/packs/backlog/apply-f003-brief.py

Why: the agent stopped at F-003's specify stage because the brief contradicted the approved
Synthetic Data Specification. The brief said "synthetic organisations" and excluded "real names";
the specification (SYN-PRN-01) says organisations and settings are real and only people and events
are invented. This script makes the brief follow the specification, and states the boundary with
F-002, which already provides how a mock loads a seed.

features.yml is human-owned, so agents may not edit it. Safe to run twice. It commits nothing.
"""
import re
import sys
from pathlib import Path

FEATURES = Path("features.yml")

NEW_F003 = '''  - id: F-003
    title: Synthetic data pack and seed files
    wave: W1
    risk: medium
    depends_on: [F-001]
    description: |
      The synthetic data pack described in the Synthetic Data Specification. Organisations, places,
      published policies and public processes are real; people and events are invented
      (SYN-PRN-01). The pack is generated repeatably by script, passes the safety rules for using
      real organisation names (Synthetic Data Specification section 3), and is built into a seed
      file for each mock service that holds data (SYN-SEED-01 to SYN-SEED-06). Everything it
      produces is marked as simulated data. F-002 already provides how a mock loads a seed: this
      feature builds the pack and the seed files, and does not build a second loader.
    out_of_scope: Names of real people, real mail domains, and any production data. A second seed loader.

'''


def update(text):
    pieces = re.split(r"(?m)^(?=  - id: F-\d+$)", text)
    for i, piece in enumerate(pieces):
        if piece.startswith("  - id: F-003\n"):
            pieces[i] = NEW_F003
    return "".join(pieces)


def main():
    if not FEATURES.is_file():
        sys.exit("Run this from the repository root (the folder that holds features.yml).")
    before = FEATURES.read_text()
    if "  - id: F-003\n" not in before:
        sys.exit("F-003 was not found in features.yml; nothing was changed.")
    FEATURES.write_text(update(before))
    print("F-003's brief now follows SYN-PRN-01 and states the boundary with F-002.")
    print("Check with `git diff features.yml` and `uv run tools/sdd.py validate`, then commit.")


if __name__ == "__main__":
    main()
