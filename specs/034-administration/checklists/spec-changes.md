# Changes made to spec.md at the plan stage

None. `spec.md` is not edited at this stage; it is the G2-approved version (`b3e4a85065f038092e570a19eb6c4e8ee7efa27f85f60cc331bbea219109ef48`).

Readings the plan applies without changing the text, for the approver to confirm at G3. Parts of the spec the plan does **not** meet are listed in `plan.md` "Not met by this plan".

| Spec text | Plan reading | Where |
|---|---|---|
| FR-017: "F-006's sender sends only record.read, record.export, access.denied and permission.change today" | Out of date. The sender also sends `admin.action` for a settings repair (Observed). CR-02 is still needed for allowed admin creates and edits | research R-12 |
| FR-025, FS §8.4: counted states Open, In progress, Done | The pack's stored `overdue` status is an Open or In progress commitment past due (FS §8.4 "shows Overdue"), so it is counted | research R-09, DEC-F034-08 |
| FR-024: "Use, every pilot user active each week" as a changeable target | A percentage that stays 100 until the product owner decides otherwise in writing; met only when M > 0 and N = M (FR-025) | DEC-F034-09 |
| FR-008: "The full list, retired values included, MUST be returned only to the hub administrator" | Met as written (G02 option B, plan feedback 1) | CR-13 |
| FR-009: every non-access setting changeable | `ai.enabled` is shown, not changed, here (not met for that key) | plan feedback 1, B4 |
| FR-010 limits | Description 1,500, suggested question 300 characters, so old and new values fit the log | `data-model.md` §4 |
| Edge case: access settings unreadable, lists and settings open to read | Not met: every admin door refuses | plan feedback 1, B10 |
