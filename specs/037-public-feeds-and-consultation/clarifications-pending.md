# Clarifications pending — F-037 Public Feeds and Consultation Portal Connectors

Written at the specify stage on 2026-12-04 with no person available (`prompts/clarify-headless.md`). All five questions are now **decided** in spec feedback 1 (`review/spec-feedback-1.md`, 2026-12-04, the coordinator acting for the product owner under the overnight delegation of 4 December 2026). Each decision is applied in `spec.md` (Clarifications, session "spec gate, feedback 1") and marked **Decision**. Spec feedback 2 (`review/spec-feedback-2.md`, 2026-12-05) repeats feedback 1 word for word and re-confirms every decision below. No `[NEEDS CLARIFICATION]` marker and no assumed default is left. The product owner may widen any decision later by change request.

`assumed=0 decided=5 open=0`

## Q1 — Which connector reads open consultations?

- **Question**: SIM 3.2 says CON-16 "Reads consultations and submissions", and the F-045 roadmap entry names CON-16 for open consultations. But SIM 5.4 puts `GET /policy/consultations?status=open` on the public directory and policy feeds mock, which CON-15 reads, and SIM 5.5 gives the portal only `POST /gov/submissions` and `GET /gov/submissions/{id}`.
- **Why it matters**: It decides which connector F-045 calls, and whether the portal mock needs an interface that SIM does not define.
- **Options**:
  - **A** — CON-15 reads all three SIM 5.4 feeds, consultations included. CON-16 reads a submission's receipt and status, and with it the consultation the submission answers.
  - **B** — CON-16 reads consultations from the portal mock. The portal mock gets a consultations interface that SIM 5.5 does not define, and the SIM 5.4 consultations feed is not used.
  - **C** — Both connectors read consultations, each from its own mock. The same consultation is held in two places and could disagree.
- **Decision** (spec feedback 1 item 2): **A**, recorded explicitly. The portal mock gets no consultations interface; SIM 5.5 is used as written. The conflicting human-owned texts (Catalogue v2.7.0 SYS-023 `purpose: "Reads consultations and submissions"`; `features.yml` F-045 "Uses the consultation portal connector (CON-16) and its mock"; SIM v1.5 §3.2 row CON-16, same words as the Catalogue) are updated by their owners by change request: open item OI-02 in `spec.md`. Until then F-045 plans against CON-15 for consultations. The CON-16 coverage row is marked Partial for this reason.

## Q2 — Scope, sensitivity, responsible person and audience of a public item in a seed

- **Question**: SYN-SEED-02 needs each seed item to carry scope, sensitivity, responsible person and who may see it. No source says what published directory entries, policy items and consultations carry.
- **Why it matters**: The mocks apply a copy of the access rules from these values (SIM-MCK-16), and later features take them as given.
- **Options**:
  - **A** — (rejected) Public items: General, in more than one placeholder scope at once, each scope's data steward as responsible person, read only by the reading connector's service identity.
  - **B** — Public items in the Network scope only, like the existing fault fixtures.
  - **C** — No scope on public items; a separate "public" marker.
- **Decision** (spec feedback 1 item 1): **B**. Each directory entry, policy item and consultation carries one scope, Network, as the existing SYS-013 fault fixtures do (FS-ACC-03: each record belongs to one ring-fence scope). Sensitivity General; the Network scope's data steward is the responsible person; read only by the reading connector's service identity, every other caller refused. Retail-facing consumers need no access because only the service identity reads the mocks. Submissions keep the lodger's scope. Whether a seed item's scope carries to a hub record is for F-044 and F-045 to decide when they create one. Option A was rejected by review: "every scope" goes against FS-ACC-03.

## Q3 — Data classes sent and read

- **Question**: The Catalogue lists only `public` for SYS-013 and SYS-023. A directory entry holds a person's name and position title, which DC classes as `general-personal`. A submission's status is not published. What may be sent, and how is what is read classed?
- **Why it matters**: NFR-INT-08 drops any field the target is not approved to receive; the class of what is read decides logging and display.
- **Options**:
  - **A** — Send only `public` values: organisation, point in time, status filter, and the portal's own receipt identifier. Class what is read by DC: people's names and titles `general-personal`, submission status `general`, the rest `public`.
  - **B** — Treat everything read as `public`, as the Catalogue lists.
  - **C** — Treat the receipt identifier as `general`. The filter would then drop it, and CON-16 could not read anything.
- **Decision** (spec feedback 1 items 4 and 12): **A**. The receipt identifier is not published; it is classed `public` for sending only because it is the portal's own identifier, sent back to the portal that issued it. Nothing else is sent. This is an explicit point for the compliance owner at G2, and open item OI-04 asks the Catalogue owner whether to list `general` for SYS-023.

## Q4 — How many items must each seed hold?

- **Question**: SYN 9.2 gives no counts for directory entries, policy items, consultations or submissions. SYN 7.3 gives 24-month pilot volumes for people changes (45 acting, 25 moves, 15 departures, 30 arrivals), but the Pilot pack is not built in this build.
- **Options**: **A** — minimums per kind and per scenario (FR-024); **B** — the SYN 7.3 pilot volumes; **C** — fault fixtures only, as today.
- **Decision** (spec feedback 1 item 12): **A**. Spec feedback 1 items 5 and 8 add to the minimums: the B4 consultation opens at T−8 months and closes at T+21 days and appears in the policy-items feed from its opening; submissions are in at least two of the proposed statuses received, under review, closed. Spec feedback 2 item 5 re-confirms the B4 dates after review pass 2 questioned them. Showcase step 14 ("A consultation opens") is played by the `policy.publish` sample scenario (US4-16). Under the feedback's "most restrictive" rule, the B4 consultation is one pack item with one identifier in both feeds (Assumption A-07 in `spec.md`, owner product owner and test lead, due G3).

## Q5 — Who writes the new synthetic content?

- **Question**: Directory entries, policy items, consultation papers and submissions are new pack content. Waiver WVR-002 lets the coding agent write synthetic content for F-003 and F-048 only.
- **Options**: **A** — the pack generator builds them from the screened cast, the pack's organisations and fixed templates, no AI; **B** — ask the product owner to extend WVR-002 to F-037.
- **Decision** (spec feedback 1 item 12): **A**. No AI writes any content; no waiver is asked.

## Not clarifications: items for a person

- **OI-01**: FS-R2-05 (submissions tracker) is not brought into the pilot build and no feature carries it. A roadmap decision for the product owner at replanning (spec feedback 1 item 12: stays a roadmap item).
- **OI-02**: change requests to the SYS-023 `purpose` text and the F-045 description to match Decision Q1. Owners: product owner, Catalogue owner.
- **OI-04**: receipt identifier class for SYS-023. Owners: Catalogue owner; compliance owner at G2.
- **OI-05**: content type 13 submission drafts and review comments have no carrying feature. A roadmap decision for the product owner (spec feedback 1 item 11).
