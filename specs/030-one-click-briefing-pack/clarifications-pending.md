# Clarifications pending — F-030 One-click briefing pack

Needs input

Written at the specify stage on 2026-12-08 with no person available (`prompts/clarify-headless.md`). Q1 to Q6 each carry a default. The default is applied in `spec.md` and marked **(assumed - pending review)**. None of these is a person's decision. Each default follows step 3: the most restrictive option, the cheapest to reverse and the closest to the approved baseline. No question met the conditions for leaving a `[NEEDS CLARIFICATION]` marker.

## Q1 — Where does a person select Brief me for a calendar invite (FS-BRF-01)?

**Why it matters**: FS-BRF-01 lists "calendar invite" as a place to brief from, but the hub has no invite screen. Reading a calendar is personal data access, so it must be opt-in and own-account only (FS-CAP-02, D5, NFR-PRV-03). An Outlook add-in would be a new surface and a new permission.

| Option | Answer | Implications |
|---|---|---|
| A | In the hub: the Briefings page and the Home tile "Prepare a briefing" list the person's own upcoming meetings, read as that person, only after opt-in | Reuses F-017's connector and the opt-in; no new surface outside the hub |
| B | An Outlook add-in button on the invite | New add-in, manifest and permission entry; needs an ADR and threat-model work |
| C | A and B | Both costs |

**Recommended default: A.** It is the most restrictive and reuses what exists. B can be added later.
**If another option is picked**: B needs a permission-register entry (human-owned), an ADR and a cost line, and the plan grows.

## Q2 — May a pack be saved, or exported, while it is still "AI draft"?

**Why it matters**: FS O21 asks this. Manifest decision 1 says "A person reviews every AI output before it is saved or used". FS-BRF-05 ("Status shown on the pack and on exports") would also allow an AI draft to be exported with its status shown.

| Option | Answer | Implications |
|---|---|---|
| A | Saved and exportable only once Reviewed. Reviewed needs every AI line confirmed or removed. Before that, the pack is on screen only | Matches decision 1 literally; work is lost if the window closes before review |
| B | Saved as AI draft at generation; export only when Reviewed | Unreviewed AI text is stored, which conflicts with decision 1 ("before it is saved") |
| C | Saved and exportable as AI draft, with the status shown on the export | Conflicts with decision 1 and BI-18 |

**Recommended default: A.** It applies manifest decision 1 and is the most restrictive. FS O21 stays open with the client.
**If another option is picked**: B adds a draft state to the saved record, a "drafts private to their maker" rule (BRU-03) and a retention rule for unreviewed AI text (NFR-AI-13, 90 days). C also needs the client's O21 decision and a change to manifest decision 1 by the product owner.

## Q3 — Who may open a saved briefing pack?

**Why it matters**: A pack copies text from many records. If another person can open it, they could see lines from records they may not open. If the maker later loses access to a source, for example after moving scope, the saved text would still show it to them.

| Option | Answer | Implications |
|---|---|---|
| A | Only its maker. Every open checks each line's sources again and leaves out lines the maker can no longer open | No sharing inside the hub; the export is the way to share, by a named person's action |
| B | Anyone who may open every source in the pack | Sharing in the hub; a check across all sources for each viewer; more ring-fencing tests |
| C | Anyone in the pack's scope and sensitivity | Simpler, but can show a line to someone who may not open its source; weakens FS-ACC-06 |

**Recommended default: A.** It is the most restrictive, and B can be added later.
**If another option is picked**: B needs a sharing action, an audience preview (roadmap X4) and more ring-fencing cases. C is not recommended.

## Q4 — Where does an export go?

**Why it matters**: The data model has an "export link" field, which suggests the file is stored somewhere. D12 says custom components keep no copy of business records. A file kept in a shared library would be readable by everyone with access to that folder, which conflicts with Q3.

| Option | Answer | Implications |
|---|---|---|
| A | Download to the person only. The hub keeps no copy, the export is logged, and the export link stays empty | No store and nothing sent; the person handles the file |
| B | Stored in the SharePoint folder that matches the pack's scope and sensitivity, with the export link set | Visible to the folder's members, so it needs Q3 option B or C |
| C | Both | As B |

**Recommended default: A.**
**If another option is picked**: B uses F-007's document store connector (CON-05) and its folder rule, and the plan adds a document write.

## Q5 — Which parts of the owner's briefing pattern (design system §12.2) are built?

**Why it matters**: On 7 Dec 2026 the owner gave a concept screen, "Briefing with a message guard", for F-019 and F-030, to be used "where appropriate". Its message-guard comparison is the Release 2 function FS-R2-21, which is outside the MVP brief.

| Option | Answer | Implications |
|---|---|---|
| A | Build everything except the "Draft statement" against "Approved position" comparison and "Use approved wording"; keep the panel's place for it | Matches the MVP brief; the screen matches the owner's pattern otherwise |
| B | Build the full pattern, message guard included | Brings an R2 function forward; needs the owner to add scope (as for decision 2) |
| C | Build only FS §9.4 S15 (seven sections, source icons, AI labels, banner, Export) | Ignores the owner's pattern; the owner has rejected bare screens |

**Recommended default: A.**
**If another option is picked**: B adds a talking-points comparison against approved positions, test data for conflicting talking points (SYN content type 11) and a scope change by the owner. C would be rejected at the screenshot review.

## Q6 — Which time frame and role filter choices are offered, and which sections do they narrow (FS-BRF-03)?

**Why it matters**: FS-BRF-03 gives only the defaults. If the filters narrowed open commitments or risks, a person could miss something current.

| Option | Answer | Implications |
|---|---|---|
| A | Time frame: 6 weeks, 3, 6 (default), 12 or 24 months. Role filter: All roles (default) or chosen government roles. The time frame narrows history and recent interactions; the role filter narrows those and Key contacts. Current-state sections are never narrowed | Nothing current is hidden; 24 months matches the history depth (SIM-DAT-05) |
| B | Free start and end dates; the filters narrow every section | More flexible; open items can be hidden by a filter |
| C | As A, with free dates added | More test cases |

**Recommended default: A.**
**If another option is picked**: B or C changes FR-004, FR-006 and the answer key's filter cases.

assumed=6 open=0
