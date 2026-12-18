# Impact of spec feedback 1 on other artifacts

Only the spec stage exists for F-045: there is no `plan.md`, `tasks.md`, checklist set or analysis to invalidate.

For the plan stage (carry forward, not decided here):

- The suggestion design is per viewer at open time. The plan must not add a job that reads people or issues with no user present (FR-006, NFR-SEC-A11).
- OI-F045-SVC (Catalogue owner and security lead) must be closed before the plan gate passes.
- The privacy-impact run (P-03) is a plan-gate item. REG-004 stays "to confirm".
- The receipt identifier input rule and the two-mocks source list need contract entries (input limits, refusal responses).
- Pack generator and answer key: the new FR-022 cases (rejection hides for everyone, later-added person or issue, wrong-form identifiers, administrator adding a real source).
- OI-02 stays open with its owners.
- `checklists/requirements.md`: still holds; no new `[NEEDS CLARIFICATION]` marker.
