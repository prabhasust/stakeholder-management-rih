# tasks gate feedback #1

Decisions by the product owner, who also holds the tech lead and test lead roles under WVR-001.

Base branch: the base branch has been merged into this feature branch by a person before this gate, so WVR-002 names F-048 here. T001 only confirms that.

Task fixes:
1. T058 forbids only numeric literals that appear as a target in the required-values table. Exit codes 0, 1 and 2 are allowed.
2. T005 names the one function in office-holder-list.ts that may read the clock. It is used only for the list-date checks and its value is never written to an output. No argument is added to the command.
3. T062 adds the integrity rules of data-model section 1.4 to the checks the reconciliation makes, so T060 has code to test.
4. T046 needs T045, or rule 5 moves to T051.
5. The Dependencies section says that the seed tasks of F-004 need this feature merged first.
6. T078 records DEC-18 (365 days) as decided, and the plan and the generator contract say decided, not proposed.

T073 and T074 (audit records from the template) stay.

Apply every other item under Worth fixing in reviews/tasks-review.md and the findings of analysis.md.

Regenerate analysis.md and the G4 pack so hashes and counts match the current files.
