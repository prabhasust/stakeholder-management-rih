# Independent review: spec gate

Blocking findings: 2

Pass: 2

Ready for review. Verdict: **Not ready for approval as it stands** (2 blocking, both in the new text of FR-007). Reviewed `spec.md` (`d25566572caf`), `clarifications-pending.md`, `review/` and the G2 pack against E01 and the specify list in `prompts/author-self-check.md`.

## Earlier findings

| Finding (pass 1) | Result |
|---|---|
| B1 Q1 conflict assumed, not decided | Fixed: decided option A, recorded; OI-01 closed |
| B2 No rule for a reply's class | **Not fixed**: a rule now exists, but as written it blocks every sourced answer (B2 below) |
| B3 Assistant tokens usable on other routes | Fixed: FR-023, Story 4 scenario 5, SC-013 |
| B4 Copilot listed; list editable | Fixed: FR-010, Story 4 scenarios 1 and 6, Actors table |
| B5 Connector obligations missing | Fixed: FR-012, FR-024 to FR-027, coverage rows |
| B6 Tests could prove nothing | Fixed in text: FR-017, FR-025, FR-028. The "fully answered" counts cannot be met until B2 is fixed |
| Six "worth fixing" items | All fixed |

## Blocking

- **B2 (not fixed). `spec.md` FR-007, "each source's record type": "or a record that links or assigns a person gives at least `general-personal`".**
  - FS-DM-08 says every artefact and stakeholder has a Responsible person. So every issue, position, risk, commitment, organisation and document assigns a person. **Observed**: `data/synthetic/hub-records.ts` sets a responsible person on each of these.
  - Read as written, no record or document source can be `general` or `sensitive`, so every sourced answer becomes "ask in the hub".
  - That contradicts Decision SF1 B1 and B6, FR-017 (at least 6 fully answered), Story 2 scenario 10's positive case, SC-002, and "an issue, position or risk gives at least `sensitive`" as a deliverable case.
  - The builder would have to guess what "assigns" means, and the guess decides what leaves the hub. The clause is not in SF1 B2, which names interactions, person records and names in the text or a title.

  Fix: replace the clause with a class for each source type. For example: interaction, person, link and relationship assignment give `general-personal`; assessment gives `opinion`; issue, position, position version and risk give at least `sensitive`; organisation, commitment and document take their sensitivity level; any type not listed gives `restricted`. Say that a responsible person field that is not sent does not count, and that names which are sent are caught by the name check. The product owner confirms the list.

- **B7. `spec.md` FR-007 name check and "The incoming question"; Q7; Story 2 scenarios 8 and 11; Integration touchpoints, SYS-006 row.**
  - **It shows that hidden people exist.** The check covers every person the hub holds, "whether or not this user may open that person", and applies to the question. A question naming a ring-fenced or restricted person gets "ask in the hub". The same question with an invented name goes to the assistant and gets "no sources found". Any user can therefore test whether the hub holds a person they may not see. Story 2 scenario 8 expects this for a Retail-side probe user asking about a Network record. This breaks FS-ACC-04 ("cannot find a restricted record by any route"), NFR-RF-01, and F-006's rule that a refusal never shows a record exists.
  - **It cannot be a read as the user.** The touchpoints table says SYS-006 is "Read as the user", including person names for this check. A read as the user cannot return every person the hub holds. It needs a read with wider rights, which SIM-CON-06 does not allow for CON-08 where a user is present, unless a person decides it. Leaving it to the plan (OI-08) does not settle this.
  - "Where the hub cannot tell whether words are a person's name, it treats them as one" has no test. For a person the hub holds no record for, it can be read as blocking any unrecognised word.

  Fix: the product owner and security lead decide, and the spec records it. Suggested: check the **question** only against people the asking user may open, so that a hidden name and an invented name give the same outcome (the other assistant already holds the question, so it learns nothing new). If the **reply** check keeps the full list, say what identity reads it, and that only a yes or no result leaves that step. Add a scenario: for a user who may not open a person, a question naming that person and one naming an invented person give identical replies. Replace the "cannot tell" sentence with a testable matching rule, or move it to OI-08 as a stated limit. Update Q7 and Story 2 scenarios 8 and 11.

## Worth fixing

- `spec.md` Story 2 scenario 4: "a delivery marker appears for a user who may open its item". A user who may also open a restricted source for the same question gets "ask in the hub" under FR-007, so no marker. Say "appears where that user's reply is fully answered".
- `spec.md` FR-015, Story 5 scenario 3, SC-007: "each well-formed question from an approved caller for a hub user gives exactly one AI query entry". F-019 DEC-F019-13 gives no AI query entry for the hub's own per-client 429, only a refusal entry. State that the same exception applies, since A-01 reuses F-019 unchanged.
- `spec.md` FR-023: "the hub's own clients" are not named, and a token with no client identity is not covered. Say where the list of hub clients is held, and that a token with no verifiable client is refused on every route.
- `spec.md` scope coverage, SYN §8.3 row: "Count 20 assumed for the Local pack (Q3)". Q3 is now decided.

## Assumed defaults for the approver

| Item | Default | Reviewer's view |
|---|---|---|
| Q6 F-019's `restricted` labels | Labels say what a field may hold; FR-007 works out what a reply does hold | Sound. It is less strict than the literal words of SF1 B2, so confirm it. The literal reading delivers no answer at all |
| Q7 Question naming a person | Not accepted; assistant not called | Restrictive on classes, but see B7: as written it reveals hidden people |
| Q8 Counts and delivery markers | FR-017 counts; new markers; 40 canaries unchanged | Sound. Achievable only once B2 is fixed |

## Checked and found sound

- **Observed**: `check_gate.py --gate G1` passes.
- **Observed**: the four file hashes in the G2 pack match the files; `spec.md` has 0 `[NEEDS CLARIFICATION]` markers and 12 "(assumed - pending review)" mentions, as the pack says.
- **Observed**: the 5 write attempts in `data/synthetic/seeds/sys-018.json` name no person, so FR-007's question check does not turn their "write refused" into "ask in the hub".
- **Observed**: `retail-facing` is the only ring-fenced scope in the seeded settings, so network and hub-wide records can still be delivered once B2 is fixed.
- Catalogue SYS-018, MS-29, MS-37, SIM-CON-01 to 10, SIM-MCK-08 and 10 to 12, SYN §8.3 and SYN-EXT-01 to 05 are carried correctly.
- Read-only behaviour, no outbound call, simulated mode only, and the sandbox and live blocks are stated and testable.
- Governance flags are answered, and none decides whether a legal obligation applies.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/029-assistant-interface-for-other/spec.md` | Draft, revision 2 | `d25566572caf` |
| `specs/029-assistant-interface-for-other/clarifications-pending.md` | Draft | `9d27fb3e6737` |
| Baseline documents, as listed in `BASELINE-MANIFEST.md` | FS v1.5, NFR v1.5, SIM v1.5, SYN v1.3 | Covered by the G1 gate check |
