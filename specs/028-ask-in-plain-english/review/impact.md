# Impact of plan feedback 1 on downstream artifacts — F-028

`spec.md` is **not** changed by plan feedback 1 (`checklists/spec-changes.md` stays empty), so G2 is not stale. Spec wording that the plan now reads more strictly (no change to the text): FR-008 "only on screen in the open window" is read as "closing the pane clears" (DEC-F028-05). Tasks do not exist yet; the next stage is bound by DEC-F028-10 (40 tasks or fewer) and must plan for these items:

| Change in the plan | Downstream effect (tasks stage and later) |
|---|---|
| DEC-F028-05: closing clears; `resetAskPane()` on Close and Esc | A failing test first for close then re-open (T-MEM-01), and for a reply after close (T-MEM-02); the pane component calls the same function as the sign-out wrapper |
| New tests T-DECL-06 (`duplicate`) and T-DECL-07 (F-008 alert check); T-CONF-01, T-PACK-02, T-TEAMS-01 widened | Test tasks before the mock, reader, generator and configuration tasks they test |
| Configuration schema: `model`, `systemTopics`, `knowledge.modelGeneralKnowledge` | Configuration file task writes all three; T-HAND-07 and the CON-11 §12 checklist name them |
| F-019 connector specification, mock specification, `mocks/assistant/SPEC.md`, `server.ts` under CR-F028-02 and CR-F028-03 | Edited in the same tasks as the rule and the reader, after the failing test |
| Pack version: next free minor at rebase (DEC-F028-01) | First generator task re-reads the base `pack.json` version; no hard-coded number in tests |
| Trap in a confirmed record in `sys-006` (SB-07 extension) | Generator task adds it; T-PACK-02 asserts it |
| DEC-F028-07 carrier F-036; DEC-F028-13 transcript reader scope | F-036's spec at replanning must take the retention rule on; the compliance owner decides DEC-F028-13 before the first sandbox run |
| Cost model: pilot quantities, core and client lines, FO-06 tags | The cost owner answers the two questions in cost-model §C before any sandbox run |

# Impact of spec feedback 1 on downstream artifacts — F-028 (earlier round)

No plan, tasks or checklists exist yet beyond `checklists/requirements.md`, which is updated. The items below are for the plan stage.

| Change in the spec | What the plan must handle |
|---|---|
| New "declined" outcome on the ask route (F-019 contract), the assistant mock and the AI query entry (F-008) (OI-09) | An ADR and a G3 change request: public API and schema change. Contract, data model and mock updated together |
| FR-015, FR-022: declined entry follows NFR-AI-13's seven-year audit rule; no "saved as a briefing" exception | Retention setting for the AI query entry; REG-006 stays a candidate (OI-10) |
| FR-024 adds three opinion-prompt items and a compared pair | Pack generator, answer key and the count test (Story 7 scenario 8) |
| FR-008, Story 1 scenario 10: reply discarded if the user signs out or closes the tab with a question in flight | Pane state handling and a browser test |
| FR-027: interim option A; P-04 names F-051 | No search work in this feature. Replanning confirms the carrier; F-051's spec may need the keyword search requirement |
| FR-002, Q5: suggested questions changed only through existing F-005 settings | No new setting screen or route in the plan |
