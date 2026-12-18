# Impact of spec feedback 1 — F-030

No plan, tasks or code exist yet, so nothing built is invalidated.

| Artefact | Effect | Who |
|---|---|---|
| `checklists/requirements.md` | Notes updated | Done |
| `governance/packs/030-one-click-briefing-pack/G2-pack.md` | Revision 2 | Done |
| `features.yml` | Add F-018 to F-030's dependencies (Story 2), and record F-016, F-021, F-022, F-023 for **Open source** (OI-F030-01, OI-F030-02) | Product owner |
| Plan (not yet written) | ADRs and G3 change requests: the assistant request that names records (OI-02, changes F-019 FR-015); a responsible person on `srih_aisuggestion` (OI-11). A Word and PDF library, if new | Plan stage |
| Tasks (not yet written) | Story 2 tasks wait for F-018 | Tasks stage |
| F-022 | An issue pack's interactions need the issue-to-interaction link of FS-POS-02 | F-022 spec |
| F-006 | No change under the defaults. Q9 option B or Q10 option C would change its rights rule | - |

# Impact of spec feedback 2 — F-030

Plan, tasks and code still do not exist, so nothing built is invalidated.

| Artefact | Effect | Who |
|---|---|---|
| `spec.md`, `clarifications-pending.md`, `checklists/requirements.md` | Updated for N1, N2, the FR-018/FR-020 and FS-BRF-06 fixes, Q7 to Q10 confirmed | Done |
| `governance/packs/030-one-click-briefing-pack/G2-pack.md` | Revision 3 | Done |
| Plan (not yet written) | N1 needs a check, before any log entry, that each source is no more restricted than the log target (OI-02, OI-11 still apply). OI-13: how the service knows a pack is Reviewed with nothing kept | Plan stage |
| Synthetic pack and answer key | FR-030 and FR-027 add a General person citing a Sensitive interaction, and "From records" history lines for each N2 cause | Tasks stage |
| Tasks (not yet written) | Tests first for N1 (no identifier in the AI log), N2 (counts after access filtering), and a direct-call export of an unreviewed pack | Tasks stage |
| F-006 | No change | - |
| OI-14 | A records-only export for Executives and Approvers is not in this feature | Product owner, later |

# Impact of plan feedback 1 — F-030

Spec and `tasks.md` are not changed (tasks do not exist yet). The plan documents changed together.

| Artefact | Effect | Who |
|---|---|---|
| `plan.md`, `research.md` (R-15, R-10, R-03), `data-model.md` (§2, §3 caps table, §6, §7, §10, §12, §13), `contracts/briefing-bff.openapi.yaml` (Seal 61,000; Section 45 lines and `notShown`; 413 on three more operations; `pack-shortened`; citations 10; `confirmedTexts` 8), `contracts/assistant-briefing-lines-port.md` (citations 1..10), `contracts/briefing-page-ui.md` (`MSG-PACK-SHORTENED`), `architecture/ADR-F030-01`, `ADR-F030-04`, `architecture/change-requests.md` (CR-F030-07 limits), `test-strategy.md` (T-SEAL-03 over-size, T-SEAL-04 restart, T-SEAL-05), `threat-model.md` (S-30-13, S-30-17), `review/G02-plan-conflicts.md` | Updated | Done |
| `docs/architecture/architecture.md` §32 | Checked for old seal figures (see the status block); a person re-reads §31 at G3 | Architect |
| `tasks.md` (tasks stage) | Must include tasks for the caps and the cut (T-SEAL-03 first), the 413 limits, and the `BRF-LONG-01` fixture. DEC-F030-15 keeps the cap of 40 tasks | Tasks stage |
| Answer key and generator slice | New subject `BRF-LONG-01`; the cut pack in the key; subjects 8 to 12 | Tasks stage |
| `governance/packs/030-one-click-briefing-pack/G3-pack.md` | Regenerate after this revise (hashes, DEC-F030-17, open items) | Plan stage pack |
| Open for the owner, not decided here | DEC-F030-03 / ADR-F030-04 (FR-012 conflict, G02-A), DEC-F030-19 (pack caps against the spec edge case "A very long pack"; G02 item C). Decided 15 Dec 2026 (plan feedback 2): DEC-F030-04 (known gap, spec edit at next spec change), DEC-F030-13 (untagged PDF accepted; tagged PDF before G7), OI-F030-03 (closed: no documents) | Security lead; product owner |

# Impact of PR feedback 2 — F-030

Owner rulings 1 and 2 (DEC-F030-03 option A; CR-F017-BRIEF) reach other features. Built; nothing is committed (apply-feedback).

| Artefact | Effect | Who |
|---|---|---|
| F-020 `mocks/record-store/ai-suggestion-log-rule.ts`, `connectors/record-store/port.ts` (`NewAiSuggestionRow.action`), `mocks/record-store/store.ts` (the log table may be made unwritable in a test) | CR-F030-04 / CR-F030-FR012: RS-28a accepts person, organisation and issue targets with field `briefing-pack.body`, empty value, create only, scope and sensitivity copied from the target | F-020 code owner accepts at merge |
| F-020 real-store control and T-SBX-03 | Same rule must hold on the real store; hand-off item T-HAND-03 in `sandbox-handoff.md` | The tester |
| F-017 `connectors/outlook-calendar/` (port, mapping, connector, SPEC.md), `mocks/outlook-calendar/server.ts`, `specs/017-outlook-mail-and-calendar/contracts/outlook-calendar-graph.openapi.yaml` | CR-F017-BRIEF: a body-free event read for the briefing meetings door. Capture and other callers keep their read. F-017's calendar tests pass | F-017 code owner accepts at merge |
| F-019 `services/bff/src/assistant/ai-query-entry.ts` | Briefing AI query entries (outcome, denied alert) | F-019 code owner |
| F-018 | No change: its switch and the user's opt-in still gate every calendar call | - |
| F-030 `briefing-messages.ts` (BFF and web) | `MSG-AI-UNAVAILABLE` now says AI can be tried again later (a real fault); the interim gate is gone. Differs from nothing in `contracts/briefing-page-ui.md` §4, which already had this text | Product owner at G5 |
| `briefing-ai-interim.test.ts`, `meeting-subject-switch.ts` | Deleted with the gates they tested | - |
| `tests/fixtures/briefing-web/replies.json` | Regenerated by `briefing-web-replies.test.ts` | - |
| Contract gap | A reply with AI lines needs AI wording the seal never holds (the seal keeps ids and digests only). Built as placeholder-and-merge in the web hook (`keep-ai-words.ts`). The OpenAPI file is not changed | Owner decides at G5 whether to amend `contracts/briefing-bff.openapi.yaml` |
| Shared first-load code outside F-030 (round 1; owners accept at merge) | `apps/web/src/app/App.tsx` (F-010), `features/activity/activity-session.tsx` and `lazy-activity-client.ts` (F-035), `features/admin/api/lazy-admin-client.ts` (F-034), `features/register/lazy-register-client.ts` (F-014), `features/interactions/lazy-interaction-client.ts` (F-016), `shared/timeline/lazy-timeline-client.ts` (F-016, interaction history; ASSUMPTION: the timeline belongs to it), `shared/role-lens/lazy-role-lens-client.ts` (F-015), `shared/theme/apply-tokens.ts` (F-010) | The code owners named |
| G3 plan documents | `docs/architecture/architecture.md`, F-017's openapi file, F-019/F-020 specs | A person re-approves at the code gate |
