#!/usr/bin/env python3
"""Point every feature that builds a screen at the design brief. A PERSON runs this, from the
repository root:

    python3 governance/packs/backlog/apply-design-pointers.py

features.yml is human-owned, so agents may not edit it. For each screen feature that has not
started, this adds one line:

    tech_approach: Follow governance/baseline/design-reference.md.

If a feature already has a tech_approach, the sentence is added to the end of it. F-010 and F-013
already point at the brief and are left as they are. Safe to run twice. It commits nothing.
"""
import re
import sys
from pathlib import Path

FEATURES = Path("features.yml")
POINTER = "Follow governance/baseline/design-reference.md."
# Features whose work includes something the user sees.
SCREENS = ["F-014", "F-015", "F-016", "F-018", "F-020", "F-021", "F-022", "F-023", "F-024", "F-025", "F-026",
           "F-027", "F-028", "F-030", "F-031", "F-032", "F-033", "F-034", "F-035",
           "F-044", "F-045", "F-046", "F-047"]


def add_pointer(block):
    """Return one feature's text with the pointer added (unchanged if it is already there)."""
    if "design-reference.md" in block:
        return block
    lines = block.split("\n")
    for i, line in enumerate(lines):
        if line.startswith("    tech_approach: "):               # extend what is already there
            lines[i] = line.rstrip() + " " + POINTER
            return "\n".join(lines)
    # Otherwise add a new line after the feature's last line, before the blank lines that follow it.
    last = max(i for i, line in enumerate(lines) if line.strip())
    lines.insert(last + 1, "    tech_approach: " + POINTER)
    return "\n".join(lines)


def update(text):
    pieces = re.split(r"(?m)^(?=  - id: F-\d+$)", text)
    for i, piece in enumerate(pieces):
        found = re.match(r"  - id: (F-\d+)\n", piece)
        if found and found.group(1) in SCREENS:
            pieces[i] = add_pointer(piece)
    return "".join(pieces)


def main():
    if not FEATURES.is_file():
        sys.exit("Run this from the repository root (the folder that holds features.yml).")
    before = FEATURES.read_text()
    after = update(before)
    FEATURES.write_text(after)
    added = after.count("design-reference.md") - before.count("design-reference.md")
    print(f"design brief pointer added to {added} feature(s)")
    print("Check with `git diff features.yml` and `uv run tools/sdd.py validate`, then commit.")


if __name__ == "__main__":
    main()
