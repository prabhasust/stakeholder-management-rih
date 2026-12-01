# pr gate feedback #1

Restart decision (G10) and code-gate feedback by the product owner, also holding the tech lead role under WVR-001. The stop notes of 2026-12-01 are closed.

The build is not finished: 20 of 141 tasks are ticked. Continue implement from the first unticked task (T019) and work through the list in order, test first. Do not stop to ask whether to continue or to split the work. Stop only where the tasks say to: at T104 until F-048 is merged and this branch has taken the base branch, and at T125 until the named reviewer records the directory review. If T104 is reached first, finish every task that does not depend on it, then stop and say so.

Commits: the driver commits the work when the feature is merged; the build agent does not commit. Keep implementation-notes.md listing the files each task changed, so the change can be read task by task.

Fix these findings from reviews/pr-review.md as you go:
1. T013 secret store: remove the code, watch the test fail, restore it, and record the failing run.
2. environment-profile.ts: create the schema validator in strict mode, and resolve the schema path from the file's own location, with a plain message when the file is missing.
3. create-local-certificate.ts: check the certificate's expiry and make a new one when it is close; give a plain message on a certificate error.
4. run-manager.ts: refuse with an error when the manager is at its limit and holds only the default run.
5. mock-token-verifier.ts: say in the header comment that it accepts any audience and each caller judges it.
6. implementation-notes.md: state which task produced the change to docs/architecture/architecture.md, and that the second half of T017 lands with T022 and T028.
7. The test configuration excludes .sdd/ as well as tests/e2e/, so a run in the main folder does not collect tests from feature worktrees.

Write the How to read this change note and the G5 pack when the last task is done.
