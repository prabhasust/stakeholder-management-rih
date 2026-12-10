# Clarifications pending — F-024 Documents and correspondence

**Needs input.** Raised at specify on 9 Dec 2026 with no person available (`prompts/clarify-headless.md`). Each question has a recommended default, applied in `spec.md` and marked `(assumed - pending review)`. Nobody has decided Q1 to Q5. Q6 was decided by the product owner on 10 Dec 2026. The reviewer confirms or changes Q1 to Q5 at G2.

## Q1 — Where do users work with documents?

**Question**: FS 9.4 lists no Documents screen, and the FS 9.3 menu has no Documents item. FS-REG-09 and S4 and S5 put documents on the person and organisation pages. F-050 (FR-055, UI-27) added a "Documents" quick link and a Documents tab on record pages for F-024. Is that the only place, or does the hub also get a documents list of its own?

**Why it matters**: A hub-wide list adds a screen, a search across all documents and a menu item that the baseline does not name. Without one, documents are found from their records and through Ask (FS-ASK-01 "across records and documents").

| Option | Answer | Implications |
|---|---|---|
| A (default) | A Documents tab on each record page, opened by the "Documents" quick link, plus a page for each document. No hub-wide list or menu item | Matches FS 9.3, 9.4 and F-050; smallest surface for the ring fence; cross-record finding stays with Ask (F-028) |
| B | Also a "Documents" list under Engagement, with search and filters across every document the user may open | A new screen and menu item not in FS 9.3 or 9.4; a wider search surface to ring-fence; needs a design reference entry |
| C | Only the document page and the record sections F-014 already has; no tab | Leaves F-050's quick link and tab unused; filters (FS-ROL-01) have no place |

**Recommended default**: A. It follows the screens the baseline and F-050 already name and is the cheapest to reverse (B can be added later).

## Q2 — What does "tag" mean in FS-DOC-02?

**Question**: FS-DOC-02 says users "upload, tag and link" a document. FS 5.2 gives the Document table only "document type". Is a tag the document type, topics from the hub's topic list, or free text?

**Why it matters**: Free text breaks NFR-DAT-06 (controlled reference data) and makes filters unreliable. Topics on documents need a new connection in the data model (an ADR at plan).

| Option | Answer | Implications |
|---|---|---|
| A (default) | One document type from a configurable list, and any number of topics from the topic list (`srih_topic`). No free text | Same topics as interactions; filterable; a new document-to-topic connection (A-04) |
| B | Document type only | No data-model change; "tag" adds nothing beyond the existing field |
| C | Free-text tags | Not controlled reference data (NFR-DAT-06); a new field |

**Recommended default**: A. It gives "tag" a meaning beyond the type field and keeps every value on a controlled list. B is the fallback if the plan finds the topic connection too costly.

## Q3 — What may one document be linked to? (F-007 proposal P-02)

**Question**: FS-DOC-02's acceptance says "A document can link to several records". FS-ACC-07 and BRU-11 say a document carries its parent's scope and sensitivity. F-007 left a proposal for this specify stage (P-02): the document stays in its parent's folder, and a link to a record its folder does not cover is refused. What does "covers" mean?

**Why it matters**: The answer decides whether a document can appear on records of another scope or at another sensitivity. Even when access is checked on both sides, such a link weakens BRU-11 ("A record's documents inherit its scope and sensitivity").

| Option | Answer | Implications |
|---|---|---|
| A (default) | Further links only to records with the same scope and the same sensitivity as the document; other links refused | Every record's documents share its scope and sensitivity (BRU-11 holds for every link); simplest ring-fence test; some real links (a General person and a Sensitive meeting) are refused |
| B | Same scope, any sensitivity; the link takes the stricter sensitivity (F-005 `link-stricter`, N1) | More links allowed; each side shown only to users who may open it; BRU-11 holds for the parent only |
| C | Any record the user may open, in any scope; access checked on both sides | Most flexible; cross-scope links to test in the ring-fencing pack |

**Recommended default**: A. It is the most restrictive, keeps BRU-11 true for every link, and can be relaxed to B later without moving any file.

## Q4 — Which retention label "matches the parent record"?

**Question**: FS-DOC-04 says documents carry "a sensitivity label and retention label matching the parent record". Sensitivity labels map one to one to sensitivity levels (DC-04, F-008). Records carry no retention label in FS 5.2, and the client's retention schedule is open (NFR open item N9). How is the matching retention label chosen?

**Why it matters**: The answer sets what the hub applies on every upload. Retention decides disposal (NFR-DAT-03), and the wrong label could keep a file too short a time or too long.

| Option | Answer | Implications |
|---|---|---|
| A (default) | A setting maps each kind of parent record (person, organisation, interaction, commitment, risk, issue, position) to one retention label from F-008's retention list. A kind with no mapping refuses the upload. The client supplies the mapping; this build tests with a synthetic one | Retention follows the kind of record, as records rules usually do; fails closed; a new setting |
| B | One retention label for every hub document | Simplest; does not "match the parent record" |
| C | Map by the parent's sensitivity level | Mixes access with retention, which records rules do not usually link |

**Recommended default**: A. It reads "matching the parent record" literally, fails closed, and leaves the values to the client's records management, as N9 says.

**Owner to confirm**: the privacy / compliance owner (the role named in `governance/charter.md`), with the client's records management for the real mapping (N9).

## Q5 — How large may an uploaded file be?

**Question**: No baseline source gives a size limit. F-007 decided that the store takes files from 1 to 4,194,304 bytes (DEC-F007-07) and left larger files (upload sessions) to F-024.

**Why it matters**: Larger files need a different store operation in CON-05 and its mock (a change request at G3). Most letters and briefing notes are well under 4 MB. Technical documents may not be.

| Option | Answer | Implications |
|---|---|---|
| A (default) | Keep 1 to 4,194,304 bytes; refuse a larger file with a message stating "4 MB" | No connector or mock change; some large technical documents must be shared another way |
| B | Support large files through upload sessions, up to a maximum held as a setting | Extends CON-05, its contract and its mock; change request and ADR at G3; more tests |

**Recommended default**: A. It uses the limit already built and approved, needs no change to F-007, and can be raised later (B) without changing stored documents.

## Q6 — When the document store is down, is an upload saved, queued or refused? (decided)

**Question**: Approved sources pull apart. IT-122, NFR-INT-03 and NFR-AVL-11 say work is not lost when a service is down, which reads as a queue. FS D12 and F-007 Q3 say the hub keeps no copy of a file. What happens to a user's upload when the document store is down?

**Why it matters**: A queue means the hub holds a file outside the document store, which D12 forbids. Refusing means the user must try again.

| Option | Answer | Implications |
|---|---|---|
| A | Nothing is saved or queued, no file is held outside the store, and the user is told to try again | As F-007 builds it; keeps D12 and F-007 Q3 true; the user repeats the upload |
| B | The hub holds the upload and stores it after the store recovers | A held copy of the file, against D12 and F-007 Q3; a new queue to ring-fence |
| C | The record is saved with a file pending state and no file is held | A Document record with no file, against FR-005 (no document listed without both file and record); a new state |

**Decision**: **Option A**, decided by the product owner on 10 Dec 2026 (about 11:15, in chat). This is a person's decision, not an assumed default.

**Follow-up**: IT-122 (Integration Simulation Specification v1.5) reads as a queue for user uploads, so it needs a baseline change request. The product owner raises it. Until then this spec follows D12 and F-007 Q3 and covers IT-122 in part.

assumed=5 decided=1 open=0
