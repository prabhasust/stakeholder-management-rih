# Contract — interaction screens (web; FR-013 to FR-028, FR-035)

**Ready for review.** What each F-016 screen shows and does, built on F-013's building blocks and F-010's shell, with
no new package. All wording is **Proposal** (DEC-F016-11), plain English at about Year 8 (NFR-UX-09); dates "27 Nov
2026", times "9:00 am" Canberra time; the word "scope" never shown (FR-028). Every action button is a hint from
`interactionActions`/`allowedActions`; every door decides again.

Paths (F-010 navigation item `interactions`, `ownsSubPaths: true`, CR-F016-04): `/interactions/<id>` (record page),
`/interactions/new?person=<id>` (form, pre-linked), `/interactions/<id>/edit`, `/interactions/removed?removal=<kind>`
(restore list).

## UI-01 Interaction record page (FR-018)

F-013's record header for table `interaction`, in one card with the actions at its right (design-system.md 12.1):
the type icon, subject (the one large title), type word, status pill (icon + word: "Draft" / "Confirmed"), key facts
(date and time, owner) and the `SensitivityBadge` on a restricted record. Sections: **People** (the "Participants and
roles" table: each person once, organisation name on the day, a `RoleChip` per role); **Summary**,
**Decisions**, **Outcomes**; **Notes** and **Stakeholder views** (`MaskedValue` "Hidden" when masked — never empty);
**Topics** (retired ones still shown, with "(retired)"); **Source** ("View source" button, UI-06). Action bar:
"Edit", "Confirm" (owner, draft), "Soft delete" or "Archive" (UI-04), "Restore" (removed, from UI-05), and the
follow-up places "Add commitment", "Add issue", "Add risk" (shown only when filled and allowed, FR-025). No delete.

## UI-02 Interaction form (FR-013 to FR-016, FR-024)

Fields: Type (active types only), Date and time (required), Subject (required), People grid (person search through
F-014 `searchStakeholders`; for an external person only stakeholder-side roles, for an internal person only
client-side roles; one row per person and role; a second role adds a row), Summary, Notes, Decisions, Outcomes,
Stakeholder views (each its own box), Topics (active only; a chosen one is a removable chip, design-system.md 12.4), Source (choose from the documents you may open, newest
100, or paste a document link, or paste an Outlook link to an email or event), Team (shown as "Team", the user's teams only; FR-028) and Sensitivity
(levels the user is cleared for). Next to Notes and Stakeholder views: "Keep this professional and factual. Write
only what you would be happy for the person to read." (BRU-14, **Proposal**). Save → Draft. Each save sends one
`Idempotency-Key` per action (F-013 form rules). The fields sit in titled sections and the action bar stays at the
foot of the window (design-system.md 12.3, 12.4).

## UI-03 Confirm (FR-021)

"Confirm interaction" on a draft, for its owner: one action. Refusal messages name the rule (UI-07 M-05 to M-07).

## UI-04 Remove and restore (FR-035)

"Soft delete" (shown when `maySoftDelete`) and "Archive" (when `mayArchive`) each open a confirm step: "This takes
the interaction out of every list and timeline. It is kept, and a {role word} can restore it." with "Soft delete" /
"Archive" and "Cancel". "Restore" (when `mayRestore`).

## UI-05 Restore list (FR-035 Proposal; G2 condition 1)

Reached from `/interactions`, which in F-016 shows only the restore-list link(s) the user's rights allow and, for
anyone else, F-010's "not ready yet" text (no interaction list is required by the spec; **Assumption**, smallest
change). Titles: "Soft-deleted interactions" or "Archived
interactions"; F-013 list of `RemovedInteraction` (subject, date, type, removed on), each with "Restore". Empty:
"Nothing to restore."

## UI-06 View source (FR-023)

A panel on the record page. `opened`: title, date, from or organiser, document type, and "Open in Outlook" /
"Open in SharePoint" when `openUrl` is given. Other outcomes: UI-07 M-10 to M-13. Nothing else on the page changes.

## UI-07 Messages

| Id | When | Words |
|---|---|---|
| M-01 | timeline loading | "Loading the history…" |
| M-02 | timeline busy (429) or unavailable (503) | "The hub is busy right now and can't show this history. Try again in a minute." + "Try again" |
| M-03 | timeline empty | "No interactions yet." (logging is the record header's "Log interaction") |
| M-04 | organisation roll-up incomplete | "This history covers the first 300 people in this organisation and its units." |
| M-05 | confirm: link without a role | "Each person needs a role before you can confirm. Add the missing roles." |
| M-06 | confirm: no internal person | "Add at least one person from your organisation before you confirm." |
| M-07 | confirm: no external person | "Add at least one stakeholder before you confirm, or choose a type for internal meetings." |
| M-08 | not allowed to log or change | "You can't log or change interactions with your role. Ask your team lead if you need to." |
| M-09 | conflict (412) | "Someone changed this interaction first. Nothing was changed. Reload to see their change." + "Reload" |
| M-10 | source not yours | "You can't open the original. {ownerName} can." |
| M-11 | source gone | "The original is no longer available." |
| M-12 | source unavailable | "The original can't be opened right now. Try again later." |
| M-13 | document not openable | "You can't open the original. It may have been removed, or you may not have access. Ask {ownerName}." |
| M-14 | field required / not on list / retired | "{Field} is needed." / "Choose a {field} from the list." / "{Value} is no longer used. Choose another." |
| M-15 | source not openable on save | "You can't open that source right now, so it can't be added. Check the link or choose another." |
| M-16 | save busy / outcome unknown | F-013's save messages ("The hub could not save this change. Nothing was changed. Try again." / "The hub could not confirm the change. Open the interaction again to check."); on the edit form, outcome unknown also offers "Reload" |
| M-17 | access log unavailable | F-013's `log_unavailable` words |
| M-18 | remove or restore not allowed | "Only a {role word} can do this." |
| M-19 | restore list empty | "Nothing to restore." |

`{role word}`: "S&E lead" for soft delete, "data steward" for archive (FS 2.2 role names in plain words).

## Sources used

As `plan.md` "Sources used".
