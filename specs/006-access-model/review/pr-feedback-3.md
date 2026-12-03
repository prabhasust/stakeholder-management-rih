# pr gate feedback #3

PR feedback 3 (product owner, also tech lead, security lead, architect and compliance owner under WVR-001). Not approved, for one reason only: review pass 3 blocking 1. A repeat whose body fails the input check gets the kept reply with no access decision (access-report-export.ts refusalBeforeExportReplay, access-settings-routes.ts refusalBeforeSettingsReplay). Everything else in pass 3 is accepted. Work in the foreground (never a background subagent). Change nothing else.

Fix, test first:
1. A repeat is decided BEFORE its body is checked: run the caller's role decision for the route against the current settings first (the export decision needs the body only for logQuery in the refusal entry: log the query as "unreadable" when the body fails its check). A refused repeat is refused 403 and logged as usual. An allowed repeat whose body fails its check gets that 400, never the kept reply. An allowed repeat with a valid body gets the kept reply. Failing tests first, for both routes: export, remove the reviewer mapping, replay the same key (a) with the same body, (b) with an undeclared property; and a settings change, remove the role, replay with no If-Match. Expect 403 and one refused entry in every case, and no CSV page or kept settings reply.
2. Reword the stale comments: idempotent-replies.ts line 4 and implementation-notes.md line 786 say "decided again, then replayed".

Decided: a refused repeat is logged on every repeat (fail closed, as pr feedback 2 item 1 said). The contract text "is not logged twice" applies to allowed repeats; F-049 aligns the contract wording.

Do not run npm run generate and do not change the generator or any seed: the GEN-009 review record is being written now. No commits (the coordinator commits). Run build, test, lint and type-check, and refresh the G5 pack.
