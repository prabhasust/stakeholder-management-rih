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
