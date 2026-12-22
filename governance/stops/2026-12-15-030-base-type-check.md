# Stop note: F-030 implement, T001 base check fails

**Ready for review: Needs input**

## What I was doing
`/speckit-implement` for F-030, task T001 (record base values and run the base commands before any change).

## What blocked me
T001 says: "Stop with a G01 note if a base command fails." `npm run type-check` fails on the untouched base (clean tree, branch `sdd/F-030`, no F-030 edit made). **Observed** in this session:

```
apps/web/src/features/risks/risk-register-view.test.ts(4,31): error TS6142: Module './risk-register-view' was resolved to '.../risk-register-view.tsx', but '--jsx' is not set.
apps/web/src/features/capture/ai/ProposalPanel.tsx(68,41): error TS7053: Element implicitly has an 'any' type because expression of type '"email" | "calendar-event" | "note" | "onenote-page"' can't be used to index type '{ readonly email: ...; readonly "calendar-event": ...; readonly note: ... }'.
```

Both files belong to other features (risks, capture). Neither is in an F-030 task.

Other base commands, **Observed**: `build` ✔, `lint` ✔, `validate` ✔, `reconcile` ✔. **Not run**: `test`, `generate`, `probe`. I stopped at the first failure as the task says.

## Options
1. **Fix the base on its own branch** (recommended): the owners of F-0xx risks and capture fix the two errors on the base, then F-030 is re-run. Cost: one small change elsewhere. F-030 stays clean.
2. **Accept the two errors as known** for F-030: a person writes that down. Every later task then reports type-check as "fails only on these two pre-existing errors". Risk: a real F-030 type error could hide among them.
3. **Fix them inside F-030**: not recommended. It edits other features' files outside any task, which the guardrails forbid.

## Who decides
The tech lead / the code owner of the risks and capture features.

## Last safe state
Commit `d2390fbb` (HEAD at start). Nothing was changed except this note and `specs/030-one-click-briefing-pack/implementation-notes.md`. The branch is clean and builds (`npm run build` ✔); type-check does not pass, and it did not before this run either.

## Restart
Under G10, on a written decision.
