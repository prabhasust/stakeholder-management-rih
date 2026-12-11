# ADR-F020-04 — Confirm in two phases: F-018's change set first, then accepted commitments and log outcomes as idempotent follow-ups

- **Status:** proposed (the architect accepts at G3). Date 2026-12-10.
- **Requirements driving it:** FR-013, FR-016, FR-021 (exactly one commitment per accepted draft; none from a failed confirm), NFR-INT-03; P11 ("retry background work without losing items"); F-018 plan feedback 1 B3 and plan feedback 2 N2 (60-write change set; do not raise the store limit).
- **Context:** F-018's confirm change set is already sized to 60 writes (1 interaction + ≤ 27 links + ≤ 10 topics + item + rate record + waiting attachment references; F-018 data-model §9). One accepted commitment with the interaction's people linked is up to 29 writes (F-021 S4). Log outcomes are up to 52 row updates, by a different identity (DEC-F020-02), which cannot share the user's change set.
- **Options considered:**
  1. **Everything in one change set.** Exceeds 60 with one commitment and 27 people; mixes identities. Rejected.
  2. **Write log outcomes and commitments before F-018's set.** A failed confirm would leave commitments and "accepted" outcomes for an interaction that does not exist (breaks FR-021 and FR-016's "once recorded, never changed"). Rejected.
  3. **Two phases (chosen).** Phase 1 is F-018's set, which also writes `aiProposal: confirming` with the pending work (outcomes and complete accepted commitments; ≤ 7,040 characters, data-model §2.1). Phase 2 runs straight after, under the user's attachment lock: one change set per commitment (fixed id, uuid v5 of item and row), then one set of outcome updates by the log writer, then `aiProposal` emptied. Each step is idempotent; a failed step is retried by `finishCaptureFollowUps` from the session tick, as F-018 retries attachments.
- **Decision:** option 3. If F-021's rules refuse a commitment at phase 2 (a race: for example the owner lost access since confirm), it is not created, its row is recorded `rejected`, and the run reports it (DEC-F020-06; product owner).
- **Consequences:** a confirmed interaction may exist for a few seconds before its commitments; a commitment is never created twice or from a failed confirm; nothing is lost while the user is signed out, because the pending work is on the item.
- **Reversal:** remove the follow-up door and phase 2; drafts can then not be accepted.
- **Sources:** F-018 `data-model.md` §9, ADR-F018-03, ADR-F018-04; F-021 architecture §19.4 S4.
