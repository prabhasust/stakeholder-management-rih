# tasks gate feedback #1

Decisions by the product owner, who also holds the tech lead role under WVR-001.

Base branch (OI-01): the base branch has been merged into this feature branch by a person before this gate, so the catalogue lists general for SYS-011 here. T008 only confirms that; it does not rebase. Change the plan's OI-01 line and tasks.md line 5 and T008 to say so.

The two items the G3 approval told the tasks to carry are added:
1. TS-39 has a case where no environment profile is set: it is treated as a client environment, and start-up is refused when the verifier is the mock-token one or the rule is simulation. Fix T055 so it tests the refusal, not only the settings.
2. The CallerVerifier port identifies itself by a kind field. Add it to the data model and T009, with a test.

Contract check (T001): the default is the offline parse of each contract file, recorded as spectral: not run. Nothing is downloaded at run time. A person or the pipeline runs the full contract check before G5.

P20: record in T095 and in the G4 conditions that no business job may use hold-aside until DEC-F012-02 closes.

Apply every other item under Worth fixing in reviews/tasks-review.md and the findings of analysis.md: correct task-number references; name which caller kind gets which refusal reason in T050; name the rate-limit setting in T061; record the failing run first where a task writes test and code together, and name the expected gaps in T085; T071 asserts its three counts in code; cite ids with their source where two documents use the same id; give hashes in Sources used.

Regenerate analysis.md and the G4 pack so hashes and counts match the current files.
