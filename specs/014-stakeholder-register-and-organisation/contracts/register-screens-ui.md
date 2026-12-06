# Contract — register screens (FR-001 to FR-005, FR-008, FR-012 to FR-027; NFR-002)

**Ready for review.** What each screen shows and which register door it calls. Built from F-013's building blocks
(`apps/web/src/shared/records/*`, `shared/components/*`), plain React, no new package. Screens call only the
backend-for-frontend (`register-client.ts`; no direct call, NFR-INT-06). Words marked **Proposal** are for the product
owner to confirm; they are settings the client may change (F-013 A-04 style).

## Routes (CR-F014-03 lets a catalogue item own sub-paths)

| Path | Screen | Doors |
|---|---|---|
| `/stakeholders` | Stakeholder list (people and organisations) | `listStakeholders`, `searchStakeholders`, `listReferenceValues` (status, role filters) |
| `/organisations` | Same list with kind organisation preset | as above |
| `/stakeholders/people/{id}` | Person record page | `getPersonRecord`, writes; owner picker `listStakeholders`/`searchStakeholders` with `personType=internal` |
| `/stakeholders/organisations/{id}` | Organisation record page with tree and people | `getOrganisationRecord`, `getOrganisationTree`, `listOrganisationPeople`, writes |
| quick create "Person", "Organisation" (F-013 registry) | Create forms | `checkDuplicates`, `createPerson`, `createOrganisation` |

No register screen shows the raw change history, and F-014 has no door that returns it: it is class `security`, the
compliance reviewer's only (DEC-F014-13). Plan feedback 2 item 1 removed the history door; the feature named under
OI-F014-08 designs the compliance reviewer's history read with F-006.

Nothing but a record id is put in the address; filters and keywords stay in memory (F-013 `list-view-state.ts`).

## UI-01 Stakeholder list (FR-001, FR-002, FR-005, FR-017, FR-022, FR-024)
`RecordList` with `ListFilterBar` (organisation, owner, role seen, status), `ListSearch`, `ViewToggle` (card, table),
"Include archived" choice. Card and table row: name, title, organisation, status chip (icon + word), last contact
("27 Nov 2026", Canberra time), primary owner or "No primary owner" in words, sensitivity badge when restricted,
"Archived" and "Unverified" badges (icon + word). Role-seen filter shows people only.

## UI-02 Person record page (FR-003, FR-005, FR-014, FR-016)
`RecordPage` header: name, title, organisation, status chip, owners, sensitivity badge. Sections: Details, Owners
(primary, secondary, "Earlier owners" with start and end), Roles seen (role, count, last date; retired roles marked
"Retired"), Commitments, Issues, Risks (title, stored status, date, link), Documents (title, document type, document
date, link). Timeline and Latest assessment are not shown (F-016, F-025). An internal person shows no Owners section
and shows "Responsible person: <hub user>" (FR-014). No "scope" word anywhere (FR-027).

## UI-03 Organisation record page (FR-004, FR-018 to FR-021)
Header, Details (name; "Previously called <earlierName> until <nameChangedOn>" when a rename is stored (FR-021,
**Proposal** wording); group, parent as its nearest visible organisation, type, status), Owners (with "Earlier owners"
as UI-02), linked lists, last contact. When `rollUpComplete` is false: "This shows records for the first 300 people.
Open the people list to see everyone." (**Proposal**). **Tree**: ancestors to the visible top, then the descendants,
as a nested list with expand and collapse by keyboard (no level numbers, no counts of hidden nodes); when
`truncated` is true: "Not every unit is shown here. Open a unit to see the units under it." (**Proposal**);
**People**: people of the organisation and its visible units, each with its unit. No Roles seen. If the tree door
answers 503, the tree section shows F-013's read message and the rest of the page still shows. If the page door
(`getOrganisationRecord`) or the people door (`listOrganisationPeople`) answers 503 (as they do outside simulated
mode until OI-F014-01, plan feedback 2 item 3), the page or the people section shows F-013's read message
("Something went wrong getting these records. Try again."); no partial roll-up is shown. The same applies to the
list when the organisation filter is set (UI-01). No new wording.

