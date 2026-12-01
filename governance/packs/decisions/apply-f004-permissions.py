#!/usr/bin/env python3
"""Approve the two permissions F-004 (sign-in) needs. A PERSON runs this, from the repository root:

    python3 governance/packs/decisions/apply-f004-permissions.py

The Graph permission register is human-owned, so an agent may not edit it. Running this records two
decisions the security lead made at the F-004 spec and plan gates (the product owner holds that role
under waiver WVR-001):

  1. api://<bff-app-id>/access_as_user (delegated) is approved. It is the one scope the web app
     requests, to call the hub's own backend.
  2. Directory.Read.All (application) is added and approved FOR THE UST INTERNAL ENVIRONMENT ONLY,
     for the directory connector CON-01 to read users and groups. The register's rule asks for an
     ADR, the security lead and the client: the ADR is F-004's ADR-003, and the client's approval is
     recorded as still required before any client deployment. The narrower pair
     (User.Read.All + GroupMember.Read.All) is the change to make before then.

No other entry is touched. Safe to run twice. It commits nothing.
"""
import sys
from pathlib import Path

REGISTER = Path("governance/standards/graph-permission-register.yaml")
BFF_SCOPE = '  - scope: "api://<bff-app-id>/access_as_user"'
APPROVER = "Prabha Periasamy (security lead under WVR-001), 2026-12-01"
DIRECTORY_ENTRY = f"""
  - scope: Directory.Read.All
    type: application
    used_by: "connectors (CON-01 directory connector, feature F-004)"
    reason: "Read users, groups and group membership for the hub's role and scope checks; read only"
    requirement_ids: [FR-012, NFR-SEC-A01]
    data_classes: [general-personal]
    approver: "{APPROVER}"
    consent_record: "UST internal environment only; admin consent recorded when the tenant is set up"
    status: approved
    note: "Approved for the UST internal pilot environment only (F-004 ADR-003). Client approval is required before any client deployment; replace with User.Read.All + GroupMember.Read.All before then"
"""


def main():
    if not REGISTER.is_file():
        sys.exit("Run this from the repository root (the folder that holds features.yml).")
    text = REGISTER.read_text()
    if text.count(BFF_SCOPE) != 1:
        sys.exit("The access_as_user entry was not found exactly once; nothing written. Edit by hand.")

    # 1. Approve the backend scope. Only the text of that one entry is changed.
    before, entry = text.split(BFF_SCOPE)
    entry_end = entry.find("\n  - scope:")          # the next entry, if there is one
    this_entry, rest = (entry, "") if entry_end == -1 else (entry[:entry_end], entry[entry_end:])
    if "status: approved" in this_entry:
        print("access_as_user: already approved")
    else:
        this_entry = this_entry.replace('approver: "<security lead>"', f'approver: "{APPROVER}"')
        this_entry = this_entry.replace("status: proposed", "status: approved")
        print("access_as_user: approved")
    text = before + BFF_SCOPE + this_entry + rest

    # 2. Add the directory permission at the end of the list.
    if "scope: Directory.Read.All" in text:
        print("Directory.Read.All: already listed")
    else:
        text = text.rstrip("\n") + "\n" + DIRECTORY_ENTRY
        print("Directory.Read.All: added, approved for the UST internal environment only")

    REGISTER.write_text(text)
    print("\nDone. Check with `git diff governance/standards/graph-permission-register.yaml`, then commit.")


if __name__ == "__main__":
    main()
