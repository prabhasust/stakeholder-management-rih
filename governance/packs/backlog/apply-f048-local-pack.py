#!/usr/bin/env python3
"""Add feature F-048 to the backlog. A PERSON runs this, from the repository root:

    python3 governance/packs/backlog/apply-f048-local-pack.py

Why: F-003 was narrowed to the generator, the safety machinery, the seed files and a starter seed.
Two things it no longer delivers need a home, so they are not lost:
  - the Local data pack at the size the Synthetic Data Specification sets (section 9.1);
  - screening invented names against real office-holder lists (SYN-SAF-02).

F-048 carries both. It is in wave W1 and depends only on F-003, so it can run alongside the other
wave 1 features. It is NOT a foundation feature: nothing waits for it except pilot readiness.

features.yml is human-owned, so agents may not edit it. The feature is added at the END of the
file, so no existing feature's number changes. Safe to run twice. It commits nothing.
"""
import re
import sys
from pathlib import Path

FEATURES = Path("features.yml")

F048 = '''
  # ------------------------------------------------------------------ added 1 Dec 2026: carried from F-003
  - id: F-048
    title: Local data pack at full size and name screening
    wave: W1
    risk: high
    depends_on: [F-003]
    description: |
      Carried from F-003, which delivered the generator and a starter seed only. Build the Local
      data pack at the size the Synthetic Data Specification section 9.1 sets (10 organisations,
      40 people, 150 interactions and the rest of that row), with the distributions of section
      9.3, deterministically. A reconciliation test reads the required counts from one table taken
      from the specification and fails beyond 5 percent (SYN-CHK-08). Screen every invented name
      against published office-holder lists for the organisations in section 4 (SYN-SAF-02). The
      office-holder list is supplied by a person as a local file that is never committed; the
      repository records only its sources, the date checked and its hash. The generator refuses to
      build a pack marked as screened when no list is configured. The Pilot pack of section 9.2 is
      not part of this feature; it grows as later features add the data their requirements need.
    out_of_scope: The Pilot pack at section 9.2 volumes. Committing any real person's name. Any production data.
    clarify_focus: security
'''


def update(text):
    if "  - id: F-048\n" in text:
        return text
    text = text.rstrip("\n") + "\n" + F048
    # Pilot readiness must wait for the full Local pack, so its tests run on realistic data.
    pieces = re.split(r"(?m)^(?=  - id: F-\d+$)", text)
    for i, piece in enumerate(pieces):
        if piece.startswith("  - id: F-036\n"):
            def widen(match):
                have = [x.strip() for x in match.group(1).split(",") if x.strip()]
                return "    depends_on: [" + ", ".join(have + (["F-048"] if "F-048" not in have else [])) + "]"
            pieces[i] = re.sub(r"    depends_on: \[([^\]]*)\]", widen, piece, count=1)
    return "".join(pieces)


def main():
    if not FEATURES.is_file():
        sys.exit("Run this from the repository root (the folder that holds features.yml).")
    before = FEATURES.read_text()
    after = update(before)
    FEATURES.write_text(after)
    print("F-048 added to wave W1; F-036 now waits for it." if after != before else "F-048 is already in the backlog.")
    print("Check with `git diff features.yml` and `uv run tools/sdd.py validate`, then commit.")


if __name__ == "__main__":
    main()
