# ADR-F029-04: The name check reads, as the user, only the people that user may open, and matches full names

**Status:** Proposed (G3). **Owner:** architect; security lead; compliance owner for the remaining risk (OI-08). **Date:** 2026-12-20.

## Context

Decision SF2 B7 says the question and the reply are each checked for a person's name against only the people the asking user may open, read as that user. There is no wider read and no service-identity read. Matching is by full name and recorded alternative names, ignoring case, and anything else is the stated limit, OI-08. **Observed**: the person record (`contacts`) has `firstname`, `lastname` and `fullname` and **no alternative-names field** (F-005 records contract lines 774-800). The pack holds 106 person rows (`seeds/sys-006.json`, re-checked at G3 round 1).

## Decision

1. For each interface question that passes IFC-08 and the switch, the route reads the `fullName` of every `person` record through F-006's records gateway, **as the user**, paging with the gateway's cursor. The list is held only for that request.
2. NCK-02: the match ignores letter case and needs whole words. Whitespace in a name matches one or more spaces.
3. The same list is used for the question (IFC-10) and for the reply's text and titles (RCL-08).
4. No alternative names are matched in this build, because none are recorded. The check reads such a field if a later feature adds one (DEC-F029-05).
5. A failed read: for the question, 503 `unavailable` and nothing is sent; for the reply, `restricted` (fail closed).

## Consequences

- A person the user may not open is never read, so the check cannot reveal them. A question naming them and a question naming an invented person behave the same (T-NAME-02).
- **Accepted trade-off (Decision SF2; G2 approval note):** a source title that names a person the asking user may *not* open is not caught by RCL-08. If the user may open that source, its title is delivered. The privacy assessment names this case (D12 §2, R-29-02). Such a title can only belong to a record the user may open (SCK-02).
- **Cost and size (G3 ruling 5; data-model NCK-06, NCK-07)**:
  - One read per request, as the user, paged at 100. The pack's 106 people are two pages. **ASSUMPTION**: a user may open at most 5,000 people in production, which is 50 pages. No baseline figure gives a record volume.
  - The read **does** count towards the time NFR-PERF-05 measures: it runs before F-019's 28,000 ms budget starts, so the worst case for one question is 5,000 ms plus 28,000 ms. The 90% target is judged in P-01.
  - **Stop rule**: if a cursor remains after 50 pages, or the read has not finished in 5,000 ms (DEC-F029-13, **Proposal**), the read has failed. It never matches on part of a list. The question gets 503 `unavailable` with nothing sent. The reply check treats a failed read as class `restricted`, so the caller gets the fixed `ask_in_hub` reply. Either way nothing is answered (fail closed).
  - **Log entries**: it is a list read through F-006, so F-006 writes its normal read entry for the person rows returned. The count is pinned by T-NAME-04. No AI query entry comes from it.
- Not caught (OI-08): a given or family name alone, misspellings and nicknames. The privacy assessment judges this before anything leaves simulated mode.

## Alternatives considered

- **Read all people with a service identity and match more widely**: reveals hidden people by behaviour. Rejected by Decision SF2 B7.
- **Fuzzy matching**: not testable as an exact rule (SF2 replaced the earlier "treat as a name" wording for that reason).
- **Add an alternative-names column now**: a store schema change beyond this feature's scope. A later register feature may add it.

## Sources

F-029 spec FR-007, Decision SF2 B7, OI-08 (`0e69d7cda069`); spec feedback 2 (`f568bf71a300`); F-005 records contract; F-006 records gateway.
