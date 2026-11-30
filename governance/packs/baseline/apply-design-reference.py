#!/usr/bin/env python3
"""Put the front-end design reference into effect. A PERSON runs this, from the repository root:

    python3 governance/packs/baseline/apply-design-reference.py

It makes three changes to human-owned files, which agents are not allowed to edit:
  1. copies the reviewed brief to governance/baseline/design-reference.md
  2. adds its row, with the SHA-256 of that file, to governance/baseline/BASELINE-MANIFEST.md
  3. points features F-010 and F-013 in features.yml at the brief

Safe to run twice: a step already done is skipped. It commits nothing and approves nothing.
"""
import hashlib
import sys
from pathlib import Path

DRAFT = Path("governance/packs/baseline/design-reference.draft.md")
TARGET = Path("governance/baseline/design-reference.md")
MANIFEST = Path("governance/baseline/BASELINE-MANIFEST.md")
FEATURES = Path("features.yml")
POINTER = "    tech_approach: Follow governance/baseline/design-reference.md.\n"
# The last line of each feature's entry; the pointer is added straight after it.
ANCHORS = {"F-010": "    out_of_scope: Any business screen.\n",
           "F-013": "    out_of_scope: Any specific record type.\n"}


def main():
    if not DRAFT.is_file() or not MANIFEST.is_file() or not FEATURES.is_file():
        sys.exit("Run this from the repository root (the folder that holds features.yml).")

    # 1. the brief becomes a baseline document
    TARGET.write_text(DRAFT.read_text())
    digest = hashlib.sha256(TARGET.read_bytes()).hexdigest()
    print(f"1. copied the brief to {TARGET}")

    # 2. one row in the manifest, replaced if the brief changed since the last run
    lines = [line for line in MANIFEST.read_text().splitlines() if str(TARGET) not in line]
    lines.append(f"| Front-end design reference | {TARGET} | draft, 30 Nov 2026 | <owner> | <date approved> | {digest} |")
    MANIFEST.write_text("\n".join(lines) + "\n")
    print(f"2. manifest row written (sha256 {digest[:12]}...)")

    # 3. the two features that set the look of every screen point at the brief
    text = FEATURES.read_text()
    for feature, anchor in ANCHORS.items():
        if anchor + POINTER in text:
            print(f"3. {feature} already points at the brief")
        elif text.count(anchor) == 1:
            text = text.replace(anchor, anchor + POINTER)
            print(f"3. {feature} now points at the brief")
        else:
            sys.exit(f"Could not find {feature}'s entry in {FEATURES}; add this line to it by hand:\n{POINTER}")
    FEATURES.write_text(text)

    print("\nDone. Review with `git diff`, then commit. The baseline gate (G0) is still yours to approve.")


if __name__ == "__main__":
    main()
