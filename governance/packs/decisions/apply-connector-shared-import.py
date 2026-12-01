#!/usr/bin/env python3
"""Let a connector import the shared connector framework. A PERSON runs this, from the repository root:

    python3 governance/packs/decisions/apply-connector-shared-import.py

`.dependency-cruiser.cjs` is human-owned, so an agent may not edit it. Its rule
`connectors-are-independent` stops one connector importing another. As written it also stops every
connector importing `connectors/shared/`, the framework F-002 built for all of them (retry, modes,
errors). F-005's connector is the first real one and needs it, and so will the other 25.

The change: a connector may import its own folder and `connectors/shared/`, and nothing else under
`connectors/`. The same edit is made to the library copy so the two stay the same.

Safe to run twice. It commits nothing.
"""
import sys
from pathlib import Path

FILES = [
    Path(".dependency-cruiser.cjs"),
    Path("speckit-governed-sdd-library/H-enforcement-configs/policy-as-code/.dependency-cruiser.cjs"),
]
OLD_RULE = 'to: { path: "^connectors/", pathNot: "^connectors/$1/" },'
NEW_RULE = 'to: { path: "^connectors/", pathNot: "^connectors/($1|shared)/" },'
OLD_COMMENT = 'comment: "A connector must not import another connector.",'
NEW_COMMENT = 'comment: "A connector must not import another connector. The shared framework in connectors/shared/ is allowed.",'


def main():
    if not FILES[0].is_file():
        sys.exit("Run this from the repository root (the folder that holds features.yml).")
    for path in FILES:
        if not path.is_file():
            print(f"{path}: not found, skipped")
            continue
        text = path.read_text()
        if NEW_RULE in text:
            print(f"{path}: already allows connectors/shared/")
            continue
        if text.count(OLD_RULE) != 1:
            sys.exit(f"{path}: the rule has changed; nothing written. Edit it by hand.")
        text = text.replace(OLD_RULE, NEW_RULE).replace(OLD_COMMENT, NEW_COMMENT)
        path.write_text(text)
        print(f"{path}: a connector may now import connectors/shared/")
    print("\nDone. Check with `git diff .dependency-cruiser.cjs`, then commit.")


if __name__ == "__main__":
    main()
