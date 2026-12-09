# Independent review: plan gate

Blocking findings: 0

Pass: 3. Feature F-018, 8 Dec 2026. Reviewed the working tree after plan feedback 2 (not yet committed).
Verdict: **Ready for review**. N1 and N2 are fixed. The security lead's decisions listed below are still open, each with
a restrictive interim.

`spec.md` has not changed since G2. `check_gate.py --feature 018 --gate G2`, `--baseline`, the residency check and the
Graph scope check passed. The file hashes I recomputed match G3 pack §1 (all Observed). The Spectral lint and a parse of
the OpenAPI file have **not** run (my parse attempt needed approval too): the coordinator still has to run the lint (P5
open).

**Before approving**: unless the security lead says yes to DEC-F018-27, calendar matching ships switched off. If
DEC-F018-05 is also left open, no meeting can be saved by hand. If DEC-F018-13 is left open, there is no Outlook add-in.
With all three open, no email or meeting can be saved or matched in a normal start: only pasted notes and seeded items
reach the inbox.

## Blocking

None.

## Worth fixing

All four come from the revision 3 changes. None needs another plan round; they can be carried into tasks.

- `test-strategy.md` TS-49 (and `data-model.md` §9.2 "Largest case"): the integration case asks for "a rate record and
  250 kept files". Only a matched meeting has a rate record, and only an email has files, so confirm can never meet both.
  Fix: through the door, expect change sets of 60, 60, 60, 60 and 54 (20 references in the confirm set). Keep the
  rate-record case (…55) as a unit test of `confirmChangeSets`, as the old TS-21 did. (Inferred)
- `data-model.md` §9.2: it does not say what happens when a pending key is no longer in the message at a follow-up (the
  email is still there, but the file was removed from it). Fix: say that the file ends as "could not be stored", is
  counted in the line the user sees and is never dropped from the row unnoticed; add the case to TS-49. (FR-024, FR-030)
- `capture-screens-ui.md` §3: there are no words for the source outcome `matching_off`. As shipped, every matched
  meeting item shows it, and FR-007 says the review "says why". Fix: add one line for "switched off by the user" and one
  for "not switched on yet" (the second must not ask the user to turn it on).
- `capture-screens-ui.md` §3, CAP-12: confirm now tries at most 10 files, so file 11 onwards waits while the document
  store is healthy, yet reads "It will be stored when the document store is back." Fix: use wording that is true in both
  cases, for example "Not stored yet. It will be stored while you are signed in." The row "Files without a reference
  yet" also cites an e2e test that TS-49 (unit and integration) does not have.

## Pass 2 findings

| Finding | Status |
|---|---|
| N1 departure from FR-041 built before the decision | Fixed. Interim C: a constant, off; no calendar read and no opt-in row (data-model §3.1; TS-48). DEC-F018-27 is the security lead's yes or no; FR-041 and Story 3 sc. 17 are noted as amended only on a yes |
| N2 files beyond 20 never stored | Fixed. Every storable file must be named at confirm; references that do not fit are held on a remainder row saved in the same change set (data-model §9.2; TS-49) |
| 4,000 characters at the worst case | Fixed; title and names cut as written, size measured; TS-24 |
| TS-25 opt-in labels | Fixed |
| Read point the user cannot read | Fixed |
| R-08 not listed with DEC-F018-27 | Fixed; G3 pack §5 |
| Unquoted description in the contract | Fixed; no inline description with a comma is left unquoted (Observed by reading) |
| Kept key missing at confirm | Fixed; refuses and saves nothing; TS-21 |

## Assumed defaults for the approver

| Default | Value | Review note |
|---|---|---|
| DEC-F018-02, -03 | 10-minute tick; matching limits | No objection |
| DEC-F018-04, -06 | 4,000-character notes; hourly after 8 attempts | No objection |
| DEC-F018-07, -10, -11 | Alerts through F-008; reply prefixes; page 25 | No objection |
| DEC-F018-12, -14 | Combined scope, lowest clearance; no Teams library | No objection; Teams proved only in the sandbox |
| DEC-F018-15 | 25 people and 20 attachment entries on the item; 27 links | No file is capped. People beyond 25 are not proposed or compared (against FR-004, FR-011) |
| DEC-F018-15 | Files with no reference yet show as one count, not by name | Accepting this relaxes FR-024's "each such attachment" while they wait, or if they fail |
| ADR-F018-04 | At most 10 files tried at confirm, 10 per tick after | 250 files take about 4 hours signed in; a deleted email loses the rest (FR-024 exception 1) |
| DEC-F018-16, -17 | Open is a POST; rate range | No objection |
| DEC-F018-27 interim | Matching not switched on | FR-006, FR-008, FR-009, FR-012, SC-002 and Story 2 **not delivered** |
| DEC-F018-05 interim | No one-event read without opt-in | With matching off, FR-038 and Story 1 sc. 8 to 10 **not delivered** |
| DEC-F018-13 interim | No add-in built | FR-039 and saving from Outlook **not delivered** |
| Plan assumptions | Hidden-tab timers; seeded opt-in at T − 30 days; `occurredAt` | No objection |

Still for a person at G3: DEC-F018-27 (with R-08), DEC-F018-05, DEC-F018-13, OI-02 and OI-10.

## Checked and found sound

- No new package, Graph scope, service identity, subscription, stored token or background read.
- The switch is a constant, not a setting; the test option is refused outside the simulated harness; TS-48 proves the
  shipped default.
- Follow-up arithmetic is right for the case as stated (60, 60, 60, 60, 55), and 250 keys of 16 characters fit 4,000.
- A reference's creation and the removal of its key are one change set, so a retry cannot double or lose one.
- The store's change set takes a client-made id and can archive by an update, and its related-rows read can return 250
  documents (Observed in the connector).
- The new limits agree across contract, change request and threat model (250 attachments, 48,000-character confirm
  body).
- No human-owned file outside the F-018 pack is among the uncommitted changes.
