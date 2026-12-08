# ADR-F018-03: Confirm writes through F-016's write path with a capture-only source acceptance, in one change set

**Status**: Proposed (G3); the meeting-source rule is **Decision** (N1, coordinator under DLG-001, 8 Dec 2026).
**Owner**: architect. **Date**: 2026-12-08. **Feature**: F-018.

## Context

FR-016 requires one Confirmed interaction under F-016's rules, with the source kept, and a narrow change to F-016's
write door: a `calendar-event` reference is accepted only from the confirming user's own capture item, without a
calendar read; any other route keeps today's refusal. FR-018 and FR-030 require all or nothing. CR-F016-01 part F gives
change sets of up to 60 writes. **Observed**: F-016's `checkSource` answers `not_openable` for every calendar event.

## Decision

1. F-016's create-and-confirm writes are extracted, unchanged in behaviour, into `confirmedInteractionWrites(input,
   owner, SourceAcceptance, sharedIdentity)` (`contracts/capture-ports.md` §3).
2. F-016's own doors pass `checked-by-f016` only. Capture passes `own-capture-item` (after checking the reference
   equals its own `new` item's), `checked-by-f016` for email, or `note`.
3. One change set: interaction (`confirmed`), links, topics, the item (`confirmed`, pointer, values emptied, with
   `If-Match`), the rate record, and the waiting attachment references. Caps of 27 links and 10 topics leave room for
   at least 20 waiting rows; when the kept files need more, one of them is a remainder row and follow-up change sets
   write the rest (data-model §9.2). The store's limit of 60 is not raised and no file is dropped. Attachments are
   tried after the commit.
4. `sourceType` gains `note` (P-14); `viewSource` answers `no_source` for it.

## Options considered

| Option | Pros | Cons |
|---|---|---|
| **A. Shared write function, injected acceptance (chosen)** | One definition of rules; F-016's door unchanged | A refactor in a merged feature (CR-F018-04 part B) |
| B. Capture calls F-016's HTTP door | No refactor | The door refuses calendar events; two round trips; not atomic with the item update |
| C. Copy the rules into capture | No change to F-016 | Two definitions (P3) |

## Consequences

- F-016's tests must pass unchanged after the extraction (a task gate).
- "View source" stays unavailable for meetings until DEC-F016-09 (OI-11).
