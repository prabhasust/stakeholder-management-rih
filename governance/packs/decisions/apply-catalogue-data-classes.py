#!/usr/bin/env python3
"""Record three data-class decisions in the integration catalogue. A PERSON runs this, from the
repository root:

    python3 governance/packs/decisions/apply-catalogue-data-classes.py

The catalogue is human-owned, so an agent may not edit it. Each change is a decision the product
owner made at a spec gate, as catalogue owner and compliance owner under waiver WVR-001:

  SYS-006 record store        + public    organisation names are public data and the record store is
                                           the system of record for every class (F-005, Q4)
  SYS-010 audit and labels    + general   a label identifier sent when a label is applied to a
                                           document is general record metadata (F-008, OI-3)
  SYS-011 security monitoring + general   operational support alerts only: job, run, time and
                                           failure category, never business content (F-012, Q6)

Safe to run twice. It commits nothing.
"""
import re
import sys
from pathlib import Path

CATALOGUE = Path("governance/semantics/integration-catalogue.yaml")
# system id -> the data class to add to its `data_classes` list
ADDITIONS = {"SYS-006": "public", "SYS-010": "general", "SYS-011": "general"}


def main():
    if not CATALOGUE.is_file():
        sys.exit("Run this from the repository root (the folder that holds features.yml).")
    lines = CATALOGUE.read_text().splitlines()
    current = None        # the system entry the loop is inside
    done = set()
    for number, line in enumerate(lines):
        entry = re.match(r"\s*- id: (SYS-\d+)", line)
        if entry:
            current = entry.group(1)
            continue
        classes = re.match(r"(\s*data_classes: \[)(.*)(\]\s*)$", line)
        if not classes or current not in ADDITIONS or current in done:
            continue
        done.add(current)
        new_class = f'"{ADDITIONS[current]}"'
        if new_class in classes.group(2):
            print(f"{current}: {ADDITIONS[current]} is already listed")
            continue
        # `public` and `general` are the least restricted classes, so they go first in the list.
        lines[number] = f"{classes.group(1)}{new_class}, {classes.group(2)}{classes.group(3)}"
        print(f"{current}: added {ADDITIONS[current]}")
    missing = set(ADDITIONS) - done
    if missing:
        sys.exit(f"Not found in the catalogue, nothing written: {sorted(missing)}")
    CATALOGUE.write_text("\n".join(lines) + "\n")
    print("\nDone. Check with `git diff governance/semantics/integration-catalogue.yaml`, then commit.")


if __name__ == "__main__":
    main()
