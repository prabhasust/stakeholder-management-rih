# spec gate feedback #2

Decisions by the product owner, who also holds the security lead and UST platform owner roles under WVR-001. Record each in spec.md as a decision with owner and date.

Log stores: one log store per environment, in that environment's own subscription, and one for the mock hub. No log store is shared. Write this in FR-016 and Story 3 scenario 9. FR-009 is unchanged: the mock hub stays the only shared resource.

Just-in-time elevation to the subscriptions: the eligible, time-limited assignments to the named groups are made by a person in the tenant, not by the hosting description. Record this the way the tenant settings of NFR-ARC-02 are recorded. FR-018 states that the hosting description gives no group a standing write assignment. Correct the coverage rows AZ-07, NFR-SEC-A05, NFR-SEC-A13 and FS-ACC-10 and the pack: F-008 carries CON-14 only. List the tenant-side set-up as an item for the product owner at the next replanning.

Apply both items under Worth fixing in reviews/spec-review.md: the mock hub's deploying identity grants each environment's components read access to the mock key, taking their managed identities from the profile (add to FR-026); the security-event destination of a client profile is a named-reference field, and a value shaped like a mail domain is refused (FR-025, SC-008).

Regenerate the G2 pack and the requirements checklist so they match the current files.
