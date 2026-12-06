# Impact of spec feedback 1 on downstream artifacts — F-028

No plan, tasks or checklists exist yet beyond `checklists/requirements.md`, which is updated. The items below are for the plan stage.

| Change in the spec | What the plan must handle |
|---|---|
| New "declined" outcome on the ask route (F-019 contract), the assistant mock and the AI query entry (F-008) (OI-09) | An ADR and a G3 change request: public API and schema change. Contract, data model and mock updated together |
| FR-015, FR-022: declined entry follows NFR-AI-13's seven-year audit rule; no "saved as a briefing" exception | Retention setting for the AI query entry; REG-006 stays a candidate (OI-10) |
| FR-024 adds three opinion-prompt items and a compared pair | Pack generator, answer key and the count test (Story 7 scenario 8) |
| FR-008, Story 1 scenario 10: reply discarded if the user signs out or closes the tab with a question in flight | Pane state handling and a browser test |
| FR-027: interim option A; P-04 names F-051 | No search work in this feature. Replanning confirms the carrier; F-051's spec may need the keyword search requirement |
| FR-002, Q5: suggested questions changed only through existing F-005 settings | No new setting screen or route in the plan |
