# ADR-F033-03 — Export and refresh write one workbook per user per list, in the user's own drive

**Status**: Proposed (architect decides at G3; security lead consulted). **Source**: FR-030 to FR-034; FS-MIG-06;
IT-108; NFR-INT-08, NFR-INT-13; Q5 (interim A), Q6; P-07, P-09.

## Context
Export must carry the hub's access rules out of the screens; refresh must be user-started only and must never write
one user's rows into another's workbook (Story 4 sc. 8). The hub keeps no workbook record (Key Entities). CON-07 is
the path (IT-108). No xlsx package is approved (radar: not listed → hold).

## Options considered
1. **Browser download of a file built by the backend** (Q5 option C) — bypasses CON-07 contrary to IT-108; needs an
   xlsx writer anyway; refresh would differ.
2. **Workbooks anywhere, referenced by id from the browser** — a crafted id could name another user's file; needs a
   stored list or a picker (a direct call; NFR-INT-06 fails because hub rules apply).
3. **One workbook per user per list at a fixed path under `/me` (chosen)**: `/me/drive/root:/<exports.workbookFolder>/
   <listId>.xlsx`; tables `SRIHList` and `SRIHAbout`; export creates or (after confirmation) replaces; refresh
   rewrites with the filters read back from `SRIHAbout`, validated as new input.

## Decision
Option 3. No workbook reference crosses the browser boundary. Q5 interim A is applied in the backend before CON-07
and again by CON-07's class filter (two layers). The left-out note and the simulated-data note are rows of
`SRIHAbout`.

## Consequences
- A user has one workbook per list; a second export of the same list replaces the first after a warning.
- If the owner chooses Q5 option B, only the class rule and the SYS-022 catalogue entry change.

## Reversal
Change the path rule; no stored state to migrate.
