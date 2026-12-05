# Spec changes after G2 — F-017

**Ready for review.** `spec.md` was approved at G2 at SHA-256 `fe2a8e593cfb…` (`governance/approvals/017-outlook-mail-and-calendar/G2.yaml`). Plan feedback 2 (2026-12-05, coordinator agent for the product owner) decided the changes below, so G2 is **stale by design**; G3 re-approves the spec with them.

| # | Change | Why | Effect on requirements |
|---|---|---|---|
| 1 | Heading `### Questions and decisions (Q1 to Q8, spec feedback 1)` added between the "Session 2026-12-05 (spec feedback 3)" text and the Q1 to Q8 bullets | G2 approval note item 1; plan feedback 2 decision 8 (OI-F017-01) | None: text layout only |
| 2 | FR-004 gains: a file attachment larger than the attachment ceiling MUST be refused as "bad data" with no content | Plan feedback 2 decision 6 (DEC-F017-19, the most restrictive option). Without it the plan's ceiling would contradict FR-004's "MUST be returned with its content" | FR-004 narrowed: content above the ceiling is refused, not returned. The value (4 MiB) is a plan Proposal for the architect before G5 |
| 3 | Story 1 acceptance scenario 8 added: an attachment above the ceiling is refused "bad data", no content, no content request | Every requirement needs an acceptance scenario; tested by T-ATT-03 | Adds an observable outcome for change 2 |

**Not changed in the spec, with the reason**:

- **Deletions and the privacy skip (DEC-F017-21, plan feedback 2 decision 2).** FR-008 forbids passing "any part" of a private, confidential or personal event "(subject, body, attendees, location, times)". A delta `removed` entry has no event and no marking, so the connector cannot tell whether a deleted event was private. Passing it with `eventRef` and `changeType` only carries no listed part and no more than a `deleted` change notification already carries under FR-008 and FR-009. **Reviewer note**: if the security lead reads SC-002's "in any part" as covering a bare reference, the spec needs a change request; DEC-F017-21 is for the security lead to confirm before G5.
- **Per-entry notification check (plan feedback 2 decision 1).** Story 3 scenario 2 and FR-009/FR-010 already speak of "the expected client state value and opt-in state the caller supplies"; a per-subscription lookup is how the caller supplies them, so no requirement text changes.
