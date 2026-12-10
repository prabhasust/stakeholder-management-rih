# UI contract — F-024 document screens

**Status**: Ready for review (words are **Proposals** for the product owner, DEC-F024-06). Every screen composes
`design/design-system.md` §8 components and §13 rules, with F-050 primitives and tokens and F-051 page, card and
section-title components; no colour, size or spacing literal (FR-026). No screen restyles a shared part. Every date is
shown as "27 Nov 2026" in Canberra time (F-013 `formatDate`). The word "scope" appears nowhere (FS 9.6). Sensitivity,
label state and document type each show an icon and a word (FR-023). A document card or list item shows the document
icon and the word "Document" and **no type strip** (no document kind colour token exists; F-051 edge case; R-14).
Titles and file names are rendered as text nodes only, never as markup (FR-006).

## UI-01 Documents tab (FR-011, FR-013, FR-022; design-system §9 list pattern)

Where: the person and organisation pages' `documents` tab (CR-F024-04 A), the interaction page's `documents` slot
beside F-018's attachment card, and the commitment and risk pages' new `documents` slot (CR-F024-04 B). The F-050
"Documents" quick link opens it through `onDocuments` (CR-F024-04 C).

- Heading "Documents" with the number of documents listed (only those the user may open; `total`).
- Filter bar: Document type, Topic, Role (stakeholder and client roles), Document date from and to, and a search box
  "Search titles". No "Open" filter (documents have no status). "Include archived" switch.
- Rows (newest document date first): document icon + "Document", title (link to UI-02), document type (icon + word),
  document date, sensitivity badge when restricted (icon + word), "Stored here" when this record is the parent,
  "Label not applied" (icon + word) when so, "Archived" or "Soft deleted" (icon + word) when included.
- Actions: "Upload" (UI-03) and "Link a document" (UI-05 B) only when `actions.upload` / `actions.link`.
- States: loading; empty ("No documents yet." / with filters "No documents match these filters."); `complete: false`
  ("Showing the first 500 documents. Narrow the filters to see the rest."); error (F-013 messages).

## UI-02 Document page (FR-014 to FR-017, FR-020; design-system §12.1 record page)

- Header: title, document icon + "Document", sensitivity badge when restricted, **one primary action "Open"**; a
  secondary "Download"; "Edit in Microsoft 365" when `editAddress` is set (a link that opens in a new tab with `target="_blank"` and `rel="noopener noreferrer"`; the hub makes no copy). The web app uses the address only as the link's `href`, unchanged; when `editAddress` is null there is no link and no fallback address.
- Highlights (`WorkRecordHighlights`, exactly four): Document type; Document date; Stored with (a link to the parent;
  when `storedWith` is null because the user may not open the parent, the fact reads "Not shown" and names nothing);
  Responsible person.
- Sections: **Details** (title, type, date, topics with "(retired)" marks, file name, size as "1.2 MB");
  **Labels** (sensitivity label and retention label, or "Label not applied" with icon and, for users who may update,
  "Try the label again"); **Linked records** (heading with the count the user may open; the parent marked "Stored with";
  "End link" per row when allowed); **Linked people** (heading with count; role chip, "(retired)" when retired; "End link");
  **History** (newest first; who, when, what changed, earlier and new values).
- Action bar (when allowed): "Change details" (UI-04), "Link a record" / "Link a person" (UI-05), "Hand over" (UI-06),
  "Soft delete" or "Archive" (UI-07).
- `state: moving`: the page shows only M-19's words and a "Back" link; nothing else.
- File missing (on Open or Download): M-22 in an inline message; nothing else on the page changes.

## UI-03 Upload form (FR-001 to FR-005; design-system §12.4 form pattern)

Fields: File (native file picker, keyboard operable; under 768 px the device's own picker), Title (filled from the file
name, editable), Document type (active types only), Document date, Topics (active only, removable chips). Shows "Up to
4 MB. Allowed: {active extension names}." One column under 768 px. On submit: "Uploading…"; on 201 `stored` → M-01 and
the document page; `stored_label_not_applied` → M-02 and the document page; `already_stored` → M-26 and the stored document's page; on refusal the message names the problem
next to the field and keeps the input.

## UI-04 Change details dialog (FR-007, FR-018)

Title, type (active, plus the held one marked "(retired)"), date, topics. Save sends only changed fields with `If-Match`.

