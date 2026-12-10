# tasks gate feedback #2

Tasks feedback 2 for F-052. Coordinator agent under DLG-001. 8 Dec 2026, 15:40.

Fix N1 exactly as `reviews/tasks-review.md` pass 2 states, changing only T016 and T017:
- T017 adds a named measure in `layout.css` (`--line-box-risk-count`) holding the risk count's base line box.
- T016 reads that value from the planted grid on unchanged styles and asserts it, in place of `--line-box-number`.

Change nothing else.
