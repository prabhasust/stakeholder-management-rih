# UI contract: F-045 policy and consultation watch (1.0.0)

**Status**: Proposal for G3. Screens compose `design/design-system.md` (version 2, theme version 3) §8 components and
the §12.1 record-page pattern only; no new visual pattern is added (P21, design-system §13 rule 2). Code in
`apps/web/src/features/policy-watch/` (FE-01). Types are generated from `policy-watch-bff.openapi.yaml` (FE-04). Every
string below is plain English, never contains the word "scope" (FS 9.6) and never relies on colour alone (NFR-UX-04).
Item text is rendered as text, never as HTML (FE-20, FR-015).

## 1. Routes and navigation

| Route | Screen | Navigation |
|---|---|---|
| `/policy-watch` | Watch list (W1) | New item `policy-watch` "Policy watch" in the `engagement` group of `packages/navigation-catalogue` (CR-F045-09), shown to every hub role that may see watch items |
| `/policy-watch/<id>` | Watch item page (W2) | From a row of W1, or a linked item on an issue or person page |
| `/issues/<id>` | Linked policy items section (W5) on the issue page | Via `registerRecordPageSlots("srih_issue", { linkedSections })`; the issue page reads the slot (CR-F045-04, CR-F045-14) |
| `/stakeholders/people/<id>` | Linked policy items section (W5) on the person page | Via `registerRecordPageSlots("person", { linkedSections })`, drawn after F-025's `summarySections` (CR-F045-14; `summarySections` would replace F-025's) |

## 2. Screens and named states

| # | Screen (test id) | Components | Named states |
|---|---|---|---|
| W1 | Watch list (`policy-watch-list`) | `Page`, `Toolbar`, `FilterPills` (All, Policy items, Consultations), `FilterSelect` (organisation; Open or Closed), `Select` (sort), `DataTable` / `CardGrid`, `ListRow` with `IconTile`, `StatusPill`, `Skeleton`, `EmptyState`, `ErrorState`, `TrustStrip` | loaded; loading; empty ("No policy items or consultations yet."); no match (filters set, "Clear filters"); error with Try again; latest read failed (banner: "The public sources were last read on 27 Nov 2026 at 9:00 am. The latest read did not finish. The list may be missing new items; it will try again at the next read."); consultation Closed row; row with a submission status ("Submission: Under review" beside "Open"); row whose receipt check failed |
| W2 | Watch item page (`policy-watch-item`) | `Page`, `DetailPanel` key facts, `Card` sections: Details, Questions for response, Consultation paper (link opens the source address), Suggested links, Linked issues and people, Submission | policy item; consultation Open; consultation Closed; with suggestions (people and issues, each with Accept and Reject for Q4 users); no suggestions ("No suggestions. You can link an issue or person by hand."); more suggestions than shown; read-only user (no action buttons); linked; submission fresh; submission check failed ("We could not check the submission status just now. Showing the status from 27 Nov 2026 at 9:00 am. Try again later."); submission shown but not stored (read-only user); loading; error; not found |
| W3 | Accept dialog for a person (`watch-accept-person`) | `DetailPanel` form, `Select` of Stakeholder-side roles, `PrimaryButton` Link, `SecondaryButton` Cancel | open; no role chosen (error under the field with icon: "Choose one role for this person."); already decided ("This suggestion was already accepted by an S&E Lead. The link is shown below."); no longer suggested; saving; store unavailable |
| W4 | Link by hand and record receipt dialogs (`watch-link-dialog`, `watch-receipt-dialog`) | F-022 `LinkDialog` pattern; `SearchField` limited to records the user may open | link: open; target not found ("We could not find that record. Check the name and try again."); role missing; saved. Receipt: open; wrong form ("A receipt number starts with RCPT- and has 8 more capital letters or numbers, for example RCPT-1A2B3C4D. Check the receipt from the portal and try again."); unknown at portal ("The portal has no submission with that receipt number. Check the number on your receipt email and try again."); another consultation ("That receipt is for 'SIMULATED DATA – Consultation on …'. Record it on that consultation instead."); portal busy or down; saved |
| W5 | Linked policy items section (`linked-watch-items`) on issue and person pages | `Card`, `ListRow`, `StatusPill`, `EmptyState` | with items; none ("No policy items or consultations linked."); loading; error |

Status and kind signals: kind is an icon plus the word "Policy item" or "Consultation"; consultation status is an
icon plus "Open" or "Closed"; submission status is the words "Submission: Received", "Submission: Under review" or
"Submission: Closed" with an icon, always labelled apart from the consultation's own status (US3-1). Dates are shown as
"27 Nov 2026" in Canberra time; times as "9:00 am" (FR-003). The "SIMULATED DATA" marker shows on every screen in a
simulation environment (FE-30).

## 3. Messages (UI-F045)

| Id | When | Words |
|---|---|---|
| UI-F045-01 | 403 on any action | "You can view this item but cannot change its links. Ask an S&E Lead or Data Steward." |
| UI-F045-02 | 409 `already_decided` | "This suggestion was already {accepted \| rejected} by {role name}. Nothing else was changed." |
| UI-F045-03 | 409 `not_suggested` | "This is no longer a suggestion for this item. You can still link a record by hand." |
| UI-F045-04 | 400 `link_target_not_found` | "We could not find that record. Check the name and try again." |
| UI-F045-05 | 400 `receiptId` | wording of W4 "wrong form" |
| UI-F045-06 | 409 `receipt_not_found` | wording of W4 "unknown at portal" |
| UI-F045-07 | 409 `receipt_other_consultation` | wording of W4 "another consultation" |
| UI-F045-08 | 503 on a write | "We could not save this just now. Nothing was changed. Try again in a minute." |
| UI-F045-09 | Administrator adds another source (F-034 400 on `policyWatch.approvedSources`) | "Only the two simulated public sources can be listed until a real source has a recorded approval. Ask the product owner to record the approval first." |
| UI-F045-10 | Watch read failed | banner of W1 "latest read failed" |
| UI-F045-11 | Receipt check failed | wording of W2 "submission check failed" |
| UI-F045-12 | Fresh receipt status shown but not saved (log write or store failed on `getWatchItem`; `statusNote`) | "This is the latest status. We could not save it just now, so nothing else was changed." |

No message repeats a receipt id, name or other text the user typed.

## 4. Accessibility

Keyboard: every action reachable by Tab, dialogs trap focus and return it, rows are links (FE-27). axe at 1440, 1024
and 390 px with no serious or critical issue (T-A11Y-01). Every status has an icon and a word (NFR-UX-04).

## Sources used

See `plan.md` "Sources used".
