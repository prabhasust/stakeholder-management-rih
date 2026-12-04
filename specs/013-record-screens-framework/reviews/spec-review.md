# Independent review: spec gate

Pass: 1

Blocking findings: 2

Reviewed: `specs/013-record-screens-framework/spec.md` (SHA-256 `169a5981ac32…`), `clarifications-pending.md` (`fbcd6e6fc0c3…`), `checklists/requirements.md`, `governance/packs/013-record-screens-framework/G2-pack.md`. Checks: E01 (`governance/prompts/reviews/E01-spec-review.prompt.md` v2.7.0) and the "Specify and clarify" list of `prompts/author-self-check.md`.

## Blocking

- **`spec.md` FR-032, Key Entities "Record (view)", Data and classification row "Records returned by read doors", Integration touchpoints row SYS-006, Scope coverage table (no FS-ACC-08 row):** The three new read doors will return Sensitive and Ministerial – restricted records and opinion fields. But the spec never requires them to write the access-log entry for those reads, and never says what happens when the log cannot be written. The only requirement is "decided by F-006's access decision", and that leaves the logging step open.
  - **What the sources require:**
    - FS-ACC-08 @ FS v1.5: "Every read of a restricted record … shall be logged in the hub".
    - DC-08 @ data classification standard 2.4.0: opinion fields "every read is logged".
    - The class handling table in the same standard, for `restricted`: "Access is logged; content never".
    - F-006's merged `contracts/access-model-port.md` §"Each read operation, in this order" sets the sequence: decide, store call, `canSee` and masking, `loggedReadOf`, `AccessLog.write`. If the write fails, the request fails closed with `log_unavailable`, or for a general-only read the entry is held. That sequence is a control every new read door must run.
  - **Why approving as it stands is unsafe:** FS-ACC-08 has no coverage row. The data-class column lists only general, general-personal and opinion; it omits `sensitive` and `restricted`. Story 6 scenario 2 lists the problem cases with no "log unavailable" case. A plan built from this spec can add read doors that return restricted records unlogged. That weakens a control (REG-001 candidate).
  - **Fix:**
    1. Add to FR-032 that each read door runs F-006's read sequence: one log entry per request for restricted, ring-fenced or opinion-field reads (F-006 FR-016, D5), and fail closed with `log_unavailable` as F-006 sets.
    2. Add an acceptance scenario: a restricted record is read, then the log is checked; and the log is made unwritable, then the read is refused.
    3. Add an FS-ACC-08 coverage row, with the rule itself carried by F-006.
    4. Add `sensitive` and `restricted` to the data classes of the read-door row and the SYS-006 touchpoint row.

- **`spec.md` FR-028 and User Story 4 scenario 12; `clarifications-pending.md` Q2 option A ("for example F-006's"):** The Q2 default requires FR-022 to FR-027, and Story 4 scenarios 2 to 9, to be proved end to end "against a write door that a merged feature already serves".
  - **What exists:** The only merged backend-for-frontend door that writes a record is F-006's `POST /api/v1/records/{table}/{id}/scope-change` (`changeRecordScopeAndSensitivity`). It is se_lead-only, changes scope and sensitivity, and re-sets children and links in one transaction. The other merged writes are not record edits: F-006 settings `PUT`, log export, F-008 elevation, F-012 job control.
  - **What that door cannot prove:** no ordinary field edited in place with a pencil (Story 4 scenario 11), and no "one user action, several single-record calls" (Story 4 scenario 9, FR-027, F-005 CHK042), unless the test is contrived.
  - **Why a person must decide now:** Using a sensitivity-changing door as the generic form's proving ground is a security-relevant choice. As written, the spec defers it to the plan ("the plan names which merged write door"), yet the requirement may not be meetable with any merged door. The default is not blocking for being unconfirmed. It is blocking because it leaves a person's decision unmade and may commit the build to a requirement it cannot meet.
  - **Fix:** The product owner (with the security lead) decides at G2 one of these:
    - (a) Name the proving door, and narrow scenario 12 to the scenarios that door can show. Scenarios 9 and 11 are then proved through the started system's records mock at the connector or backend-for-frontend level, and recorded as a P10 gap carried to the first MVP write door (for example F-014).
    - (b) Accept a different proving arrangement.

    Record the choice in Q2 and FR-028.

## Worth fixing

