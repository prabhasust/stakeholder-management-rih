# ADR-F018-05: The Outlook add-in and the Teams app package, with sign-in through the existing MSAL library

**Status**: Proposed (G3). **Owner**: architect; security lead for office.js (DEC-F018-13) and the app registration
change (OI-02). **Date**: 2026-12-08. **Feature**: F-018.

**As built (T079)**: the Teams package and the nested sign-in are built. The Outlook add-in is not built (DEC-F018-13
open). When Teams cannot sign the user in, "Sign in" asks Teams again with its own prompt, because a redirect cannot run
inside the tab; a tab that offers no single sign-on uses F-004's sign-in.

## Context

Q1 chose the Outlook add-in (save one chosen item). FR-039 and FR-026 ask for an add-in package and a Teams app package
with delegated sign-in, no secret, key or application permission, not deployed by this feature. The radar lists
Outlook and Teams `adopt` (`baseline`) and the Teams JavaScript client library `trial` (`proposed`, "only if the app is
also opened as a Teams tab"). **Observed**: `@azure/msal-browser` 5.30.0 is already pinned; F-010 reads the Teams host
values from the tab address and left single sign-on to F-018.

## Decision

1. Outlook add-in (**built only if DEC-F018-13 is approved**; until then nothing of it is built, the most restrictive
   interim): add-in-only XML manifest **[Confirm]**, `ReadItem`, one "Save to Hub" command on read messages and
   appointments; a page served by the hub's web build that loads office.js from Microsoft's address (the only outside
   script, allowed by the add-in page's CSP alone), sends the item's reference to `saveToCaptureInbox` with the user's
   hub token, and reads nothing else.
2. Teams: a manifest with one static personal tab on the hub's address with F-010's host values, `webApplicationInfo`
   for single sign-on to the hub's own API (no Graph scope), and two icons made from the product mark.
3. Sign-in in both: MSAL nested app authentication from the existing library **[Confirm]**, falling back to F-004's
   sign-in; no Teams library (DEC-F018-14).
4. `npm run package:outlook-add-in` and `npm run package:teams-app` fill the templates from the environment profile;
   output under `dist/`; nothing is deployed or installed.

## Options considered

| Option | Pros | Cons |
|---|---|---|
| **A. XML add-in + Teams manifest + MSAL NAA (chosen)** | No new npm package; least permission | Two **[Confirm]** facts for the sandbox |
| B. Teams JavaScript client library for Teams single sign-on | Microsoft's long-standing route | New dependency (radar `trial`): ADR and change request; only if A fails in the sandbox |
| C. Unified Microsoft 365 manifest for both | One file | **[Confirm]** support across Outlook clients |

## Consequences

- The hub's Entra app registration gains the Teams and Outlook client ids allowed to request a token (OI-02; a person
  changes it in the UST tenant; no Graph scope added).
- The add-in page's CSP differs from the web app's (one extra script host), tested by TS-34.