## UI-05 Link dialogs (FR-009, FR-010)

- A "Link a record": choose kind (Organisation, Interaction, Commitment, Risk, Issue, Position), then search records the
  user may open; save; refusals M-12, M-13, M-15.
- B "Link a document" (from the Documents tab): choose a document the user may update that has the record's access
  level; same refusals.
- C "Link a person": search people the user may open; choose one role of the matching side (active only); M-12, M-13,
  M-14, M-15.

## UI-06 Hand over dialog (FR-018) — hub user picker (F-014 `OwnerPicker`); refusal M-17.

## UI-07 Soft delete / Archive confirm (FR-019) — "This keeps the document's links, labels and history. The file stays
in the document store." Buttons "Soft delete" (S&E Lead) or "Archive" (Data Steward).

## Messages

| ID | When | Words |
|---|---|---|
| M-01 | stored | "Document uploaded and labelled." |
| M-02 | stored, label failed | "Stored, but the label was not applied. You can try the label again from the document page." |
| M-03 | file_empty | "This file is empty. Choose a file that has content." |
| M-04 | file_too_large | "This file is bigger than 4 MB. Choose a smaller file." |
| M-05 | file_type_not_allowed | "The hub doesn't accept this type of file. Allowed types are listed under the file box." |
| M-06 | file_name_refused | "The file name has a character the document store doesn't allow (/ \\ : * ? \" < > \|). Rename the file and try again." |
| M-07 | required_missing | "Fill in {field name}." |
| M-08 | not_on_list | "Choose a {field name} from the list." |
| M-09 | retired_value | "That {field name} is no longer in use. Choose another." |
| M-10 | no_retention_label | "No retention label is set for this kind of record, so the hub can't store the document. The hub administrator can set one." |
| M-11 | no_document_settings | "Document types aren't set up yet, so the hub can't store documents. The hub administrator can set them up." |
| M-12 | record_not_found | "That record can't be found. It may have been removed, or you may not have access." |
| M-13 | different_access_level | "A document can only be linked to records with the same access level as the record it is stored with." |
| M-14 | wrong_side_role | "That role is for the other kind of person. Choose a role for this person." |
| M-15 | already_linked | "This document is already linked there." |
| M-16 | parent_link_cannot_end | "This is the record the document is stored with. That link stays while the document exists." |
| M-17 | responsible_cannot_hold | "That person can't be responsible for this document. Choose someone who can open and update it." |
| M-18 | document_removed | "This document is archived, so it can't be changed." |
| M-19 | document_moving | "This document is being moved. Try again in a few minutes." |
| M-20 | label_already_applied | "The labels are already applied." |
| M-21 | setting_invalid | "That setting isn't valid: {detail}. Nothing was changed." |
| M-22 | file_missing | "This file can't be found. It may have been removed from the document store. Ask the responsible person, {name}." |
| M-23 | store_unavailable | "The document was not stored. The document store isn't available right now. Try again later." |
| M-24 | record_not_saved | "The upload didn't finish. Try again; the hub won't store the file twice." |
| M-25 | label retry failed | "The label still wasn't applied. Try again later." |
| M-26 | already_stored | "This file is already in the hub for this record. It was not uploaded again, and the type, date and topics you chose were not applied. Change them from the document page if you need to." |
| M-27 | document_removed (upload) | "This file was uploaded before and the document is now archived, so it can't be uploaded again." |

403, 404, 412, 429 and 503 (other than M-23, M-24) use F-013's messages unchanged.

## Viewports, themes and named states for the pictures (P21; FR-026; SC-012)

- Viewports: 1440 × 900, 1024 × 768 and 390 × 844 (FS 9.7 three widths: ≥ 1200, 768 to 1199 tested at 1024 × 768,
  < 768).
- Themes: light for every F-024 screen (UI-01 to UI-07, M-02, M-10, M-13, M-19, M-22, M-23 shown); dark and contrast for
  UI-01 and UI-02.
- Named states: UI-01 loading, empty, no match, incomplete, error; UI-02 active, label not applied, archived, moving,
  file missing, executive (Open only), restricted (badge); UI-03 empty, filled, each refusal of M-03 to M-11.
- Each picture is taken from the system started by `npm run start:local` and compared side by side with
  `design/design-system.md` before G5; each difference fixed or recorded as a decision.

## Sources used

As `plan.md` "Sources used".
