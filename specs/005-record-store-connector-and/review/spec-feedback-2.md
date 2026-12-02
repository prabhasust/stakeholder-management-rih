# spec gate feedback #2

Decisions by the product owner, who also holds the security lead and compliance owner roles under WVR-001. Record each in spec.md as a decision with owner and date.

N1, one rule for scope and sensitivity:
- A record with no parent that is sent without a scope or without a sensitivity level is refused. Scenario 14 applies to these records only.
- A record that belongs to a parent takes its scope and sensitivity from the parent. A value sent that differs from the parent's is refused with bad data. A child is never more visible than its parent.
- A link takes the stricter of its artefact's and its person's scope and sensitivity, so a link to a restricted person is not findable by anyone who may not see that person.
Make Story 2 scenarios 14 and 15, FR-014 and the edge case agree, and add a scenario for a child sent with a different value and one for a link to a restricted person on a general interaction.

N2, canary minimum: at least one canary in each record kind that has a free-text field, at the most restricted sensitivity level and in each ring-fenced scope. Links have no free-text field: for links, a link to a canary-bearing restricted artefact counts, and the test checks that the link is not returned. Name the placeholder scopes that count as ring-fenced, as A-02 lists them. Update scenario 17, FR-038, SC-002 and Q1.

Also: put Story 3 scenario 9 on its own line. Regenerate the G2 pack and the requirements checklist so they match the current files.
