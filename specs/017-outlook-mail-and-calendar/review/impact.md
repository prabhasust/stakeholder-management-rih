# Impact of spec feedback 1, 2 and 3 on downstream artifacts — F-017

**Ready for review.**

**Observed** (2026-12-04): this feature folder holds only `spec.md`, `clarifications-pending.md`, `checklists/requirements.md`, `review/` and `reviews/`. There is no `plan.md`, `research.md`, `data-model.md`, `contracts/`, `quickstart.md` or `tasks.md` yet. No downstream artifact in this feature needs to change.

## What the plan (G3) must take from this round

| Change in `spec.md` | What the plan must reflect |
|---|---|
| Decision Q2: no calendar call without the signed-in user's own token; no service identity, standing grant or offline token (FR-005; Story 2 scenario 5) | No token store and no offline-access scope in the design. The connector specification (FR-014) says reads with no user present are not built (OI-08) |
| Feedback decision 2: the connector is stateless; F-018 (through F-012) holds subscription records, client state values, change points, opt-in state and the stopped-user list (FR-009, FR-010, FR-012; Story 3; SC-004) | The contracts carry the expected client state, the change point and the opt-in state as inputs on each calendar call and notification. Subscription set-up returns its reference, expiry and client state to the caller. There is no "stop for a user" operation; removal is by subscription reference |
| Decision Q3: nothing above `sensitive` for mail, nothing above `general-personal` for calendar (FR-020, FR-039; Story 4 scenario 25) | The pack generator change in F-017 replaces the restricted item in `sys-002` and the sensitive and restricted items in `sys-021` (**Observed** in pack 2.5.0). The data-class check covers every seed item |
| Feedback decision 4: exactly half of engagers opted in (FR-035; Story 4 scenario 13; A-07) | The answer key records the opted-in and not-opted-in counts |
| Decision Q8: mock self-throttle limit is a setting with a Proposal value (FR-027; P-05) | The plan proposes the value with its reason; it cites no Microsoft documentation |
| Feedback 2 round and review pass 2: removal at opt-out may fail (FR-010; Story 3 scenario 6; P-06) | The remove-subscription contract returns the shared errors ("not signed in", "throttled", "unavailable") and never reports removal on failure |
| Self-check after feedback 2: CF-02, CF-05 (FR-015, FR-017; Story 7 scenarios 1, 8) | The contracts take and return the hub's own form only. The plan says where any credential of the connector's own comes from in each mode, and adds no credential beyond the user's delegated token towards Outlook |
| Self-check after feedback 2: manifest decision 5, SYN-SAF (FR-038; Story 4 scenario 24; A-09) | The generator change names only people from the pack's cast, and the seed check confirms it. The pack records how its names were screened |
| Review pass 2: Q3's effect on IT-06 and SIM §5.5 "Correspondence" (OI-09) | Letters attached to seeded emails carry no restricted marking. The plan does not invent another route for IT-06 |

**Observed** (2026-12-05): spec feedback 2 restates spec feedback 1 word for word. Its round changes the spec text as listed in the last four rows above. No decision changed. There is still no plan, data model, contract or task file in this feature.

**Observed** (2026-12-05): spec feedback 3 keeps Q3 for this build and changes text only. The SIM §5.5 "Correspondence" coverage row is split: the letters are Covered, and the restricted part is Out of scope with Decision Q3 as the reason. OI-09 is due before F-018's spec gate. The plan takes nothing new from this round beyond the last row of the table above. There is still no downstream file in this feature to change.

## Impact of plan feedback 2 (2026-12-05)

