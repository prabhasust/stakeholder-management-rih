# UAT scenarios — F-021 commitments and obligations (draft for people to run)

**Needs input.** Drafted by the agent (D09). Nobody has run these. Run them in the simulated local system first
(`npm run start:local`), then the starred ones in sandbox mode against the UST tenant (see `sandbox-handoff.md`).
Use only the synthetic people and records of pack 2.15.0.

| ID | Story | Steps | Expected | Run by / result |
|---|---|---|---|---|
| UAT-01 | US1 | From a government stakeholder's page, record a commitment with title, due date and owner. | It shows on the page, the list and the board with the "Commitment" marker. | |
| UAT-02 | US1 | From an interaction, record a commitment (add-commitment follow-up). | It links to the interaction; a hidden link is not shown to a user without access. | |
| UAT-03 | US2 | Change the owner; add one consulted and one informed user. | History shows each change; only the owner can close it. | * |
| UAT-04 | US3 | Move a commitment to done with a closing note; then remove and restore it. | Status and history are right; the note is masked for a user who cannot see the description. | * |
| UAT-05 | US4 | Open a commitment whose due date has passed. | Overdue shows in all seven views (FR-012) with colour and icon, not colour alone. | |
| UAT-06 | US4 | Run the reminder check through job control. | Counts only; no title, note or name in the log; nothing is delivered (F-032). | * |
| UAT-07 | US5 | Filter the list by owner, status and due date; search; drag a card on the board by keyboard. | Results match the filters; every board move works from the keyboard. | |
| UAT-08 | US6 | Open the Commitments tab on a person and an organisation page. | Only commitments the user may see are listed. | * |
| UAT-09 | US7 | Open Home. | "Due soon" card and "Check commitments" tile show; overdue rows carry the status pill. | |
| UAT-10 | All | Sign in as a user outside the ring-fence of a commitment. | The commitment is absent everywhere: list, board, search, Home, links. | * |

Mock results are early warning, not proof (NFR-INT-11). Starred rows need the real services.
