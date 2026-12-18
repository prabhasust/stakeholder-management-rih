# ADR-F022-02 — Draft privacy enforced by the record store as the user, and checked again by F-006

**Status**: Proposed (G3); built in simulated mode (T072), awaiting G5, where a person decides it. **Owner**: architect; security lead consulted. **Source**: BRU-03; FR-019, FR-035; constitution P6, P7; research R-01.

## Context
Draft and in-review wording must reach only the owner, the authors and (when In review) the named approver, on every
route, including the ones that exist already: generic reads and search, the change feed, export, change history and
the Ask pane (FR-035). All of them read through F-006 as the signed-in user (**Observed**). There is no draft rule in
the access model or the mock today (**Observed**).

## Decision
Each open version and each never-approved position carries an `audience` (hub user ids). The store returns such a row
only to its audience (mock rule RS-20; Dataverse access team per row **[Confirm]**, DEC-F022-05). F-006's
`decideAction` gains a `draft_audience` step after `canSee`, using new facts `audience` and `status`, as the second
check on every reply. The **store** keeps `audience` (and a version's `authors`) in step inside the same transaction as
each transition, owner change or new author; no caller can write either. The person links of a never-approved position
follow its audience, on the change feed too. A Discarded version has an empty audience and is seen by nobody. A
never-approved position's audience is that of its open version; with every version discarded it is the owner and the
authors of any version (`data-model.md` §4).

## Options
1. **Store rule plus F-006 second check (chosen)**: one rule on every surface (P7), reads as the user (P6).
2. Filter only in the new doors: the existing routes leak (FR-035).
3. Keep drafts outside the store (backend memory or a cache): a copy of business records (P20) and lost on restart.

## Consequences
The real-store mechanism must be proven in sandbox by a person before any non-simulated use; until then the connector
refuses every read and write of positions, versions and return reasons outside simulated mode, until RS-20 to RS-24
and RS-26 all exist in the real store. Evidence from the mock is early warning only (P18). Needs
CR-F022-01 (F-006) and CR-F022-03 (mock).
