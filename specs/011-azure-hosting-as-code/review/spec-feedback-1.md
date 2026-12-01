# spec gate feedback #1

Decisions by the product owner, who also holds the security lead, compliance owner, cost owner and UST platform owner roles under WVR-001. Record each in spec.md as a decision with owner and date, and remove every NEEDS CLARIFICATION marker.

Q1: option A. The mock hub is private only, reachable from the custom components of the three simulation environments. Any other caller needs a route the plan lists.

Q2: option B. Security events go to a log store in the UST subscription in an Australian region, and the hub's own security events also go to the security monitoring mock (CON-13). People get access only through UST Entra ID groups named in the profile, with just-in-time elevation and no standing write access.

Q3: option A. Deployment stays out of F-011. F-011 covers only the infrastructure side of AZ-13. Record AZ-12, AZ-13 and NFR-ARC-05 as carried by a deployment feature the product owner adds at the next replanning.

Q4: option B. A profile under environments/ holds a named reference for every real identifier (tenant, subscription, access groups, alert recipients). A person supplies the values at deploy time from a store outside the repository. No real identifier or mailbox address is committed. The check validates the references.

Q5: option B. Network posture is a setting on each environment in a profile (private, or service-restricted). The check refuses a client profile that is not private. The UST simulation environments may be service-restricted, with each such route listed in the plan and the cost of both postures shown in the cost model.

A-05: confirmed as a decision. The mock hub may be deployed only to the UST internal simulation environments (SIM-MCK-02, manifest decisions 2 and 6). The check refuses a client profile that names a mock hub. Record it as a decision, not an assumption.

FR-008: the rule that a UST internal profile naming a Production environment is refused is a product owner decision under manifest decision 6. Label it so.

Review fixes, all to be applied as the independent review describes:
1. FR-003: give the mock hub the same profile fields as an environment wherever a rule applies (tag values, monthly budget and alert recipients, access groups, security-event destination, recovery region, working hours and time zone). State in FR-011 where the mock key is held and how each environment reads it. Add a scenario that refuses a UST internal profile whose mock hub lacks them.
2. FR-003: add a required environment type with its allowed values, say how SIM-DEV, SIM-INT and SIM-DEMO map to them, make FR-008, FR-015 and Story 1 scenario 6 depend on that field, and add a scenario where a Production-type environment with a non-obvious name is refused.
3. Apply every item under Worth fixing in reviews/spec-review.md.
4. Regenerate the G2 pack and the requirements checklist so hashes, counts and questions match the current files.
