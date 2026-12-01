#!/usr/bin/env python3
"""Add the import rule for the shared security rules package. A PERSON runs this, from the repository root:

    python3 governance/packs/decisions/apply-security-domain-rule.py

`.dependency-cruiser.cjs` is human-owned, so an agent may not edit it. F-008 puts the access-critical
rules (who holds an active elevation, which security events are sent) in one shared package,
`packages/security-domain/`, so the backend-for-frontend and the background service use the same
code (F-008 ADR-005). That package is domain code: it must not import a connector, a mock, a
service or an HTTP or vendor module. The existing rule covers `services/*/src/domain` only.

This adds a matching rule for the package. Its own tests are exempt, as they are for the mocks rule.
The same edit is made to the library copy so the two stay the same.

Safe to run twice. It commits nothing.
"""
import sys
from pathlib import Path

FILES = [
    Path(".dependency-cruiser.cjs"),
    Path("speckit-governed-sdd-library/H-enforcement-configs/policy-as-code/.dependency-cruiser.cjs"),
]
# The new rule goes just before the existing domain rule, which starts with this comment line.
MARKER = "    {\n      // BE-03, BE-04: imports point inward."
NEW_RULE = """    {
      // F-008 ADR-005: the shared security rules package is domain code, so it also imports nothing outward.
      name: "security-domain-imports-nothing-outward",
      comment: "packages/security-domain must not import a connector, a mock, a service or an HTTP or vendor module.",
      severity: "error",
      from: { path: "^packages/security-domain/", pathNot: "\\\\.(test|spec)\\\\.[jt]sx?$|/__tests__/|/tests?/" },
      to: { path: "^(connectors|mocks|services)/|^(node:)?https?$|node_modules/(@microsoft/microsoft-graph-client|@azure/(?!identity)|axios|pg|mssql)" },
    },
"""


def main():
    if not FILES[0].is_file():
        sys.exit("Run this from the repository root (the folder that holds features.yml).")
    for path in FILES:
        if not path.is_file():
            print(f"{path}: not found, skipped")
            continue
        text = path.read_text()
        if "security-domain-imports-nothing-outward" in text:
            print(f"{path}: the rule is already there")
            continue
        if text.count(MARKER) != 1:
            sys.exit(f"{path}: the place for the rule was not found; nothing written. Edit it by hand.")
        path.write_text(text.replace(MARKER, NEW_RULE + MARKER))
        print(f"{path}: rule added")
    print("\nDone. Check with `git diff .dependency-cruiser.cjs`, then commit.")


if __name__ == "__main__":
    main()
