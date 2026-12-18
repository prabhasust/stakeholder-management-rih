# ADR-F022-01 — Draft work lives on version rows; the position row holds only approved facts

**Status**: Proposed (G3); built in simulated mode (T072), awaiting G5, where a person decides it. **Owner**: architect. **Source**: FR-014, FR-018, FR-020, FR-035; Story 3 sc. 18; research R-02, R-05.

## Context
A user who may not see an open version must observe no change to the position, including its details and change
history (FR-035). Title, type and issue of an approved position change only through an approved version (FR-020).
The store's `srih_position` row is readable by everyone who may open the position (**Observed**).

## Decision
The position row's `title`, `positionType`, `issue` and `currentApprovedVersion` are always the approved ones. A
version carries its own `proposedTitle`, `proposedType`, `proposedIssue` and `body`; approval copies them to the
position in the approval action (ADR-F022-04). On a never-approved position the row holds the title, type and issue it
was created with. **Discarding copies nothing to the row**; a Discarded card shows the row's own values, which only the
owner and the authors can read at that time. **The store's write that creates a restarted draft sets the row's
`title`, `positionType` and `issue` from that draft** (and `audience` to [owner]), so the later audience, which gains
the named approver at submit, finds nothing of the discarded version on the row (plan gate feedback 3, B-E13-01; FR-035).
An earlier version of this ADR said the audience alone protects a copied value; it does not, because the audience
changes at restart and again at submit. Creating, editing, submitting, returning or discarding a version
writes only the version row (and, for a never-approved position, the position's `audience`, which only that audience
can read; and, at a restart, the three fields above). The version number is set at create as approved versions + 1 (one open version at a time, RS-24). The
stored position `status` is a lifecycle (`never-approved`, `approved`, `retired`); the status a viewer sees is worked
out per viewer (`data-model.md` §3).

## Options
1. **Approved facts on the position, proposals on the version (chosen)**: nothing public moves while drafting.
2. An "open version" pointer or counter on the position: every reader sees that a draft exists (breaks FR-035).
3. A separate drafts table: a second definition of a version (P3) and the generic routes still need a rule.

## Consequences
Every reader of a position (generic doors, Ask, briefs later) gets the approved title with no extra rule. The library
card for the audience must read the open version to show the marker. Needs CR-F022-02 (new version fields).
