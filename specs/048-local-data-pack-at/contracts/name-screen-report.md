# Contract — Name-screen report (`name-screen-report.md`)

**Feature:** F-048. **Requirements:** FR-004, FR-016, FR-018. **Source:** SDS §13.1 (`cast/name-screen-report.md`, evidence for SYN-SAF-02). **Status:** Proposal for G3.

The report is written next to `pack.json` in the build's output folder. Its text is fully determined by the
pack's `screening` record plus, for the test list only, the rejection entries. It holds no time stamp, host
name, user name or path, so two builds with the same inputs give byte-identical reports (FR-004).

## Layout, test list

```text
# Name-screen report

SIMULATED DATA - evidence for SYN-SAF-02

| Field | Value |
|---|---|
| Pack | <packId> <packVersion> |
| Kind of list | test list |
| Mark | screened against a test list only |
| Clearance | not cleared for a client showcase (checked at F-036) |
| Names screened | <namesScreened> |
| Rejected: all reasons | <rejectedTotal> |
| Rejected: exact | <rejectedExact> |
| Rejected: partial | <rejectedPartial> |
| Rejected: collision | <rejectedCollision> |
| Regenerated | <regenerated> |
| List entries with no organisation | <entriesWithNoOrganisation> |
| Result | passed |

## Rejected names

| Person | Rejected name | Reason | Form or kind | Replacement | Pair regenerated |
|---|---|---|---|---|---|
| <personId> | <rejectedName> | exact / partial / collision | 1-4 / replacement-matches-list / duplicate-full-name / - | <replacementName> | yes / no |
```

Rows are ordered by `personId`, then by candidate number. Every rejected candidate has one row, so
`rejectedExact + rejectedPartial + rejectedCollision` equals `rejectedTotal` and the row count.

## Layout, supplied list

The same header table, with `Kind of list | supplied list`, `Mark | -`, and two more rows:
`List date | <listDate>` and `List identifier | <listIdentifier>`. The three rows "Rejected: exact", "Rejected:
partial" and "Rejected: collision" are **left out**: the report carries one total, `Rejected: all reasons`, and never a
count for each reason or form (decision D-G3-5). There is **no** "Rejected names" section and no name of any kind
appears (FR-015, FR-018). The list-age warning is not part of the report (`generator-cli.md` §1).

## Consistency rule

Every rejection is followed by a new candidate (FR-012), and a rejected look-alike also replaces its partner
(`data-model.md` §2 rule 6). So `regenerated` equals `rejectedTotal` plus the number of rows
marked `yes` in "Pair regenerated". `namesScreened` counts the names in the finished pack, not candidates and not
people (`data-model.md` §1.8). `Result | passed` means every name in the pack passed screening against the list
used; it is not a statement that no real person matches. A build that cannot regenerate writes no report.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/048-local-data-pack-at/spec.md` | Plan feedback 1 | `f53cef76efd6` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
