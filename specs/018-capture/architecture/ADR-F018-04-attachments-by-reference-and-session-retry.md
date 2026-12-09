# ADR-F018-04: Attachments are stored after confirm through CON-05, from a re-read of the mail, with references only while waiting

**Status**: Proposed (G3); references-only is **Decision** (Q5, coordinator under DLG-001, 8 Dec 2026).
**Owner**: architect; privacy and compliance owner for the two "none lost" exceptions. **Date**: 2026-12-08.
**Feature**: F-018.

## Context

FR-021 to FR-024: attachments go to the folder for the interaction's scope and sensitivity with that folder's label,
only through CON-05, with no label call of capture's own; when the document store is down the interaction is saved and
each attachment is stored exactly once later, reading it again from the user's mailbox as that user; no content is
held; time signed out uses no retries. F-007 Q3: CON-05 keeps no queue. **Observed**: `storeDocument` stores once by
`hubDocumentId` and applies the label on every call.

## Decision

1. At confirm, one waiting reference per kept storable attachment, in the confirm change set (no content). Those that
   do not fit are held as keys on one remainder row in that same set, and written by follow-up change sets after the
   commit, by confirm or by the session retry (data-model §9.2). A reference's id comes from the item and the
   attachment, so writing it again cannot double it.
2. Then at most 10 attempts, the rest at the next ticks: `readAttachment` (CON-02) → `storeDocument` (CON-05) with the reference's
   `hubDocumentId`, target = the interaction's scope and sensitivity read now.
3. Retries on `retryWaitingAttachments` (session tick), at most 10 per request (DEC-F018-06). A service that is
   unavailable, slow or throttling never ends them: 10 minutes apart, then one support alert at the 8th attempt and
   hourly after it. Any other failure is counted, and the 8th is final. The attempt at confirm and a tick's retry take
   the same per-user lock.
4. "Label not applied" → shown so to the owner, retried by repeating `storeDocument`; support alerted at the first
   such result (G2 carried item); no content in any alert.
5. The `srih_document` row (id = `hubDocumentId`) is created, associated with the interaction and the reference
   archived in one change set, only when the label is applied; until then the owner alone sees the file through their
   waiting reference.
6. Email gone → `email_gone`, the user told on the interaction. An interaction the user can no longer open → not stored,
   support alerted (P-18). A reference the user can no longer read is never retried (known limit, P-19).

## Options considered

| Option | Pros | Cons |
|---|---|---|
| **A. References + session retry (chosen)** | No content held (P20); as the user (Q2) | Waits for the user to be signed in |
| B. A queue with the file content | Stores sooner | Holds content (P20, Q5 breach) |
| C. Background retry | Independent of sign-in | No user token (Q2 breach) |

## Consequences

- Two exceptions to "none lost" (NFR-AVL-11) go to the privacy and compliance owner (privacy assessment).
- CON-05 and CON-12 are unchanged.
