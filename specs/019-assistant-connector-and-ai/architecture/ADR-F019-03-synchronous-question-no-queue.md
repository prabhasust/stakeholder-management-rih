# ADR-F019-03: A question is a synchronous read with a 28-second budget, not a queued job (deviation from IA-07)

**Status:** Proposed (architect accepts the IA-07 deviation at G3). **Date:** 2026-12-05. **Source:** IA-07; FR-006, FR-008, FR-009; D12; NFR-ARC-01; NFR-PERF-05; research R-04.

**Context.** IA-07 asks that anything that can take more than a few seconds be accepted, queued, processed and notified. A generative answer can take several seconds.

**Decision.** The BFF answers the question in the same request, within a 28,000 ms budget (under NFR-PERF-05's 30 s), and never queues it.

**Why.** A queue, an outbox or a pending-answer store would hold the question text, and later the answer, in a hub component, which FR-006, D12 and NFR-ARC-01 forbid. Nothing is written that must not be lost: the question is a read, safe to ask again.

**Consequences.** The caller always gets an answer, a decided outcome or a shared error before the budget ends (FR-009). The web app (F-028) shows a waiting state. If the architect refuses the deviation, the alternative needs a baseline change for a hub store.
