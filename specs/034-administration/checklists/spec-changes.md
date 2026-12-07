# Changes made to spec.md at the plan stage

None. `spec.md` is not edited at this stage; it is the G2-approved version (`b3e4a85065f038092e570a19eb6c4e8ee7efa27f85f60cc331bbea219109ef48`).

Readings the plan applies without changing the text, for the approver to confirm at G3:

| Spec text | Plan reading | Where |
|---|---|---|
| FR-017: "F-006's sender sends only record.read, record.export, access.denied and permission.change today" | Out of date. The sender also sends `admin.action` for a settings repair (Observed). CR-02 is still needed for allowed admin creates and edits | research R-12 |
| FR-025, FS §8.4: counted states Open, In progress, Done | The pack's stored `overdue` status is an Open or In progress commitment past due (FS §8.4 "shows Overdue"), so it is counted | research R-09, DEC-F034-08 |
| FR-024: "Use, every pilot user active each week" as a changeable target | A percentage, default 100; met when M > 0 and N/M ≥ target, which at 100 is FR-025's N = M | DEC-F034-09 |
| FR-008: "The full list, retired values included, MUST be returned only to the hub administrator" | Conflicts with F-014 FR-017. Raised as G02; interim: not met, not claimed | `review/G02-FR-008-vs-F014-FR-017.md` |