- **`spec.md` Data and classification table, row "Idempotency key, request identifier, cursor":** It is classed `security`. In the data classification standard 2.4.0, `security` means audit, access and security logs ("Who saw what" records). These values are not that class. A cursor may also carry query state. Fix: class them as `general`, or state why `security` is meant, and state that a cursor never carries a search term.
- **`spec.md` Data and classification table, row "List view state":** It is classed `general` while the row says "a search term may hold a name". That is `general-personal` (standard 2.4.0, "Never" in logs). Fix: class it `general-personal`.
- **`spec.md` FR-008 versus FS §9.4 S3 ("card or table toggle"):** FR-008 says "as a table or as cards as the screen sets". S3 asks for a toggle the user operates, and this is a building-block behaviour, not screen content. Fix: let a screen offer a user toggle between table and cards, and add a scenario.
- **`spec.md` FR-029 versus FS §9.4 S7 ("each entry shows type icon, date, subject, people, role chips"):** The timeline entry frame has "who", but no people list and no role chips. Under D2 the role sits on the link, and role chips on entries are how it shows. Fix: add a place for people and role chips on each entry, with content from F-016.
- **`spec.md` FR-016 versus design reference §5 decision 1 ("The record header shows status as a pill"):** The header in FR-016 and Story 3 scenario 1 has no status pill; state is shown only in the foot status bar. Fix: add the status pill to the header, or cite why not.
- **`spec.md` coverage row FS §9.8:** "Personal filters and charts (FS-RPT-06) and Excel export (FS-MIG-06) are built into the list screens". The row defers both to F-027 and F-033, but the list building block keeps no place for them, as FR-011 does for the role filter. Fix: keep a place in the list block that those features fill, or state that they add it.
- **`spec.md` Story 5 scenario 1, FR-040, FR-041:** "T" is used and never defined. Fix: cite SYN-TIM-01 @ SYN v1.3 ("Every date is stored as an offset from T …").
- **`spec.md` FR-012 and the F-005 `searchRecords` citation:** The port's `searchRecords` searches across tables, returns `{table, id, display}`, and caps `cursor` at 10,000. FR-012 is "inside one list, over the fields the list marks searchable". Fix: note that the plan must show the port supports a one-table, chosen-fields search (or a CR on F-005, per FR-031), and restate the 10,000 limit if it applies.
- **`spec.md` "Terms used":** Record, Record table, Building block, Door, Record door, Merged feature and Started system are marked "Not listed; defined in this spec". E01 check 6 asks that new terms be listed as **proposed** glossary terms. Fix: label them "Proposed (glossary)".
- **`spec.md` "Non-functional requirements referenced":** NFR-UX-02 (Edge, Chrome, Teams desktop and mobile) is not cited, although every building block must meet it. Fix: add it, or point to the feature that carries the device matrix.

## Assumed defaults for the approver

| Item | Default applied | Raised as blocking? |
|---|---|---|
| Q1 | Three generic read doors (list, one record, keyword search), each decided by F-006 | No. It matches the F-005 and F-006 hand-offs. The logging gap above applies to these doors. |
| Q2 | No generic write door; the form is proved against a merged write door | **Yes**, see Blocking item 2 (feasibility and choice of door, not the "no generic write door" part). |
| Q3 | 25 per page by default (setting), 1 to 100 allowed | No |
| Q4 | Keyword search inside one list; global and meaning search stay with F-028 | No |
| Q5 | List view state not in the address; kept for the session | No (meets FE-17) |
| A-03 | "Restricted" for the badge means Sensitive and above | No. It shows the badge more widely than FS §9.3 requires, never less; consistent with FS-ACC-04's use of "restricted record". |
| A-04 | "Hidden" / "You don't have access to this field." | No |

## Checked and found sound

- `check_gate.py --gate G0 --gate G1` and `--baseline`: both passed (Observed). I relied on the G0 and G1 records and did not run G2.
- The pack hashes in G2-pack §1 match all four files as they stand (Observed, `shasum -a 256`).
- No tracked file changed on the branch; only the new spec and pack folders are untracked. No human-owned file was touched.
- Every cited baseline and standard ID exists in `governance/baseline/` or `governance/standards/` (Observed, by grep). Numbers restated correctly:
  - NFR-PERF-02: 3 s, 95%.
  - NFR-PERF-03: 5 s, 95%.
  - NFR-PERF-11: 2.5 s and 200 ms, marked Proposed and handled as binding only once confirmed.
  - SIM-MCK-05 fault modes, including the 10-second slow mode and HTTP 429.
  - SIM §11.2: under 5 minutes.
  - IT-101, IT-85, IT-121, IT-47.
  - F-005 port: `pageSize` 1 to 100, keyword 1 to 100.
  - F-006: 24-hour Idempotency-Key window, with a fresh access decision on repeat (constitution P7).
- Quotes from FS §9.3, §9.5, §9.6, §9.7 and §9.8, FS-ACC-04, FS-ACC-05, FS-INT-04, BRU-10, design reference §1.1 to §1.3 and §3, constitution P3, P7 and P10 (1.4.0), and the `features.yml` F-013 brief match their sources.
- No technology choice in the spec beyond the brief's own `npm run start:local`. No customer CRM, media tool or external portal. Nothing is sent outside the organisation. The web app calls only the backend-for-frontend (NFR-INT-06).
- Governance flags are answered. The record-surface "Yes" names D14 before G3. The catalogue "Yes" names SYS-006 / CON-08 with no new connector. AI is "No", correctly: the AI label is a display component and the pack extension is scripted without WVR-002. Regulatory REG-001 and REG-003 are left to the compliance owner, and no flag decides that an obligation applies.
- Manifest decisions 2, 4, 5 and 6 are applied (simulated only, no WVR-002 use, name screening per decision 5).
- Every open question is in `clarifications-pending.md` with options and a recommended default, marked `(assumed - pending review)`, and never presented as a person's decision. There are 0 `[NEEDS CLARIFICATION]` markers.
- Every FR has an observable acceptance scenario or success criterion. Edge cases cover: paging under changing access, duplicate and bad-data faults, session time-out, store-meaningful characters, and port collisions.
- Test data comes from the pack generator and answer key only (FR-040 to FR-042), with byte-identical regeneration (SC-009), and the answer key is never loaded into the hub.
