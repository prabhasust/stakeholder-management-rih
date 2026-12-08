# Independent review: plan gate

Blocking findings: 7

Pass: 1. Feature F-018, 8 Dec 2026. Prompts followed: E02 and E03, with the plan list of `prompts/author-self-check.md`.
Verdict: **Not ready**.

`spec.md` has not changed since G2 (`check_gate.py --feature 018 --gate G2` and `--baseline` passed, Observed). The
hashes in G3 pack §1 match the files (Observed, `shasum`). I did not parse the OpenAPI file or resolve its `$ref`s:
that command needed an approval this run did not have.

## Blocking

- **B1. `data-model.md` §3 (lines 108-114), `plan.md` G2 note 1: an older "on" record can turn matching back on.**
  G2 condition R1 forbids this. The design takes the newest *readable* row and writes "off" only when *no* row is
  readable.
  - A user with `network` opts in. They gain `retail-facing` and opt out (the "off" row needs both scopes). They then
    lose `retail-facing`. The "off" row is unreadable, the old "on" row is readable, and the calendar is read.
  - A `network` user moves to `retail-facing`, where the hub records "off", then moves back. The "off" row is
    unreadable and the old "on" row wins.
  - A clearance that is raised and then lowered does the same.

  TS-14 does not play these paths. Fix: design a rule under which an "on" row stops counting once the user's access has
  changed or a later decision exists. Archiving older readable rows covers the first path but not the second. If the
  rule needs a change to FR-041, give it to the security lead. Add all three paths to TS-14. (FR-006, FR-007, R1)

- **B2. `data-model.md` §2, §2.1, §2.2: the two columns cannot hold what the design puts in them.** `proposedMatches`
  and `proposedSummaryAndFields` are limited to 4,000 characters (`capture-item.schema.json`).
  - 40 people at about 110 characters each (ordinary name and work email, plus the JSON keys) is about 4,400. At the
    stated maximum lengths it is over 20,000.
  - 20 attachments with a reference of up to 512 and a name of up to 255 characters can reach about 17,000.

  A meeting or email with many people or attachments would be refused by the store. No behaviour is defined for that.
  Fix: either widen the columns in CR-F018-01, or set caps and a truncation rule that provably fit, and test the
  largest case. (FR-001, FR-004, FR-019, FR-021)

- **B3. `data-model.md` §9 (lines 212-213): the confirm change set can exceed the store's limit.** The limit is 60
  writes (`record-store-connector.ts:49`), and topic associations count as writes. The design's maximum is
  1 interaction + 40 links + 10 topics + 1 item + 1 rate record + 20 waiting references = **73**. The text says this is
  under 60. A large confirm would fail every time. Fix: raise the limit in CR-F018-01, or lower the caps, or create the
  waiting references another way that cannot lose an attachment. Test the maximum case. (FR-016, FR-024)

- **B4. `data-model.md` §2.1 (line 58), `capture-ports.md` §2 (`source-people.ts`): the user's own address is dropped.**
  - Story 4 sc. 3 says that if the first engager did not link one of the matched people, "the second engager included",
    the second engager's item must name the owner. With the second engager removed from the list, the item closes as
    "Already recorded", and they are never told to ask to be added.
  - FR-004 and FR-011 pre-fill every matching sender, recipient and attendee. Without the user, an email between one
    stakeholder and the user is proposed with no internal person, so confirm fails with `confirm_rule_no_internal`
    until the user adds themselves.

  Fix: keep the user in the source people, the proposal and the "Already recorded" comparison. Add the case to TS-30.
  (FR-004, FR-011, FR-016, FR-020)

- **B5. `data-model.md` §2: nothing records whether an item was matched or saved by hand.** Several behaviours depend
  on it: no read of a *matched* item's original while opted out; `readChosenEvent` for a *hand-saved* item; the
  cancellation re-check over *matched* items; and the DEC-F018-05 interim. No column or JSON field holds it. A rate
  record cannot stand in, because a hand-saved meeting that matching also finds gets one too. Fix: add the origin to
  the item (and to the "hand-saved then matched" rule), and keep it for as long as it is needed. (FR-007, FR-008,
  FR-027, FR-038)

- **B6. DEC-F018-06 (`plan.md` line 450), ADR-F018-04 decision 3: the retry budget loses attachments in an ordinary
  outage.** Eight attempts at least 10 minutes apart, on a 10-minute tick, are used up after about 70 to 80 minutes of
  a signed-in user. `retries_used_up` is final and has no way back. SC-008 requires 100% of such attachments to be
  stored after the document store recovers, and NFR-AVL-11 says none lost. TS-33 does not test a long outage. Fix: do
  not count "store unavailable" or "throttled" against a final limit (alert at 8 and keep trying at a slower rate), or
  use a back-off that spans days. Otherwise the product owner and compliance owner must accept a third exception
  through a spec change. (FR-024, SC-008)

- **B7. `capture-bff.openapi.yaml` `saveToCaptureInbox`, ADR-F018-02 decision 7: two requests can create two items.**
  Save is "look for an item, then create" with no lock, and the Idempotency-Key covers only a retry of one request. A
  double click in the add-in, or a save while a matching run is offering the same meeting, gives two items (and
  possibly two rate records). The only lock is between matching runs. Fix: one lock per user and source around "look,
  then create", used by both save and matching. Add concurrent cases to TS-04 and TS-17, and record the one-process
  limit with DEC-F018-08. (FR-003, FR-012, FR-038, SC-001)

## Worth fixing

