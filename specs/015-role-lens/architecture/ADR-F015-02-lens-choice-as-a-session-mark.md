# ADR-F015-02 — The chosen role is a browser session mark

**Status**: Built in simulated mode at the implement stage (11 Dec 2026); was Proposed at plan stage. Approval stays with its approvers at G5. **Source**: FR-007; Q4 (decided, spec gate review 1); research R-07.

## Context
The choice must stay while the user moves between pages, until they clear it or sign out; it must never be stored on a
record or seen by another user.

## Decision
Keep `{internalRole, externalRole}` as the session mark `srih.roleLens` through
`apps/web/src/shared/shell/browser-marks.ts` (sessionStorage, the module's existing session-only marks), add the key to
`SESSION_MARK_KEYS` so `clearSessionMarks` clears it at sign-out, and give it to every surface through
`RoleLensProvider` (`apps/web/src/shared/role-lens/role-lens-session.tsx`) inside the signed-in shell.

## Options considered
1. **Session mark (chosen)**: reuses an existing, tested mechanism that sign-out already clears; per tab, per browser.
2. React state only: lost on reload.
3. The address: copied links would share the choice (against FR-007).
4. A stored user preference: a stored per-user value, against FR-007, and a new store table.

## Consequences
A new tab starts at "All contexts". The mark holds only role ids (general class). The change to `browser-marks.ts` is in
CR-F015-04 (F-050/F-051 module).
