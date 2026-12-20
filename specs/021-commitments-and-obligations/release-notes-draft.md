# Release notes (draft) — F-021 Commitments and obligations

**Needs input.** A draft for the product owner; it is read against `spec.md`. It says what a user sees and what is carried to other
features. Nothing here is a promise about delivery dates. Synthetic data only (pack 2.15.0).

## What a user sees

- **Commitments** is a built menu item (it was a "coming soon" page). The list shows the commitments you may open, with **Overdue** and
  **Due soon** pinned first, and can be switched to a **board** (Open, In progress, Overdue, Done). A card moves with "Move to…" from
  the keyboard or by dragging; a move to Done asks for the closure note first.
- A **commitment's page** shows its due date, status, owner and who it was made to, the people (owner, consulted, informed, linked
  people), its history and its source interaction. You can mark it done (a closure note is needed), cancel it (a reason is needed),
  reopen it, change its owner, say who is consulted and informed, link people, and soft delete or archive it (by role). A removed
  commitment can be restored from **See removed commitments**.
- A commitment can be created from the form, from an interaction's follow-up ("Add commitment"), or from the quick create.
- **Overdue** looks the same everywhere (colour, icon and the word): the list, the board, the page, a person's list, an organisation's
  list, the timeline and Home.
- **Home** has a hero line ("6 commitments due this week"), a **Due soon** card and a **Check commitments** tile, for people who may
  open the list.
- A **person's and an organisation's page** have a **Commitments** tab ("Open commitments only" on at first), and the **Next steps**
  quick link opens it.
- The commitment timeline entry shows on a person's or organisation's timeline.

## Pack 2.15.0

64 named commitments and 20 refusal and schedule cases, with the commitment answer key (by script). The three stored "overdue" words
are regenerated as open statuses with past due dates.

## The ten change requests on merged features

CR-F021-01 (F-005), -02 (F-006), -03 (F-014), -04 (F-010), -05 (F-051), -06 (F-012, only if DEC-F021-01 is taken), -07 (backend
routing), -08 (F-023), -09 (F-050), -10 (F-048). Each is listed with its reason in `plan.md`.

## Carried to other features (nothing is built for these here)

| Item | Carried by |
|---|---|
| Reminder **delivery** and the 5-minute target | F-032 (reads `dueRemindersOn` only; re-decides recipients at delivery) |
| AI-proposed deadlines | F-020, Release 2 |
| Digest overdue | F-031 |
| "Needs attention" | F-025 |
| The feed | F-035 |
| Leaver reassignment | F-031, F-009 |
| Overdue views in accountability, dashboards, briefing and digest | F-026, F-027, F-030, F-031 (use `packages/commitment-rules`) |

## Open items for their owners

OI-F021-04 (D14 confirmation, compliance owner and security lead), OI-F021-05 (the owner filter and overdue are facts, not profiling,
compliance owner), OI-F021-07 (F-032's plan carries the reminder rules, product owner), OI-F021-09 (glossary terms, glossary owner)
and OI-F021-10 (the roadmap owner updates `features.yml`).

## Known limits in this build

- "Made to" shows "Hidden" for a commitment whose source interaction the user may not open, and cannot say "none" (blocked on a change
  request for F-016's `hasHiddenLinks`; see the notes).
- Sandbox checks are not yet run (`sandbox-handoff.md`).
- The speed targets are not claimed: the 95th percentile measures are deferred under WVR-PERF-01.

## Sources used

| Path | Version | Hash (first 12) |
|---|---|---|
| `specs/021-commitments-and-obligations/spec.md` | as in the branch | not computed |
| `specs/021-commitments-and-obligations/plan.md` | as in the branch | not computed |
