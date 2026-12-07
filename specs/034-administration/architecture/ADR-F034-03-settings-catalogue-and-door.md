# ADR-F034-03: A settings catalogue in code and one generic settings door

**Status:** Proposed (G3). **Owner:** architect. **Date:** 2026-12-08.

## Context

FR-009 to FR-013 and FR-024 need every non-access setting to be shown and changed with:
- a plain name, a description and a unit;
- the FS default;
- a kind and limits.

FR-012 adds that a setting a later feature adds must appear with no change to the admin area. FR-013 says the admin area must never show or change F-006's access settings.

**Observed:**
- `srih_setting` holds key, value and description only.
- F-006's settings `PUT` accepts only the seven access keys.
- F-019 has its own `ai.enabled` door.
- No general settings door exists.

## Decision

1. **New shared module `packages/settings-catalogue/`:** one `SettingDefinition` per key (schema `contracts/setting-definition.schema.json`), one file per owning feature under `definitions/`. Access keys are refused by the catalogue's own test.
2. **New doors** (`contracts/admin-bff.openapi.yaml`):
   - `GET /api/v1/admin/settings`: the administrator's list, definitions with values;
   - `PUT /api/v1/admin/settings/{key}`: change a `change: here` key, checked against kind and limits;
   - `GET /api/v1/settings/{key}`: any hub role reads one non-access value.
3. **Keys the generic door refuses:**
   - **access keys and read-only keys:** 403, logged;
   - **`ai.enabled`:** declared `change: door` and changed through F-019's `PUT /api/v1/ai/switch` from the same screen. The generic door refuses it with 400 `field: key`.
4. **Kinds:** FR-010's eight, plus `whole-number` and `on-off` for two existing rows (Proposal under P-03; DEC-F034-04).

## Consequences

- **Client values stay data** (P16, BI-02); definitions are product code.
- **A later feature adds one definition file and one index line.** The admin area renders it from the reply.
- **No schema change for settings.**
- **One change path per setting:** access settings through F-006, the AI switch through F-019, everything else through this door.

## Alternatives considered

- **Kind and limits as new `srih_setting` columns.** A schema change for product metadata, and a client could change a limit.
- **Widen F-006's `PUT`.** F-006's self-grant, owning-team and impact checks would run on keys they do not concern, and access rules would mix with general settings (NFR-SEC-A03).
- **A per-feature settings door.** As many doors and log paths as features.

## Sources

Spec FR-009 to FR-013, FR-024 (G2 `b3e4a85065f0`); `packages/access-model/settings.ts:18-21` and `services/bff/src/assistant/ai-controls-routes.ts:3-4` (Observed).

Ready for review
