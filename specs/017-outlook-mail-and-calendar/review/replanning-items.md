# Replanning items from F-017's plan (for the product owner)

**Needs input.** Asks for other features' owners. F-017 does not edit their files.

| # | Ask | Feature | Why |
|---|---|---|---|
| 1 | Add the calendar notification receiving route (HTTPS, answers the address check with `CalendarPort.answerAddressCheck`, passes notifications to `takeNotification` with a per-subscription `lookup(subscriptionRef) → {clientState, optInState} | null` over its stored records, and acts on each entry's outcome (plan feedback 2 decision 1)) and the subscription records, change points, opt-in record and stopped-user list | F-018 | Feedback decision 2; ADR-F017-03; DEC-F017-04 |
| 2 | F-018 handles a failed subscription removal at opt-out (P-06), `delta_expired` by re-reading the window (DEC-F017-20), a `removed` change carrying `eventRef` only (DEC-F017-21), and `attachment_too_large` from CON-02 (DEC-F017-19) | F-018 | FR-010; S3 failure path |
| 3 | An on-behalf-of exchange for delegated Graph tokens | F-004 (or a new feature) | OI-F017-03; every Microsoft connector's sandbox run |
| 4 | None for F-020: it already reaches F-017 through F-018 (**Observed** `features.yml`: F-020 `depends_on: [F-018, F-019]`; F-018 `depends_on: [F-016, F-017]`) | — | — |
| 5 | Notification mail to hub users (OI-05) | F-032 | Decision Q4 |
| 6 | Headroom against a recorded Outlook limit (OI-07) | F-036 | Decision Q8 |
| 7 | F-043's restricted-letter scenario stays "not checked" until OI-09 is decided | F-043 owner, catalogue owner | Decision Q3 |
