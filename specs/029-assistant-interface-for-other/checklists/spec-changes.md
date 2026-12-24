# Changes to spec.md at the plan stage

**None.** `spec.md` is unchanged at this stage (G2-approved hash `0e69d7cda069`), so the G2 approval stays valid.

The G2 approval (`governance/approvals/029-assistant-interface-for-other/G2.yaml`, `97adbe359aad`) gives five wording rulings. Each is applied in the plan documents. None is applied in `spec.md`, because editing it would make G2 stale. They wait for the next edit of the spec, which a person approves.

| Ruling | Where it is applied now | Spec text to change at the next spec edit |
|---|---|---|
| 1. FR-023: "a list of the hub's own clients, held in reviewed code or configuration"; the plan picks where | ADR-F029-02; `data-model.md` §7: environment profile 1.5.0 `identity.hubClientIds` | FR-023 "held in the identity mock's configuration" |
| 2. Sources used: hash of `review/spec-feedback-2.md` is `f568bf71a300` | `plan.md` Sources used; G3 pack | spec "Sources used" row "in the G2 pack" |
| 3. Story 2 sc 14: entries "identical in outcome and records used"; the pair uses the same mock reply | `data-model.md` §5; T-NAME-02 | Story 2 scenario 14 wording |
| 4. Story 1: the first build answers "ask in the hub" for the meetings example | `data-model.md` §9.2; T-ASK-04 | Story 1 narrative |
| 5. Privacy assessment names the trade-off (a hidden person named in a source title) | `privacy-assessment.md` §2; threat model R-29-02 | None (plan artefact) |
