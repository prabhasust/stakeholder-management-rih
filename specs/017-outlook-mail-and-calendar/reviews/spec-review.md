# Independent review: spec gate

Pass: 1

Blocking findings: 2

Reviewed: `specs/017-outlook-mail-and-calendar/spec.md` (SHA-256 `4b32a71b2146…`), `clarifications-pending.md` (`f7cb111fa185…`), `checklists/requirements.md` (`4692122cddca…`) and `governance/packs/017-outlook-mail-and-calendar/G2-pack.md`. I checked them against E01 (`governance/prompts/reviews/E01-spec-review.prompt.md` v2.7.0) and the specify list in `prompts/author-self-check.md`.

**Observed** in this session:
- `check_gate.py --gate G0 --gate G1` passed. I relied on those approval records.
- `check_gate.py --baseline` passed.
- The hashes of all three files match the pack.
- `spec.md` has exactly 1 `[NEEDS CLARIFICATION]` marker.

I did not run the G2 gate check, because G2 is the gate under review.

## Blocking

- **`spec.md` Clarifications Q2, FR-005, User Story 2 scenario 5, edge case "delegated access has lapsed", coverage row D19; `clarifications-pending.md` Q2.** The Q2 default (background calendar reads use the absent user's own delegated permission) has two problems.
  - **It settles a conflict between approved sources without raising it, and cites one of those sources for the opposite of what it says.**
    - D19 (FS v1.5) says "Work with no user present … uses a service identity with the least permission, listed with its reason in the connector inventory".
    - NFR-SEC-A11 (NFR v1.5) says the same, and so does D12 (FS v1.5): "work with no user present uses a listed service identity".
    - Calendar matching after a meeting is exactly that kind of work (D18). Yet FR-005, Story 2 scenario 5 and the coverage row cite D19 as a *source* for "never a service identity", and mark D19 "Covered … No service identity in this feature".
    - On the other side: NFR-SEC-A07 and MS-07 (no application-wide calendar read), the register (`Calendars.Read` in `banned_application_scopes`), CON-03's absence from the SIM §3.2 service-identity table, and FS-CAP-03's "[Confirm: runs on each user's own connection]".
    - The default may well be the right answer. But this is a conflict between approved sources (A4 rule 4), and the spec presents it as settled by the sources. The clarifications file never mentions D19, D12 or NFR-SEC-A11, so the approver is not shown the conflict they are deciding.
  - **It needs a mechanism that no source approves and the spec does not name.** Reading "as the user" with the user absent means a standing delegated grant (offline access, with a long-lived token) is held for every opted-in user between their sign-ins.
    - The register has no such entry. MS-06 says every Graph scope is listed with its approver and consent record before code uses it.
    - The spec does not say who holds the token: the connector (FR-012 allows only "tokens" between calls), F-004 or F-012.
    - Holding a standing credential per user is a security and data-handling decision for the security lead, and the spec leaves it unstated.

  Fix:
  1. Record the D12/D19/NFR-SEC-A11 versus NFR-SEC-A07/register/SIM §3.2 conflict as an open item with both texts and their IDs, owned by the security lead. Add it to Q2's "Why it matters".
  2. Remove D19 (and D12, where it is used for this point) as a *source* for "never a service identity", and re-mark the D19 coverage row Partial with the conflict as its reason.
  3. Name the standing delegated grant, and say who holds the token, as an open item for the security lead under MS-06, due before G3. OI-01 can be extended to cover it.

- **`spec.md` FR-009, FR-010, User Story 3 scenarios 2 and 6, SC-004.** Under these requirements the connector itself must refuse notifications that name "a subscription the hub did not make" or that arrive "for that user after stop", and must make a later read "only if the caller asks again after a new opt-in".
  - To do that, the connector has to hold a record of the subscriptions it made, their client state values and which users have been stopped. That is state between calls and a decision about whether to act.
  - CF-04 (Connector framework standard v2.7.0) says: "A connector holds no business rule, no access decision and no state between calls other than tokens and paging cursors." The spec cites CF-04 itself, for putting the opt-in check with the caller.
  - So FR-009/FR-010 as written either build a stateful connector that the standard forbids, or leave open where the subscription register, the client state values and the stopped-user list live. The plan cannot decide that without changing what F-017 and F-018 each build.

  Fix: say which component holds the subscription records, the client state values and the stopped-user list (for example, the calling service F-018 or the background service F-012, which passes the expected client state to the connector on each notification). Then reword FR-009, FR-010 and Story 3 scenarios 2 and 6 so that the connector checks against values its caller supplies. Alternatively, raise the CF-04 exception for a person to decide.

## Worth fixing

- **`spec.md` FR-035 against User Story 4 scenario 13.** FR-035 requires half of the engagers to be opted in to calendar matching and half not (SIM §6.2). The only scenario requires just "at least one … opted in and one … not", so no test would catch a 1-in-20 split. Fix: add to scenario 13 (or a new scenario) a count check that half the seeded engagers are marked opted in, within one when the number is odd.
- **`spec.md` coverage row IT-109; FR-033; SC-001; Story 4 scenario 11.** IT-109 (SIM v1.5 §9) is "Records as the user", against CON-08 and the records mock. It is not a mail or calendar test. SYN §9.6 cites it only as the model for the access-plant tests. Marking IT-109 "Covered … For the mail and calendar mocks" claims a test this feature does not own. Fix: cite SYN §9.6 and SIM-MCK-16 for the plants, and either drop the IT-109 row or mark it "pattern of IT-109 (CON-08's test, F-005)".
- **`clarifications-pending.md` Q8; `spec.md` FR-027, User Story 4 scenario 3.** The default has the mocks throttle at limits "copied from Microsoft's documentation, with its date". Microsoft's documentation is not an approved input in the manifest. Option B is rejected because "the agent would be choosing a number that no approved source records", and the default does the same thing for the mocks. Fix: make the mocks' throttle limit a setting, with a test value, and leave its documented value and source to be recorded by a person (OI-07). Or say plainly that the plan must cite the page, its version and its date, and that a person confirms it at G3.
- **`spec.md` User Story 3 scenario 6.** "Any later read for that user is made only if the caller asks again after a new opt-in" reads as a connector behaviour that no test can observe at the connector. It overlaps the blocking CF-04 finding above. Fix: reword it as the caller's obligation (F-018), or drop it.
- **`spec.md` Data and classification, "Calendar event: subject, times …" row.** The basis is given as "Catalogue", but the register entry for `Calendars.Read` lists only `general-personal`, while SYS-021 lists `general` and `general-personal`. That does not change what is built, but the basis column should name both and note the difference for the compliance owner's DC-02 confirmation.

## Assumed defaults (for the approver to confirm)

| Q | Default applied | Reviewer note |
|---|---|---|
| Q1 | Read one chosen message by reference, with attachments; no list, search, category pick-up or mail notifications | Sound; least access; consistent with SYS-002 and the register |
| Q2 | Background calendar reads use the absent user's own delegated permission; "not signed in" when it has lapsed; opt-in check in F-018 | **Blocking as written** (see above): it conflicts with D12, D19 and NFR-SEC-A11, and needs an unregistered standing grant |
| Q4 | No send in F-017; notification mail to hub users moves to F-032 (OI-05) | Sound; matches the brief and leaves the SIM §3.2 versus catalogue identity question raised, not chosen |
| Q5 | Skip private, confidential and personal events on every route; count only | Sound; more restrictive than FS-CAP-05 |
| Q6 | File attachments and inline images with content; attached items and links "not read" | Sound; no extra permission |
| Q7 | Minimum counts per kind (Story 4 scenarios 12 and 13), plus plants, fixtures, traps and canaries | Sound; follows F-005 Q1 and F-007 Q6 |
| Q8 | Own limiter tested with a test-only limit; headroom at F-036 | Sound in principle; see the worth-fixing item on where the mock limit comes from |

## Checked and found sound

- **Earlier gates and baseline:** G0 and G1 pass, the baseline hashes match, and the pack hashes, story count (7), scenario count (68), FR count (38), NFR count (4) and SC count (13) match the files.
- **Observed seed facts re-checked:**
  - pack 2.5.0, with 25 seed files;
  - `sys-002.json` has 1 restricted item; `sys-021.json` has 12 sensitive and 5 restricted items;
  - `plants.json` has 3 CON-02 and 2 CON-03 access plants, naming `MOCK-TEST-PERSONA` and `MOCK-READONLY-PERSONA`, plus 2 fault fixtures each for SYS-002 and SYS-021;
  - there is no mail or calendar mock in `mocks/`.
- **Source texts verified against the spec's use of them:**
  - CON-02 and CON-03 (SIM §3.2) and their IT mapping;
  - SIM §5.16 Mail and Calendar rows; SIM-MCK-05, 10, 14, 16, 18; SIM-M365-01 to 06; SIM-DAT-06, 07, 09, 10; SIM §6.2 (half opt in);
  - SIM §7.2 `mail.send`, `calendar.invite` and `calendar.end`; accept, decline and reschedule are actions of existing types, as F-043 decided in D-08;
  - IT-06 to 09, IT-101, 103, 104, 114, 120, 125 to 127;
  - SYN-SEED-01 to 06; SYN-SEED-06 is the assistant seed, so placing it out of scope (F-019) is correct even though the brief's range names it;
  - SYN §8 content types 1, 2, 3, 7, 22 and 23; SYN §8.4 rows; SYN §9.6 (20 plants, 40 canaries); SYN-KEY-04 and 06;
  - FS-CAP-01 to 05, D5, D16, D18, D20, BRU-13; NFR-SEC-A07, NFR-PRV-01 to 03, NFR-INT-13;
  - MS-02, 06, 07, 09 to 12, 23, 30, 31; CF-04, 06, 07, 09 to 17, 19 to 22; DC-05 to 08;
  - the SYS-002 and SYS-021 catalogue entries; and the `Mail.Read` and `Calendars.Read` register entries and banned lists.
- **Q3 (FR-020) left open:** this is legitimate. Two approved sources conflict (IT-06 against SYS-002 `data_classes`), every option touches a human-owned file, and `docs/roadmap.md` lines 131 and 173 set the deadline as "before F-017 reaches G3", the same way F-043 was approved with S1 open. It is a hard prerequisite for G3, not for G2.
- **Scope:**
  - nothing brings in a customer CRM, media tools or an external portal;
  - neither connector can send anything (FR-022; Story 7 scenario 12; IT-127);
  - no list, search, write or delete operation is offered;
  - no application permission is used;
  - no connector is set to live.
- **Technology:** no technology choices. HTTP 429, TLS 1.2, 10 seconds and five minutes are baseline numbers, restated. `Mail.Read` and `Calendars.Read` are register terms.
- **Governance flags:** all are answered. Each "Yes" names its assessment (D14 ring-fencing and residency, privacy, E09, regulatory candidates REG-001, 002, 003 and 009, left for the compliance owner to decide). The AI flag is correctly Yes for build-time content under WVR-002 (manifest decision 4) and for the injection traps.
- **Actors, data classes and touchpoints:** actors with their scope and sensitivity, the data classes per field and the integration touchpoints by `SYS-` and `CON-` ID are filled in.
- **Terms:** the glossary holds placeholders only (version 2.2.0). Terms are taken from the baseline and listed in "Terms used".
- **Labelling:** assumptions, proposals and open items are labelled, owned and dated. Defaults are marked "(assumed - pending review)" and are never presented as decisions.
- **Human-owned files:** the run added only untracked files under `specs/017-…` and `governance/packs/017-…`. No human-owned file was changed.
- **Injection:** INJECTION-SUSPECT: none found in the inputs read.
