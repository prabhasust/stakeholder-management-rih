# ADR-008 — An optional `textCheck` on F-034's `SettingDefinition`

**Ready for review.** This ADR is a proposal. The code is already in the F-032 branch; the owner accepts or rejects the change at G5.

- **Status:** Proposed by the F-032 author agent on 19 Dec 2026, on pr feedback 3 (item 6). Not accepted. F-034's owner decides at G5.
- **Tasks and change request:** T016 and T134 of F-032; CR-F032-07 (`specs/032-notifications/change-requests.md`) and the change request inside `specs/032-notifications/implementation-notes.md` ("CR-F032-T016").
- **Requirements driving it:** FR-013 to FR-017 (the ten notification settings), NFR-MNT-01 (a public interface change needs an ADR and a G3 change request).

## Context

**Source (code).** `packages/settings-catalogue/kinds.ts` is F-034's file. `SettingDefinition` is the public shape every setting is declared with. For the `fixed-text` kind, `checkedValueOf` accepts a text that is plain text of 1 to `maxLength` characters and nothing more.

**Source (spec).** F-032 declares ten notification settings as `fixed-text` settings. Three of them hold text with a shape: `notification.reminderTimes` and `notification.ringFencedScopes` hold JSON, and the wordings may hold only the approved placeholders. A plain length and character check lets a malformed value be stored.

**Source (change).** F-032 added one optional member to `SettingDefinition` and one extra condition in the `fixed-text` case (`kinds.ts`, T016):

```ts
textCheck?: (text: string) => boolean;
// fixed-text: isPlainText(sent, 1, limits.maxLength ?? 0) && (definition.textCheck?.(sent) ?? true)
```

The new exports in `packages/access-model/index.ts` (T134) carry the validators that the settings pass as `textCheck`.

## Options

1. **Add an optional `textCheck` (as built).** A setting without it behaves as before. No new kind, so F-034's admin screens are unchanged.
2. **Add a new setting kind** for JSON text and for placeholder text. This changes every place that switches on the kind, including F-034's admin screens.
3. **Validate in the notification code only.** The settings screen would accept a value the notification code then has to refuse, so a bad value could be saved and fail later.

## Decision proposed

**PROPOSAL:** accept option 1.

## Consequences

- **Additive and optional.** Every existing definition leaves `textCheck` unset, so its check is the one it had before. **Observed** (T016, 2026-12-18): F-034's `admin-settings*` and `access-settings-*` tests passed unchanged (80 passed).
- The change touches a public interface owned by F-034, so F-034's owner re-approves `kinds.ts` at G5.
- A check function on a definition cannot be written to a file or sent over a wire. That is acceptable only while the catalogue stays in code. **ASSUMPTION:** it does.
- **Rollback:** remove the member and the extra condition, and give the three settings a plain text check; stored values stay valid because the stored text is unchanged.

## Sources used

| Path | Version | Hash (first 12) |
|---|---|---|
| `packages/settings-catalogue/kinds.ts` | branch `sdd/F-032` | not computed |
| `specs/032-notifications/change-requests.md` | branch `sdd/F-032` | not computed |
