# plan gate feedback #1

Decisions by the product owner, who also holds the tech lead, test lead, architect, security lead and compliance owner roles under WVR-001. Record each in the plan's decisions table with owner and date, tick the checklist item it settles, and make every design file agree. Where a decision changes the spec, change spec.md, list it in checklists/spec-changes.md, and cite the current spec hash everywhere; the spec is re-approved at this gate.

CHK001: option A. Amend FR-014: the committed pack and every automated build of the committed pack screen against the test list. Amend FR-015: the pipeline rule applies to real lists; an invented stand-in list made at test run time is allowed in automated tests. Add the DEC row for it.

CHK008: option A, with CHK029 option B (a warning when the list date is older than an age the data designer sets; the warning prints a date and an age, never a name).

CHK013 and CHK014: option B. E is 8 of the 12 Evoenergy accounts; the top quarter of engagers hold at least 45% of interactions; at least 2 engagers hold at most 2%. Change the FR-003 wording to match.

CHK015: option C. The year-end rate is at most 20% of the average, as SDS 7.2 says. The two stakeholder rules stay as R6 has them, recorded as a coarse check at Local size with the tight figures checked at the Pilot pack.

CHK022: option A. A minimum name pool per background group is a counted test; the limit stays 25. The figures are approved as the plan proposes them.

DEC-01: yes. WVR-002 covers the invented static content F-048 writes, because F-048 builds the Local size of the same pack F-003 started. The waiver text is amended on the base branch to name F-048. The same controls apply: every item in the audit trail as pending review, and no client sees the content until the conditions of manifest decisions 4 and 5 are recorded at F-036.

DEC-02: accepted. DEC-03: accepted. DEC-04: approved with the values above. DEC-05: option A. DEC-06: option A. DEC-07: carried to F-036. DEC-08: accepted; F-048 adds the name lists. DEC-09: accepted. DEC-12: accepted.

DEC-10: screening against real names gets its own entry in the privacy assessment. It is not in force in this build, because no real list is used (manifest decision 5); it applies when a supplied list is first used. The F-003 assessment is updated as drafted.

DEC-11: the proposed glossary terms are accepted. The glossary is human-owned: list the change as an open item for a person to make before G5.

Supplied-list report: a report from a supplied-list build carries one total of rejections, never a count per form.

Review fixes: apply every item under Worth fixing in reviews/plan-review.md. In particular: the checkout check resolves symbolic links first, with a refusal test for a link from outside into a checkout; every open item has a row in the plan's decisions table.

Note in the plan that F-004 builds its directory records from the name lists this feature adds, so F-004's seed tasks need this feature merged first.

Regenerate the G3 pack and the checklists so hashes and counts match the current files.
