# CR-F015-05 — F-019: export the AI field-mode reader

**Status**: Built at the implement stage (11 Dec 2026); was Proposed for G3; additive, no behaviour change. **Owner of the changed artefact**: F-019 (merged).

**Change**: `services/bff/src/assistant/ai-controls-routes.ts` exports a reader of one field mode (today the module
function `fieldModeRow`, wrapped as `readAiFieldMode(store, table, column)` returning `off`, `suggest` or `unavailable`;
`suggest` when no row is set, as `readAiFieldModeRoute` already answers). F-015's `services/bff/src/role-lens/
role-suggestions.ts` calls it for `capture-item.people` and `capture-item.roles`, and calls `readAiSwitch` (already
exported). No route, list or setting changes; `AI_ENABLED_FIELDS` is unchanged (both fields are already on it).

**Why**: P3, one definition: the role suggestion rule must read the same setting the AI controls write.

**Tests**: `tests/unit/ai-field-mode-reader.test.ts` (unset → `suggest`, `off` row → `off`, store failure →
`unavailable`); F-019's existing route tests unchanged.
