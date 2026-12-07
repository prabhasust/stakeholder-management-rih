# Impact of spec feedback 1 on other artifacts

No plan, data model, contract or task list exists yet for F-029, so none is invalidated. `checklists/requirements.md` and the G2 pack are updated.

For the plan stage, the revised spec reaches beyond the new interface:

| Area | Why | Requirement |
|---|---|---|
| Backend-for-frontend sign-in check (all routes) | Every route outside the interface must refuse and log an assistant client's token. ADR and G3 change request | FR-023, OI-05 |
| Identity mock (F-004) | Today it names the web client on every user token (observed by the pass 1 review); it must issue tokens for assistant clients | FR-023 |
| AI query entry (F-019, F-008) | New assistant field and new "ask in the hub" outcome | FR-015, OI-05 |
| Synthetic pack and every seed | New questions and delivery markers; new pack version. Existing canary patterns in the question set builder must not treat a delivery marker as a canary | FR-017, FR-021 |
| Ring-fencing pack (F-006) and probe (F-043) | New surface | FR-008 |
| F-019 and F-028 contracts | Unchanged | FR-007, Q6 |
