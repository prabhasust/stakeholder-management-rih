# ADR-F019-04: The AI query entry is one `ai.query` security event plus one `ai-query` access-log entry, joined by the request id

**Status:** Proposed (architect; security lead). **Date:** 2026-12-05. **Source:** FR-007; NFR-SEC-L01, NFR-SEC-L03, NFR-AI-13; FS-ACC-08; research R-08. **Change request:** CR-F019-02.

**Decision.** For every question, whatever its outcome, the BFF writes exactly one F-008 `ai.query` security event (user, time, result, `step=<aiOutcome>`, `door=assistant`, `requestId`, `rows`, and `permissionTest=failed` only for `denied`) and exactly one F-006 access-log entry with action `ai-query` (acting user, request id, outcome, `recordIds` = the cited sources, `recordCount`, `detail aiOutcome=<aiOutcome>`). Neither holds question or answer text. If either cannot be written, the caller gets `503 unavailable` and no answer (F-006's fail-closed log rule).

**Why two.** F-008's event shape holds one record and short detail values (≤ 64 characters, ≤ 512 in all), too small for the list of source ids; F-006's access log is the hub's "who saw what" record and has `recordIds` (≤ 4,000 characters, about 100 identifiers). An answer has at most 167 sources (CR-F016-10), so over 100 the one AI query entry is written as two linked parts (`partNumber`, `partCount`). The alert path (SYS-011 rule `ai_permission_test_failure`) needs the event.

**Consequences.** Additive change to F-006's access-log schema: action `ai-query`, detail key `aiOutcome` (CR-F019-02). The compliance reviewer reads both through F-006 and F-008's existing views.
