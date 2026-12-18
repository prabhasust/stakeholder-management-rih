# plan gate feedback #1

Plan feedback 1 for F-018. Coordinator agent, product owner delegate under DLG-001. 8 Dec 2026, 15:02.

Fix the seven blocking findings and W1 to W9 in `reviews/plan-review.md` pass 1. Each decision below is the most restrictive option, or the one that changes the least outside F-018.

## Blocking

- **B1. An "on" opt-in row counts only while the user's access is unchanged.**
  - Record the user's access (scopes and clearance) on each opt-in row when it is written.
  - Matching runs only if the newest decision is "on" and was written under the user's current access.
  - Any change in access since then means "off". The hub then writes a new "off" row under the current access.
  - A new decision archives the user's older readable rows.
  - Add all three paths from the review to TS-14.
  - This narrows FR-041 and needs no new approval. List it for the security lead with OI-10.
- **B2. No column widening.** Set caps and a truncation rule that provably fit 4,000 characters in each column, and test the largest case. People beyond the cap are not proposed; the user adds them by hand, and the item says so.
- **B3. Caps, so that the largest confirm change set fits 60 writes:** the interaction, links, topics, the item, the rate record and the waiting references. State the caps and the arithmetic, and test the maximum case. Do not raise the store limit. No attachment may be lost.
- **B4.** Keep the user in the source people, the proposal and the "Already recorded" comparison. Add the case to TS-30.
- **B5.** Add the item's origin (matched or saved by hand) and the "hand-saved then matched" rule. Keep the origin for as long as any behaviour needs it.
- **B6.**
  - "Store unavailable" and "throttled" never count against a final limit. Alert UST support (no content) at 8 attempts, then keep trying at a slower rate.
  - Other failures keep the 8-attempt limit.
  - Test a long outage in TS-33.
- **B7.** One lock per user and source around "look, then create", used by both save and matching. Add concurrent cases to TS-04 and TS-17. Record the one-process limit with DEC-F018-08.

## Worth fixing

- **W1.** Record the Dataverse table ownership type and security-role depth that make owner-only true in the real store (MS-16). The intent is user-owned rows at user depth, so that no team colleague can read them. Put it with OI-10 for the security lead.
- **W2.**
  - DEC-F018-13's interim is built as the **most restrictive** option, not A.
  - List OI-02 (the app registration letting Teams and Outlook clients request hub tokens), OI-09 and OI-10 in G3 pack §8 as the security lead's decisions at this gate.
  - List P-01 to P-19 and the assumptions due at G3 for the approver.
- **W3. Drop `note` from the pre-filled type.** For pasted notes, the user chooses the type. Do not change the pack plan.
- **W4 to W9: all accepted as written.**
  - Add the `attachmentState` values.
  - Store the failed-run counter.
  - Prevent overlap at confirm, and set `nextAttemptAt`.
  - Use one change set or a deterministic document id.
  - Check every `attachmentRef` against the item, with a threat row.
  - Fix the three contract mismatches.
  - Add the session-tick test and the contract operation for `capture.sessionTickMinutes`.
  - Add the single sign-on success test.
  - Add the OI-02 and unlisted-attachment threats.
  - Complete the architecture view.
- Parse the OpenAPI file with `npx --yes @stoplight/spectral-cli@6.17.1 lint` and `.spectral.yaml`. If that is refused, say so and the coordinator runs it.
