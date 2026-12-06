# Change request CR-ROADMAP-050 (draft, F14)

**Needs input.**

- **Raised by (person or agent session) and date:** the coordinator agent, on the product owner's decision in chat, 6 Dec 2026 ("New design feature").
- **What changes (IDs, files):**
  - `features.yml` gains F-050 "Design system and modern UI theme", wave W2, risk medium.
  - It depends on F-014, with `start_early: true`.
  - The exact entry is in `.sdd/coordinator/f050-features-entry.yml`.
  - No other entry changes.
- **Product owner's direction (6 Dec 2026):** one common house theme with three pattern families. People and organisations follow the people-directory pattern of modern workforce products. Risks, commitments, issues and positions follow the work-record pattern of modern customer-relationship products. Interactions and correspondence follow the light social-feed pattern. Only patterns are taken, never another product's brand (design-reference.md section 2).
- **Why:** to give the merged and coming screens one modern, consistent, accessible look before the Monday demo and the pilot. Today the token set covers only colour; there is no type scale, elevation, motion, density or chart palette, so screens improvise. Source: FS section 9 and governance/baseline/design-reference.md. The direction is the one agreed in chat.
- **Impact:**
  - **Scope:** a new W2 feature. It is presentation only, with no new business behaviour.
  - **Design:** an extended token contract (F-010 `design-tokens.schema.json`) through an ADR and a G3 change request inside F-050.
  - **Tasks:** a theme pass on the F-010, F-013 and F-014 screens.
  - **Tests:** contrast report, accessibility and visual checks.
  - **Cost:** no new licence, service or dependency. The system font is kept unless the product owner agrees to a self-hosted open-licence typeface.
  - **Schedule:** the spec runs now, in parallel. The plan waits for F-014 to merge.
  - **Risk:** merge overlap with F-014's register screens, avoided by the F-014 dependency.
  - The E11 change impact review is a person's step.
- **Gates to re-approve:** none for existing features. F-050 passes G2 to G5 like any feature (decided by the coordinator under DLG-001 once it is in the roadmap).
- **Decision (approver, date):** _product owner to record_

- **Design impression:** governance/packs/050-design-system/design-impression-1.md (product owner reference image, 6 Dec 2026, recorded as patterns only; the image is not kept). The coordinator checks at G2 that the spec covers it.
