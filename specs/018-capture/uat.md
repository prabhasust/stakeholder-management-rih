# User acceptance record — 018-capture (draft by agent; people run and sign)

All data is synthetic (the seeded capture pack). Scenarios drawn from the "Independent Test" of each user story in `spec.md`.

## Scenarios
| UAT ID | AC / FR IDs | Persona | Steps | Expected result | Test data (generated only) |
|---|---|---|---|---|---|
| UAT-01 | US1, FR-001 to FR-005 | Seeded engager | Save a seeded email and a seeded meeting from Outlook (sandbox add-in is not built: use the hub's save door); save the same email twice; save another user's email | One capture item per save; the repeat gives the same item; another user's email is refused | CAP-C01, CAP-C14 |
| UAT-02 | US2, FR-006 to FR-009 | Opted-in engager; non-opted engager | Opt in, then play meeting IT-07; opt out | Only the opted-in user is offered the meeting; switch ships off by default | IT-07, opt-in rows |
| UAT-03 | US3, FR-016, FR-021 | Seeded engager | Open the inbox; confirm one item with edits; try to confirm one with a person lacking a role; dismiss one | Confirmed item becomes an interaction; missing role is refused; dismissed item leaves the inbox | Capture answer key |
| UAT-04 | US4 | Two engagers | Both save the same email; first confirms; open the second's item | Second sees "already recorded" and one interaction exists | CAP-C16 |
| UAT-05 | US5, FR-024 | Seeded engager | Confirm emails with attachments at each sensitivity, documents up then down | Files carry the interaction's sensitivity; failed ones show "Not stored yet…" and are retried | Attachment cases |
| UAT-06 | US6 | Seeded engager | Paste the three note qualities, including 500 words; confirm one, dismiss one | Notes kept as entered; no body text stored | Three note cases |
| UAT-07 | US7, NFR-UX-02 | Seeded engager | Open the app in Teams tab (desktop and mobile, 390×844), log an interaction | Same steps work; sign-in succeeds in Teams | Seeded user |
| UAT-08 | US8 | Each seeded user | Read the capture rate | Matches the answer key | Rate history |
| UAT-09 | US10, FR-030 | Seeded engager | Switch each fault mode on in mail, calendar, documents, records; save, match, confirm | Plain-words messages; nothing lost; alert once | Fault scenarios |
| UAT-10 | FR-044 / ring-fence | User without scope | Try to open a ring-fenced capture item | Same refusal as an unknown item | CAP-C30 |

## Results (filled by the people who ran them)
| UAT ID | Run by | Date | Environment | Result (pass / fail / not run) | Evidence | Defect ID |
|---|---|---|---|---|---|---|
| UAT-01 to UAT-10 | | | | not run | | |

## Sign-off
- Business owner (name, role, date):
- Accepted with conditions (list, owner, due):

Rules: a test report is not a sign-off; "not run" is never counted as pass.
