# F-050 user acceptance scenarios (draft, D09)

**Ready for review.** Drafted by the converge agent. People run these; the agent has run none of them. Synthetic data only. Mode: simulated unless marked sandbox.

| # | Story | Steps | Pass when | Mode |
|---|---|---|---|---|
| UAT-1 | US1 | Sign in; open Home, a person, an organisation, a commitment list, the style guide at `/design-system`. | Every screen uses the same colours, type and spacing; no screen looks different. | simulated |
| UAT-2 | US2 | Open a person record and an organisation record. | One trust strip shows who can see it, source, last checked, and any unverified or AI-suggested fields. It names no person or scope. | simulated, then sandbox |
| UAT-3 | US3 | Open the people directory in list and card view (`?view=card`). | Cards show avatar, status chip and role from the interaction link, not from the stakeholder. | simulated |
| UAT-4 | US8 | Switch light, dark and contrast; switch spacing in the user menu; set reduced motion in the operating system. | Text stays readable, focus ring visible, menu closes and focus returns to its button, motion stops. | simulated |
| UAT-5 | US8 | Load the second-brand profile (`second-brand.json`). | The whole app takes the second brand with no screen change; `npm run tokens:contrast` passes. | simulated, then sandbox with the client's set |
| UAT-6 | US9 | Find each DS-TRUST case (including DS-TRUST-4 and -5) and the name cases PACK-PER-5001 to -5005 in the synthetic pack. | Each case can be reached from the UI. | simulated |
| UAT-7 | US10 | Open a record page; use the tabs, the hover preview card and the assistant panel empty and unavailable states. | Patterns work by keyboard; the empty and unavailable words match FR-060. | simulated |
| UAT-8 | US2 | Open the card view as a user with no view on a record, against the real store. | The record is absent, not masked, and the access log shows the refusal. | **sandbox only** |
| UAT-9 | US8 | Open the hub in a real Teams tab in dark and contrast themes. | The host frame and the hub agree. | **sandbox only** |

## Sources used

| Path | Version | Hash (12) |
|---|---|---|
| `specs/050-design-system-and-modern/spec.md` | as in worktree | not computed |
| `specs/050-design-system-and-modern/sandbox-handoff.md` | as in worktree | not computed |
