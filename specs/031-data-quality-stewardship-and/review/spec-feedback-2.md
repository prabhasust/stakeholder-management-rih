# spec gate feedback #2

Spec gate decision for F-031, spec review pass 2, product owner (also security lead and compliance owner under WVR-001), 8 Dec 2026. **Not approved.** Fix the blocking finding as decided below, apply both "worth fixing" items, then return to this gate.

## Blocking
- **B6, the digest and the change history: option 1. The digest does not read the change history.**
  - The digest reads three dates from the records themselves, at each record's own class: when an interaction was confirmed, when the record was last changed, and when it was last recertified.
  - This replaces the "from the hub's change history" wording of feedback 1 B5 and the Q8 default. No business-user route to the history is added, so F-014 DEC-F014-13, T-21 and P-04 stand, and OI-F014-08 stays as it is.
  - Use a date field that already exists where one does. The plan must list every new field, each with an ADR and a G3 change request.
  - Update Q8, FR-017, FR-018, OI-09, the "Data and classification" change history row and G2 pack 5.1 to say so.

## Worth fixing: both accepted
- **Group-to-role mapping (FR-016, Reviewer note 1, OI-04):** add the mapping to OI-04 and Reviewer note 1.
  - The job must use the same mapping the hub uses at sign-in (F-006 FR-012, the `identity.hubGroupRoles` setting), so an administrator's change applies from the next digest.
  - The job must not use the environment profile's copy.
  - How the job reads the setting is decided at plan.
- **Story 6 scenario 5:** name each kind the digest shows: confirmed, changed and recertified. Never a generic "updated" in its place.

## Tests (WVR-E2E-01)
Planning only; no test suites.
