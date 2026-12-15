# tasks gate feedback #2

G4 (tasks) returned a second time for F-020 by the coordinator agent (claude-coordinator), product owner delegate under DLG-001, 10 Dec 2026.

Blocking (review pass 2): lettered task ids (T016a, T033a, T037a, T037b, T037c) are not read by governance/scripts/check_traceability.py, which matches T followed by 3 or 4 digits and a word boundary, so five tasks are untraced and their commits could not use the T### form. Give every task a plain three-digit id (renumber in order, or use free numbers after the last task), and update every reference to them in tasks.md and analysis.md.

Also (Worth fixing of pass 2): T033a (new number) is green at T044, where the refused confirm is built, not at T034; and update the analysis traceability and task-count statements after the renumbering. Change nothing else.
