# Impact of plan feedback 2 on other artifacts (F-027)

**Ready for review (G3).**

| Artifact | Effect |
|---|---|
| `spec.md` | **Not edited** (feedback: change nothing else). Reviewer note: FR-043 (line 319), the manifest-decision row (454) and the governance flag (524) still say the CON-10 marker is written by the coding agent under WVR-002. The plan now makes it a fixed generator token. Proposed wording change for the reviewer to allow: "made by the pack generator as a fixed token; no AI writes it". The plan is stricter than the spec, so nothing in it conflicts with FR-043's requirement (a `FILTER-…` plant with `content: "opinion-field"`). |
| `tasks.md`, `analysis.md` | Not yet written. Tasks must carry: `T-RF-04` first (failing before `row-check.ts` applies the governing-id table); `T-FLT-07`, `T-FLT-08` before the connector; `T-SEED-04` checking the fixed token and that restricted plant rows' title and subject equal existing records. |
| Contracts | `reports-powerbi.openapi.yaml` (reply byte limit; class of subject and title follows `dataClass`); `reports-port.md` (byte-limit row, limiter and breaker, class of subject and title); `connector-specification.md` and data-model §11 (`CON10_MAX_REPLY_BYTES`, a Proposal). |
| Architecture | `docs/architecture/architecture.md`: S1 and S2 carry the live re-read; failure lines for the limiter and byte limit; processing-location rows "general, sensitive"; the build-time-writer row removed. |
| Cost | Unchanged (zero run cost). |
| G3 pack | Section 4, 5 and 6 updated; new point OI-F027-08 for the product owner as security lead at G5. |