Plan feedback 2 changes two lines of `spec.md` (FR-004's ceiling and Story 1 scenario 8) and adds one heading (`checklists/spec-changes.md`). G2 is therefore stale by design and G3 re-approves the spec. Downstream, in this feature:

| Artifact | Changed? | What |
|---|---|---|
| `plan.md` | Yes | Summary, branch-tip text, P5 parse, requirement map, access design, threat summary, decisions (DEC-F017-13, 19, 20 decided; DEC-F017-21, 22 added; OI-F017-01, 02 decided), tasks-stage rules |
| `contracts/outlook-ports.md` | Yes | `takeNotification({notification, lookup})` per entry; `readAttachment` request sequence and ceiling; `readChanges` `removed` rule. `CalendarPort` stays 1.0.0 (not yet released) |
| `data-model.md` | Yes | §2.2 ceiling, §3.2–3.3 `removed` bypass, §3.4 `ExpectedSubscription` and `refused`, §4 `CON02_ATTACHMENT_CEILING_BYTES` |
| `research.md` | Yes | R-04, R-05, R-10, R-14 |
| ADR-F017-03, CON-02, CON-03, `calendar-mock.md` | Yes | Per-entry check; request sequence; error rows; multi-entry body and in-process event removal in the mock |
| `test-strategy.md`, `threat-model.md`, `privacy-assessment.md`, `quickstart.md` | Yes | T-CTR-00, T-ATT-03, T-CHG-03, T-CHG-04 added; T-SUB-02, T-CHG-01, T-PRV-02, T-ATT-02, T-OPT-01/02 reworded; S-08, D-04, L-07, PR-04 added; D-03, C-03 controlled |
| `docs/architecture/architecture.md` §10 | Yes | Context, B5, S1, S3, S5, S6 |
| `checklists/spec-changes.md`, `checklists/open-items.md` | Yes | Rewritten for this round |
| `tasks.md`, `analysis.md` | Do not exist yet | The tasks stage must take: T-CTR-00 first; at most 40 tasks; one change request per task |

Other features: **F-018** must supply `lookup(subscriptionRef)` from its subscription records and opt-in record, handle per-entry refusals, and treat a `removed` change (reference only) as a deletion. F-018's storage ceiling for attachments can rely on CON-02 never returning more than 4 MiB (Proposal value). These are added to the F-018 row below.

## Other features affected (for replanning; a person decides)

| Feature | Effect |
|---|---|
| F-018 (capture) | Owns the opt-in record, its check, the stopped-user list, the subscription records and the change points. It must handle a failed subscription removal at opt-out (P-06). It cannot meet IT-06 while Q3 stands, because the restricted letter has no route through mail; OI-09 must be settled before F-018's spec gate. It must also settle FS-CAP-03's 30-minute measure for users who are not signed in, after OI-08. From plan feedback 2: its notification route passes `takeNotification` a per-subscription `lookup` and acts on per-entry outcomes; it treats a `removed` change as a deletion; CON-02 refuses attachments above the 4 MiB ceiling (Proposal) |
| F-012 (background service) | Runs F-018's scheduled work. That work makes no calendar read with no user present until OI-08 is settled |
| F-043 (scenario engine, merged) | Under Decision Q3, F-043 Story 3 scenario 3 (a restricted letter played as an attachment to a government email) loses its input: the mail mock accepts nothing above `sensitive`. Q3 does not close item S1. S1's owner, the catalogue owner, must accept this loss. That acceptance is part of the same open item, OI-09 (catalogue owner and product owner, before F-018's spec gate), whose choices are (a) reverse Q3 for SYS-002 by catalogue change, or (b) retire or reword IT-06 by baseline change request |
| Baseline (SIM v1.5) | IT-06 and the restricted part of SIM §5.5 "Correspondence" cannot be met through mail while Q3 stands. One of OI-09's choices needs either a catalogue and register change or a baseline change request. A person decides |
| F-036 | Measures the 50% headroom (Decision Q8; OI-07) |

## Impact of convergence feedback 1 (2026-12-06)

No spec, plan or contract changes. `tasks.md` changed only by ticking T016, T039 and T040.

| Affected | Effect |
|---|---|
| F-014 | Takes pack 2.6.0 alone ("One bump, F-014 first"). F-017 stays at 2.5.0 on its branch |
| F-017 at merge | The coordinator assigns the next minor version at merge (DEC-F017-14), sets `packVersion` and the notes' Base values row, and runs `npm run generate` and `npm run validate`. The two version tests pass only after that |
| F-006, F-009 | Schema pins unchanged (2.5.0) on this branch. **Inferred**: when F-014 or F-017 merges with a higher version, those pins need the owners' change request (as F-013 CR rows 1 to 3) |
| F-018 | Carries FS-CAP-06, FS-CAP-07, FS-CAP-09 and FS-CAP-10. F-017 records them as carried, not closed |
| Compliance owner | NFR-PRV-01 stays Partial until the privacy review is signed |

## Impact of pr feedback 1 (2026-12-06)

No spec, plan, data-model or contract change; no seed, generated file or answer-key change (`npm run generate` left
them byte-identical). `tasks.md` unchanged. The row "F-017 at merge" of the convergence round above is superseded:
the version is 2.7.0, and the steps are pr feedback 1 item 3.

| Affected | Effect |
|---|---|
| F-014 | Merges first. F-017 is rebased on it before F-017 merges |
| F-006, F-009 | Under CR-F017-05 (`S/change-requests.md`, Proposed), the `packVersion` const in `access-answer-key.schema.json` (F-006) and in `access-change-answer-key.schema.json` and `directory-change-records.schema.json` (F-009) goes from 2.6.0 to 2.7.0 at the rebase. Accepted for the owners by the coordinator under DLG-001; a person re-approves at G5. Not changed on this branch |
| Identity seed `sys-001` | Gets a new generation at the rebase; the product owner records the version-only directory review (human-only) |
| F-018 | Its routes must take the gateway `reference` only from the validated token's `oid` (`S/sandbox-handoff.md` §5). Input for F-018's plan |
| Mocks (`mocks/outlook-mail`, `mocks/outlook-calendar`) | Import `MAIL_FOOTER`, `CALENDAR_MARKING` and `graphLocalTime` from the new generator halves; no behaviour change |
