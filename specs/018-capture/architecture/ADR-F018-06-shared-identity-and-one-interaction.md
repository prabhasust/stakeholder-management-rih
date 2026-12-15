# ADR-F018-06: Shared identity of a source, and one interaction per meeting or email

**Status**: Proposed (G3); "Already recorded" in place of "Add me" is **Decision** (feedback B3, coordinator under
DLG-001, 8 Dec 2026; OI-07). **Owner**: architect. **Date**: 2026-12-08. **Feature**: F-018.

## Context

FR-020: each attendee or recipient gets their own item; the first to confirm creates the interaction, which keeps the
source's shared identity; a user who may open it sees "Already recorded" (closed when it links every person matched in
their item, else naming the owner); a user who may not open it learns nothing; two confirms at once by users who may
open each other's interaction give one interaction. **Observed**: CON-02 returns `stableIdentity`
(`internetMessageId`); CON-03 1.0.0 returns no shared identity.

## Decision

1. `SharedIdentity` = lowercase hex SHA-256 of `"<kind>:<identity>"` (data-model §7); CON-03 adds `sharedIdentity`
   from `iCalUId` (CR-F018-03 part A).
2. The check reads interactions with that identity **as the user** (F-006), so one the user may not open is never
   found; if found, it compares the interaction's visible links with the people matched in the user's item.
3. The check runs at open and again at confirm, inside `withIdentityLock(identity)`, an in-process lock that also
   covers the confirm change set; a found interaction means nothing is created.
4. A store-level guard for several backend processes is DEC-F018-08 (before F-011 runs more than one instance).

## Options considered

| Option | Pros | Cons |
|---|---|---|
| **A. Hash + read as the user + in-process lock (chosen)** | No reveal; simple | One process only (DEC-F018-08) |
| B. Store uniqueness key on identity | Holds across processes | Refuses the second user's own interaction when they may not open the first; reveals existence |
| C. A claim record per identity | Holds across processes | An existence oracle across users |

## Consequences

- A user who lost access to an interaction may create a second one for the same source (known limit, spec Edge Cases).
