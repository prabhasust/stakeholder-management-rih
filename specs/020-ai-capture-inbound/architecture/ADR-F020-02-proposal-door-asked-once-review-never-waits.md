# ADR-F020-02 — A separate proposal door, asked once on first opening; the review never waits (IA-07 deviation)

- **Status:** proposed (the architect accepts the IA-07 deviation at G3). Date 2026-12-10.
- **Requirements driving it:** FR-002, FR-008, FR-024, FR-026; NFR-PERF-02 (page within 3 s without waiting for the proposal), NFR-AVL-10; D12, D19, NFR-SEC-A11 (no work without a user).
- **Context:** IA-07 asks that work taking more than a few seconds be queued and notified. A proposal can take up to CON-11's 28,000 ms budget. Q3 says the hub asks only when the user first opens the item, in their session; NFR-SEC-A11 and D19 forbid asking with no user present, so a background job with a service identity cannot ask.
- **Options considered:**
  1. **Ask inside F-018's `openCaptureItem`.** The review would wait for the assistant (breaks FR-008, NFR-PERF-02). Rejected.
  2. **Queue the request and poll (IA-07).** A queue would hold the source text in a hub component (FR-018: no copy beyond the stored proposal) and would run without the user's token, or keep it (NFR-SEC-A11). Rejected.
  3. **A separate door `requestCaptureProposal`, called by the screen after the review loads, synchronous within the 28,000 ms budget (chosen).** The review is already usable; the door's own reply carries the proposal or a state; a second caller during the call gets `preparing` at once (per-item lock in the process, DEC-F018-08's one-process limit) and the claim on the item (`If-Match`) guards against a second process.
- **Decision:** option 3.
- **Consequences:** security - every call as the signed-in user; no stored token; data - nothing kept but the stored proposal; run - the in-process lock holds only within one process (the same limit F-018 records as DEC-F018-08, open until F-011); support - a request cut short is recovered at the next opening (`data-model.md` §5.3).
- **Reversal:** remove the door and the screen's call; capture works as F-018 built it.
- **Sources:** `integration-architecture-standard.md` 2.7.0 IA-07; ADR-F019-03 (same reasoning for questions); F-018 DEC-F018-08.
