# pr gate feedback #1

Code gate decision 1 for F-019 (coordinator agent under DLG-001, 6 Dec 2026). This answers the pr review pass 2 blocking finding by choosing. Mid-build decision 1 is superseded in part.

1. The AM-15 vs data-model 5.2 conflict is decided as option (a), with no change to F-006:
   - A document source is logged in recordIds as a deterministic UUID version 5: name "<driveId>:<itemId>" in a fixed SRIH document namespace uuid, declared once as a named constant with a comment saying why.
   - Build it with node:crypto (sha1, RFC 4122 section 4.3). Do not add a dependency.
   - A record source is logged as its uuid, as built.
   - F-006 AM-15 and the F-006 contract are unchanged. An auditor recomputes the uuid from the document location to match an entry.
   - Update data-model 5.2 (F-019's own plan document, re-approved at G5) to say this.
   - Add a T-LOG-01 case for a document source: write it failing first, assert the exact v5 uuid for a seeded document, and assert that no invalid:<length> entry appears.
   - Record the decision in implementation-notes.md. It also goes in a PROPOSAL row for the product owner to file in governance/decisions (human-owned; do not edit that folder).
2. Do T043 and T044 now, as written.
3. W2: the pack-version tests assert the literal "2.8.0" (the merge order is F-014 2.6.0, then F-017 2.7.0, then F-019 2.8.0). They are expected to fail on this branch until the rebase after F-017 merges. T012 stays unticked until that rebase, and sys-001 stays byte-identical to GEN-010.
4. W5: add a positive SCK-06 case, an answer citing the current approved position version that gets through.
5. W3: record the T-OFF-01 load fragility with its name. It is not a defect (three builders running).
6. W4 (gitleaks) and W6 (CR-F019-05 owners) are carried to G5 for persons, as already decided.

Run build, lint, type-check, the graph-scopes and residency checks (with /usr/bin/python3 first on PATH) and npm test. Record the results, then stop at the pr gate.
