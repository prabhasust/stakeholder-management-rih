# Impact of spec feedback 1 on other artefacts

Feedback: `review/spec-feedback-1.md`. Changes were made to `spec.md` and `clarifications-pending.md` only.

| Artefact | State | Effect |
|---|---|---|
| `governance/packs/016-interaction-history/G2-pack.md` | Exists | Updated: hashes, counts (11 stories, 35 FRs, 13 SCs), Q6, changes since last approval |
| `checklists/requirements.md` | Exists | Notes updated for Q6 and FR-035; all 16 items still ticked |
| `reviews/spec-review.md` | Exists (pass 1, before this change) | Describes the earlier hash `37ba17ff9d2c`; a new independent review pass is needed against the new hash |
| `plan.md`, `data-model.md`, `contracts/`, `quickstart.md` | Not yet written | The plan must add: soft-delete, archive and restore operations with 401/403 refusals; a lifecycle state on the interaction (needs the F-005 schema change already planned for topics, A-03, ADR and change request); the "archived by me" restore list; a draft-owner-only read and update rule; the Relationship Owner "owned stakeholders" rule (Q6); the generator cases of FR-031 items 10, 13, 14 |
| `tasks.md` | Not yet written | Tests first for each Story 11 scenario, and for Story 3 sc. 12 and Story 4 sc. 7 |
| Glossary (`governance/harness/glossary.yaml`) | Human-owned | Proposed terms to add: access probe, canary sweep, one start command, archive, soft delete (listed in the spec's "Terms used") |
| Other features | Not edited | F-014 "last contact" and Roles seen, F-027 reports and F-028 AI must leave archived and soft-deleted interactions out; the spec states the rule, those features adopt it |

## Reviewer notes

- A-05: no change, as the feedback says. The person compares the rebuilt F-013 timeline text at G2.
- Story 8: the pack's records seed already holds 3 commitments with status "overdue" (`sys-006.json`), so no pack addition was needed for the overdue test; FR-031 item 10 now says so, and the answer key gives the expected order. The generator may add upcoming commitments if the test needs them.
- FR-035 restore listing (how a role finds an item to restore) is labelled a Proposal because no source says how.

# Impact of tasks feedback 1 on other artefacts

Feedback: `review/tasks-feedback-1.md`. Changed: `tasks.md`, `analysis.md`, `test-strategy.md` (TS-13 kept-reply case), new `review/carried-after-CR-F016-06.md`.

| Artefact | State | Effect |
|---|---|---|
| `governance/packs/016-interaction-history/G4-pack.md` | Exists | Holds the earlier `tasks.md` hash (`27c782dec71c`); refresh the hash and the note on CR-F016-06 |
| `governance/packs/016-interaction-history/analysis-report.md` | Exists | Findings I1, C1, I2, I3, U1, C2, C3 and I4 are now resolved in `analysis.md`; mirror that |
| `test-strategy.md` | Edited | TS-13 names the kept-reply case; its hash changes (a plan document, re-approved at the code gate) |
| F-017 | Not edited | T007 no longer changes the calendar mock or connector (CR-F016-06 Open) |

# Impact of PR feedback 1 on other artefacts

Feedback: `review/pr-feedback-1.md`. Code, tests and the F-016 documents were changed; details in `implementation-notes.md`.

| Artefact | State | Effect |
|---|---|---|
| `contracts/interaction-bff.openapi.yaml` | Edited | `creationChoices`, `hiddenFields` (types) and `complete` (removed list) are required; restore takes an optional `If-Match`; source wording. A public interface: re-approve at G5 |
| `contracts/record-store-hidden-links.openapi.yaml`, ADR-F016-09, CR-F016-09 | New, Proposed | Architect and security lead decide at G5 |
| `contracts/timeline-building-block.md` | Edited | `choices` is optional |
| `governance/packs/016-interaction-history/G5-pack.md` | Updated | New figures and open items |
| `docs/release-notes/F-016.md` | Updated | Two known issues replaced |
| `connectors/record-store/SPEC.md`, `mocks/record-store/SPEC.md` | Updated | Hidden-links question, topic expand, caller-chosen id |
| F-005 (CON-08) | Code changed | Three additions of CR-F016-09 |
| F-006 (access log) | Code changed | One entry for one read request (table `several_tables` when mixed); a query by record matches on the record id only. F-006's owner reviews |
| F-009 (access log date test) | Test changed | T072 |
| F-014 (shared form parts) | Code changed | Opt-in error announcement and retry of choices; no change to its own screens' behaviour |
| `plan.md`, `tasks.md` approvals (G3, G4) | Stale | Re-approved at the code gate |
| F-049 | Not edited | Until it opens the scope-change door, the hidden-link confirm case is proved against a stubbed store answer |
| F-036 | Not edited | Store-call budgets and speed runs go to the one end-to-end pass (WVR-PERF-01, record pending) |

# Impact of PR feedback 2 on other artefacts

Feedback: `review/pr-feedback-2.md`. Code, tests and the F-016 documents were changed; details in `implementation-notes.md`.

| Artefact | State | Effect |
|---|---|---|
| `contracts/interaction-screens-ui.md` | Edited | M-16: the edit form offers Reload when the outcome is unknown. A plan document, re-approved at the code gate |
| `contracts/timeline-building-block.md` | Edited | TB-W4: where focus goes on the last page |
| `contracts/record-store-hidden-links.openapi.yaml`, ADR-F016-09, CR-F016-09 | Edited, still Proposed | Not called outside simulated mode (OI-F016-21) |
| `checklists/open-items.md` | Edited | OI-F016-21 reworded; OI-F016-22 added |
| `connectors/record-store/SPEC.md`, `docs/release-notes/F-016.md` | Edited | The simulated-only gate |
| F-014 `tests/system/register-list-search.test.ts` | Test changed | Stops the scheduled pick-up, as `register-role-filter` does |
| F-005 `tests/integration/records-offline.test.ts` | Test changed | Per-test limit of 30 s inside the offline run |
| `governance/packs/016-interaction-history/G5-pack.md` | Updated | New results and open items |

# Impact of PR feedback 3 on other artefacts

Feedback: `review/pr-feedback-3.md` (rebase onto F-051, pack 2.12.0, CR-F016-09 accepted with conditions). Details in
`implementation-notes.md`.

| Artefact | State | Effect |
|---|---|---|
| F-051 person and organisation pages | Changed | The history is a card in the main column, not a third summary column. This replaces the column layout of CR-F016-03 part A |
| `spec.md` FR-005 (not edited) | Read differently | "Below key details" is met by the header card; the side "Key facts" card now falls below the history on a narrow screen. A person confirms at G5 |
| `design/design-system.md` 12.1 (not edited) | Partly built | Not built: the "Selected interaction" panel, duration, entry footer chips and "Open source", the selected tint, the "Record stewardship" card |
| Interaction form (12.4) | Changed | Its footer is now Cancel (secondary) then Save (primary) |
| F-050 design-system rows | Clash fixed | F-016's pack ids now start at 7001 (they started at 5001, which F-050 also uses) |
| Pack, seeds, answer keys | Regenerated | 2.12.0. Review records GEN-018 and GEN-009-R8 are for the owner; the held-seed arrangement is retired |
| F-028 documents mock and F-016 source reads | Joined | One document-store mock serves both |
| F-051 `settingText` and the F-016 types setting | Renamed | F-016's reader is `readSettingText` |
| `connectors/record-store/SPEC.md`, `mocks/record-store/SPEC.md`, hidden-links contract, ADR-F016-09, CR-F016-09 | Edited | Accepted with conditions; 3 and 4 open |
| `checklists/open-items.md` | Edited | OI-F016-21 closed as decided |
| `docs/architecture/architecture.md` | Edited | F-016 is section 15 |
| `docs/release-notes/F-016.md` | Edited | Pack 2.12.0 and the two open conditions |
| F-019 and F-028 question set (`assistant-question-set.ts`) | Changed | The six-week question is asked without F-016's meetings and links, to stay inside 50 sources; their owner reviews |
| F-051 screen list (`design-screens.ts`, `scripts/list-routes.ts`) | Edited | F-016's four addresses are on it. Not yet run in a browser |
| F-013 proving list page | Edited | Loaded on demand, to keep the combined first load inside F-010's budget |
| F-016 answer key | Edited | Overdue commitments go by due date |
| Two emptied files | For the coordinator | Delete `apps/web/src/features/register/SummaryColumns.tsx` and `data/synthetic/held-seeds.ts` |

# Impact of PR feedback 4 and 5 on other artefacts

Feedback: `review/pr-feedback-5.md` (the same text as 4). Details in `implementation-notes.md`.

| Artefact | State | Effect |
|---|---|---|
| F-019 contracts, port note, connector specification, data model, plan, ADR-F019-04 | Edited | Source limit 167 (CR-F016-10); F-019's approvals are stale for these |
| F-028 | Not edited | No setting or test of it holds the old limit; the Ask pane may now list up to 167 sources |
| F-006 access log | Not edited | An AI query over 100 sources is two linked parts |
| Assistant seed and answer key | Regenerated | The six-week answer holds all 32 meetings |
| F-005 records mock (`search.ts`) | Edited | Empty columns are left out of a search hit |
| F-050 design-system answer key and `trust-facts.test.ts` | Edited | An AI-suggested draft is for its owner only |
| F-006 probe test (`access-probe-records.test.ts`) | Test changed | Time limit 240 s to 600 s |
| F-051 screen list | Edited | Interactions page is opened as an S&E Lead; its rows have now run in a browser |
| F-014 person page "Last contact" | Not edited | Always "None yet"; needs a change request |
| `docs/release-notes/F-016.md` | Edited | Two known issues added |

# Impact of PR feedback 6 on other artefacts

Feedback: `review/pr-feedback-6.md`. Details in `implementation-notes.md`. `spec.md`, `plan.md`, `tasks.md` and the
checklists were not edited.

| Artefact | State | Effect |
|---|---|---|
| `spec.md` Story 1 sc. 1 and 8, FR-005 ("Summary tab") | **Invalid, not edited** | The history is on the "Interactions" tab. Product owner amends |
| `spec.md` Story 1 sc. 4, FR-002 ("expands in place"), NFR-002 ("expanding an entry") | **Invalid, not edited** | The summary is always shown; "Details" selects the entry. Product owner amends |
| `spec.md` Story 1 sc. 6 ("Log one") | **Invalid, not edited** | The empty history's one action (FR-001, FS 9.5) is the header's "Log interaction". Product owner amends |
| `contracts/timeline-building-block.md`, `contracts/interaction-screens-ui.md` | Edited | The screens as built; re-approve at G5 |
| `checklists/`, `tasks.md`, `plan.md` | Not edited | No open item changes |
| F-013 `RecordPage.tsx`, `RecordHeader.tsx` | Edited | A tab may stay drawn while hidden; the header takes a type icon. Framework owner reviews |
| Shared icon set | Edited | "phone" and "workshop" added |
| F-014 / F-050 person and organisation pages | Edited | "Interactions" tab; "Log interaction" in the header; person "Last contact" from the history |
| F-014 `register-accessibility.spec.ts` | Test changed | Counts only shown controls, and F-050's focusable role chip; also checks the Interactions tab |
| F-051 Home (`HomePage.tsx`, `HomeTiles.tsx`) | Edited | The log tile and button open the form and need the right to create. F-051 owner reviews |
| F-051 `data-model.md` 2.3 (tile rule) | **Invalid, not edited** | It gives the log tile to any role with the menu item; FR-040 asks for the action to exist for the role |
| F-051 answer-key generator and generated key; `home-answer-key.test.tsx` | Edited | Interactions counts as built; the log tile needs the right to create |
| F-050 card door (`register-views.ts:174`) | Not edited | Always sends no last contact. **Follow-up change request** |
| F-019 `source-check.ts` | Not edited | Change request: a busy or unavailable store is reported as `denied` (open before sandbox) |