## UI-04 Forms (FR-006, FR-007, FR-008, FR-011, FR-014, FR-019)
`RecordForm` + `useSave` (F-013): one `Idempotency-Key` per user action, reused by retries. Required fields marked in
words. On Save: call `checkDuplicates` first; if it returns matches, show **Duplicate warning**: "This looks like a
record that is already in the hub." + a link to each match + buttons **Cancel**, **Open the existing record**,
**Save anyway** (A-04) (**Proposal** wording). If the duplicate check answers 503, the form says "The hub could not
check for duplicates. You can still save." (**Proposal**) and Save stays available (A-04). The create form shows the
primary owner read-only as the signed-in user, for every user (DEC-F014-12; FR-014). Naming anyone else at create
needs the same "edit by scope" grant as "Change primary owner" (FR-012 "assign"); a user who holds it (S&E lead,
data steward) makes another user primary owner after saving, through "Change primary owner" (UI-05). The screen
does not work out who holds the grant; the door decides (**Assumption**, most restrictive: no new door or field is
added to tell the screen). If a request names another user without the grant, the door refuses it with the same
reason and words as "Change primary owner" (UI-07). The organisation picker and the move dialog list only
organisations the user may open.

## UI-05 Owner actions (FR-012, FR-015)
"Change primary owner" shown only when `registerActions.mayChangePrimaryOwner`; "Add secondary owner" and "End" when
`mayChangeSecondaryOwners`. **User picker**: it calls `searchStakeholders` with `personType: internal` (typed text)
or `listStakeholders` with `personType=internal` (browsing). Internal people are hub-wide at `general`, so every role
holder may read them (G2 decision 1). Each internal person's card carries `hubUser`, the paired hub user's id; the
picker sends that value as `OwnerRequest.user`. A card without `hubUser` (an internal person with no pair yet) is
shown but cannot be chosen. `hubUser` is on internal people's cards only.

## UI-06 Archive and confirm (FR-022, FR-025)
"Archive" when `mayArchive`, with a confirm step: "Archive this record? It will be hidden from lists. Its history,
links and owners are kept." (**Proposal**). "Confirm record" when `mayConfirm` and the record is unverified.

## UI-07 Messages (FR-027)
Problem types use F-013's `problem-messages.ts` (read and save contexts), keyed by type, never title. Register-only
refusals use these words, chosen by the `field` or door (**Proposal**):

| Case | Message |
|---|---|
| Internal person changed or archived | "People from the directory are kept up to date automatically. You can't change them here." |
| Primary owner changed, or another user named at create, without the grant (`primary_owner_by_scope_only`, DEC-F014-12) | "Only an S&E lead or a data steward can change the primary owner." |
| Organisation or parent unknown or not open to the user (`organisation_not_found`; one message for both) | "<Field> can't be found. Choose another." |
| Owner who can't open the record | "This person can't open this record, so they can't be an owner." |
| Remove primary without naming another | "Choose the new primary owner first. A record always keeps one." |
| Move under itself | "An organisation can't sit under itself or one of its own units." |
| Retired value | "<Field> is no longer in use. Choose another." |
| Conflict (412) | F-013's "Someone changed this first. Nothing was changed." + **Reload** |
| Store busy or down | F-013's busy and unavailable save messages: nothing is lost (FR-027) |

## UI-08 Accessibility (NFR-002)
WCAG 2.1 AA; keyboard for every action including the tree; visible focus; no colour-only signal; FS 9.7 responsive
rules through F-013's blocks; plain English about Year 8.

## F-050 theme (CR-F050-03 part B; text change only, no behaviour change)
The list, person page, organisation page, tree, people list, forms, owners, duplicate warning, archive and confirm take
the people directory family (`specs/050-design-system-and-modern/contracts/design-system-ui.md` UI-40 to UI-43). The
Roles seen panel becomes the content of the "Roles seen" tab (DEC-F050-08). The tree gains the organisation chart view
(UI-43) beside F-014's tree, from the same `getOrganisationTree` reply (no new read); its list view is F-014's tree with
WAI-ARIA tree keys. Every F-014 behaviour test keeps what it asserts (FR-042).
