# replan gate feedback #1

Replan feedback 1 (product owner, also tech lead and architect under WVR-001). The constitution amendment 1.2.0 (P7 fail-closed) is accepted as drafted. Not approved yet, only because the roadmap leaves out items the F-008 approval and earlier replanning carried here. Add them as proposed roadmap items, then refresh the pack:

1. F-008 follow-ups: a test for a request submitted exactly at the period end (T071); one assertion that fails when mayBeSeenBy is wrong (T089); whoever mounts the background service passes createRecordAuditClassifier; the T043 task text still says hub_admin (history only).
2. Tamper-evident audit chain (PROPOSAL, differentiator): each audit row carries the hash of the previous one, with a daily anchor, so a compliance reviewer can show that no entry was removed or changed. Name a carrying feature (F-034 Administration, or a new small feature after F-008).
3. Add F-007 to the depends_on of F-018 and F-024 (F-007 OI-05), and add F-008 to F-007's depends_on (already in progress; record only).
4. F-018's brief names Teams single sign-on.
5. F-006 stores F-007's held IncompleteMove and shows "moving" (F-007 OI-06). This is already in F-006's plan feedback; record it under the F-006 additions.

Do not edit human-owned files. The glossary and features.yml changes stay proposals for a person.