- **W1. Real-store enforcement of owner-only** (`data-model.md` §8, ADR-F018-01). The rule is designed in F-006 and
  the mock only. MS-17 secures rows by owning team, which would let team colleagues read each other's capture rows
  directly in Dataverse. Record the table ownership type and security-role depth that make the rule true there (MS-16),
  and have the security lead decide it with OI-10.
- **W2. Delegation and G3 decisions** (`checklists/open-items.md`, G3 pack §5 and §8).
  - DEC-F018-13's interim is "Built as A". This is the less restrictive option, but DLG-001 requires the most
    restrictive one for an undecided security control.
  - OI-02 is due at G3 (spec), but the pack's recommendation does not ask for it.
  - The spec's proposals P-01 to P-19 and assumptions due at G3 are not listed for the approver.
- **W3. No `note` interaction type** (`data-model.md` §2.2, DEC-F018-18). `data/synthetic/config/interaction-plan.json`
  has `email` and `meeting` but no `note` (Observed). The "checked by TS-27" assumption is already false. Add the type
  in CR-F018-07, or drop `note` from the pre-filled type.
- **W4. State that has nowhere to live.**
  - "Interaction no longer openable" has no `attachmentState` or `alerted` value, so it would alert on every tick.
  - "3 failed runs in a row" has no stored counter, and a restart resets an in-memory one.
- **W5. Attachment writes** (`data-model.md` §9, §11; contract `confirmCaptureItem`).
  - The attempt made at confirm can overlap a tick retry, and `nextAttemptAt` has no initial value.
  - Document create, association and archive are separate steps, so a retry can make a second document row. Use one
    change set or a deterministic document id.
  - Say that each `attachmentRef` in `ConfirmRequest` must be a storable entry of that item, and add it to the threat
    model.
- **W6. Contract mismatches.**
  - `source_throttled` is 503 in `x-srih-reasons`, TS-06 and S1, but also appears under the 429 `Throttled` response.
  - `already_recorded` says "Body carries AlreadyRecorded", but the 409 is a plain `Problem`.
  - `ProposedPerson` has no `part`, so "Email from {sender}" cannot be shown when the source is unavailable.
- **W7. Tests and wiring.**
  - No test drives the web app's `capture-session-tick.ts` (at sign-in, then every interval). TS-12 uses the scenario
    action, so FR-009 could pass with the tick unbuilt.
  - No contract operation gives the web app `capture.sessionTickMinutes`.
  - Story 7 sc. 2 (successful single sign-on against the identity mock) has no test; TS-34 covers only failure.
- **W8. Threat model** (E03 checks 1 and 9). No threat covers the app-registration change that lets Teams and Outlook
  clients request hub tokens (OI-02), or a confirm naming an unlisted attachment.
- **W9. Architecture view** (E02 check 6). `architecture.md` §16 has a context diagram and sequences, but the
  container view is only a table.
- **W10. Cross-references.**
  - `data-model.md` §10 cites DEC-F018-18 for the rate range; it is DEC-F018-17.
  - ADR-F018-05 cites TS-35 for the add-in CSP; it is TS-34.
  - `capture-screens-ui.md` §5 cites TS-33 for axe; it is TS-40.
  - The notice to outside people is due at G5 in `privacy-assessment.md` §10 and before G7 in DEC-F018-26.
  - `data-model.md` §14 lists sources with no hash.

## Assumed defaults for the approver

| Default | Value | Review note |
|---|---|---|
| DEC-F018-02, -03 | 10-minute tick; matching limits | See W4, W7 |
| DEC-F018-04 | 4,000-character notes | No objection |
| DEC-F018-06 | 8 attempts, 10 minutes apart | **Do not accept as is (B6)** |
| DEC-F018-07, -10, -11 | Alerts through F-008; reply prefixes; page 25 | No objection |
| DEC-F018-12 | Combined scope, lowest clearance | Interacts with B1 |
| DEC-F018-14 | No Teams library | Proved only in the sandbox |
| DEC-F018-15 | 40 people, 20 attachments | **Does not fit storage or the change set (B2, B3)** |
| DEC-F018-16, -17 | Open is a POST; rate range | No objection |
| DEC-F018-18 | Type codes `email`, `meeting`, `note` | See W3 |
| Plan assumptions | Hidden-tab timers; seeded opt-in at T − 30 days; `occurredAt` | No objection |

Still for a person at G3: DEC-F018-05 (if it is not approved, FR-038 and Story 1 sc. 8 are only partly met),
DEC-F018-13, OI-02 and OI-10. DLG-001 does not delegate security controls or data handling.

## Checked and found sound

- All 21 constitution principles are mapped to controls or marked as having none. Open items are not marked passed.
- FR-001 to FR-045, NFR-001 to NFR-003 and SC-001 to SC-013 each map to a component and a test. B1 to B7 are faults in
  those designs, not missing rows.
- No new npm package, Graph scope, service identity towards Outlook, subscription, stored token or background read.
- Browser, tab and add-in call only the backend-for-frontend. Processing locations, cost (zero, with reasons, owner
  named) and rollback are stated.
- The code facts I sampled hold: `CalendarPort` 1.0.0 has no shared identity and refuses opted-out reads; `MailPort`
  gives `stableIdentity`; `storeDocument` stores once by `hubDocumentId` and applies the label on each call; the
  confirm rules are F-016's three.
- References only while an attachment waits; no body or content is kept; note text is column-secured with logged,
  fail-closed reads.
- Hidden people and hidden interactions are designed to look unknown; another user's capture record answers as missing.
