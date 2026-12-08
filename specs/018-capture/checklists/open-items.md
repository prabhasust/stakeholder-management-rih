# Open items after the plan (F-018)

**Needs input.** Each item has options, a recommendation, an owner and the gate by which it is decided. None is
marked satisfied. Where a security or data-handling choice is open, the most restrictive interim applies (DLG-001 does
not cover it).

| ID | Question | Options | Recommendation | Interim in force | Owner | Decide by |
|---|---|---|---|---|---|---|
| DEC-F018-05 (OI-09) | May a user who is not opted in save one chosen meeting, and may its original be read again at review? | A: approve CR-F018-03 part B (`readChosenEvent`, privacy skip unchanged). B: refuse (interim). | A, decided together with CR-F016-06 (OI-11): the user chose the one event | B: not built. While calendar matching is also not switched on, **no meeting can be saved by hand** (`meeting_save_not_available`); Story 1 sc. 8 to 10 not delivered | Security lead; privacy and compliance owner | G3 |
| DEC-F018-13 | May the add-in page load office.js from Microsoft's script host? | A: yes, on that page only, CSP limited to that host. B: no add-in (FS-CAP-01 not met). | A: the Outlook platform requires it; no hub data goes to it | **B**: no add-in is built (most restrictive) | Security lead | G3 |
| OI-10 | Approve the owner-only access rule (CR-F018-02 A, RS-21), the narrowing of an "on" opt-in when access changes (plan feedback 1 B1), and the real-store settings: user-owned tables at User depth (data-model §8) | A: approve. B: doors-only check. | A (only narrows access) | Built as A | Security lead | G3 |
| DEC-F018-27 | May opt-in rows be labelled `hub-wide` and `general` (owner-only), against FR-041's labelling? If yes, FR-041 and Story 3 sc. 17 are amended for that table. Residual R-08 goes with it | Yes: switch matching on. No: it stays off, and any other design is a new change request (FR-041 labels would let a move away and back read the calendar again) | Yes: nobody but the owner can read the rows either way | **C: calendar matching is not switched on**; matching reads no calendar | Security lead (the coordinator does not decide it) | G3 |
| DEC-F018-08 | Store-level guard for "one interaction" with several backend processes | A: a Dataverse-side check in F-011's plan. B: keep one backend instance. | Decide in F-011's plan | One process (simulated) | Architect | F-011 plan |
| DEC-F018-14 | Teams and add-in sign-in without the Teams library | A: MSAL nested app authentication (planned). B: add the Teams JavaScript client library (new dependency, ADR, CR). | A; B only if the sandbox shows A fails | A | Architect; security lead | Sandbox run |
| DEC-F018-19 | **[Confirm]** facts: `iCalUId` per attendee and occurrence; manifest schema; `ReadItem`; id conversion; nested app authentication in Teams and Outlook | Confirm or raise a change | Confirm in the UST simulation tenant | Simulated tests only | Architect (a person runs it) | Before the first sandbox run |
| DEC-F018-20 to -25 | Approve CR-F018-01, -02, -03 part A, -04, -05, -06 | Approve or reject each | Approve: all additive or narrowing | — | As `architecture/change-requests.md` | G3 |
| DEC-F018-26 | Do the outside people named in captured mail and meetings need a collection notice? | A: a notice through the client's existing privacy channels. B: none (work contact details only). | The compliance owner decides; see `privacy-assessment.md` | No notice | Privacy and compliance owner | Before G7 |
| OI-F018-01 | Move the Key Entities sentence (G2 carried item 2) | — | Move it at the next spec edit | — | Product owner | Next spec edit |
| OI-01 | `Mail.Read`, `Calendars.Read` delegated scopes still `proposed` | — | Approve before any sandbox use | Simulated only | Security lead | Before sandbox use |
| OI-02 | App registration: Teams and Outlook clients allowed to request a hub token (no Graph scope) | — | Review with ADR-F018-05 | Not changed | Security lead | G3 |
| OI-04 | Retention for waiting capture items | Set one, or none | Compliance owner sets one before G7 | No expiry | Compliance owner | Before G7 |
| OI-05, OI-06, OI-07, OI-08, OI-11 | As the spec | As the spec | As the spec | As the spec | As the spec | As the spec |
| OI-F017-03 | No on-behalf-of exchange for a delegated Graph token (F-004) | — | Needed before any sandbox run of CON-02/CON-03 | Simulated only | F-004 owner; security lead | Before the first sandbox run |
