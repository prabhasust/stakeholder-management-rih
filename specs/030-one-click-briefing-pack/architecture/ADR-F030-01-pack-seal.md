# ADR-F030-01 — A signed pack seal, so the service decides "Reviewed" without keeping the pack

- **Status:** proposed (accepted only by the architect at G3)
- **Requirements driving it:** FR-010, FR-011, FR-018, FR-019, FR-020, FR-022; spec OI-13; D12; NFR-ARC-01; spec review pass 3 "worth fixing" 1 (edited wording)
- **Context:**
  - FR-018 and FR-020 say the hub's **service**, not the browser, decides that a pack is Reviewed, which AI lines it produced, and which the user confirmed. It must refuse any AI wording it did not produce, apart from a confirmed edit.
  - FR-019 and D12 say **nothing of a pack is kept**: no Dataverse row and no store.
  - The BFF may run more than one instance later (F-011).
- **Options considered:**
  1. **Signed seal (chosen).** HMAC-SHA-256 over a payload of identifiers and digests (data-model §6), given to the browser and sent back.
     - Pros: no store; the service checks every claim; no new package (`node:crypto`); nothing readable of the pack is in it.
     - Cons: the per-process key ends open packs on restart; a second instance needs a shared key; the seal grows with the line count, so the pack is capped. **Worked out** (data-model §6, DEC-F030-17): a line costs 132 characters in the payload (16-character `lineId`, 32-character digest, keys), plus 4 per source index, and each record id in `drawnOn` costs 39 (a 36-character uuid, quotes, comma). With the caps of 160 lines, 10 sources per line and 350 records, the payload is at most 45,570 characters; base64url growth (4/3) and the signature make **60,807**, inside the 61,000 limit. The figure "about 2,000 lines" in the first draft was wrong: with a 64-character digest and a uuid per source written out in full, 65,536 characters held only about 220 lines.
     - Cost: none.
     - Risk: a stolen seal is useless to another user (the `oid` check) and useless after 8 hours. It holds no wording.
  2. **Server-side cache of packs** (memory, Redis):
     - Pros: a small request body.
     - Cons: it is a store of pack text, against FR-019, D12 and IA-12; Redis would be a new service.
  3. **Trust the browser's status and wording:** FR-018 and FR-020 forbid it.
  4. **JWT via `jose`** (already a dependency):
     - Pros: a familiar format.
     - Cons: its claims are readable, and its token semantics (audience, issuer) do not fit an internal value; a plain HMAC is simpler (P3).
  5. **Encrypt the whole pack into the seal:** the browser would then hold pack text twice, and any decrypt flaw exposes text. Digests suffice.
- **Decision:** option 1.
  - **Lifetime:** 8 hours from generate, never extended.
  - **Key:** 32 random bytes per BFF process (`randomBytes`), never logged or written.
  - **Checks:** constant-time signature comparison (`timingSafeEqual`), then the version, the expiry and the `oid`.
  - **Size:** each record id is written once, in `drawnOn`, and lines point to it by index; the digest is the first 32 hex characters of the SHA-256 (the payload is HMAC-covered, so a shorter digest weakens nothing); caps of 160 lines, 10 sources per line and 350 records keep the seal at or under 60,807 characters, and the limit is 61,000. At a cap, generate cuts the pack, says so with the notice `pack-shortened` and each section's `notShown` count, and never returns an oversize seal. A request body over its limit is refused 413 (test T-SEAL-03).
  - **Wording:** each line's digest is the first 32 hex characters of the SHA-256 of its wording. "From records" wording is rebuilt from the records at review and at export, and compared with the digest; AI wording is accepted from the browser only when its digest matches an `ai-confirmed` line. Edits are taken by the service in the `edit` action, which records the new digest with the line's **original** sources (spec A-06).
  - **Part (b):** before a second BFF instance runs, the key comes from Key Vault through F-011's secret path. The same condition as F-018's DEC-F018-08, named in DEC-F030-01(b) and owned by the tech lead.
- **Consequences:**
  - **Security:** forging a seal needs the key; replaying one only repeats what the same user was allowed. Each request is still decided afresh (P7), and the seal never grants access. Digests of long AI text cannot practically be reversed, and the seal goes only to the user who already has the text.
  - **Data:** no new store.
  - **Cost:** none.
  - **Run and support:** a BFF restart ends open packs (`MSG-ENDED`).
  - **Lock-in:** none.
- **Reversal:** remove the seal and the three follow-on routes. Packs become read-only with no export. No data migration.
- **Sources:** F-030 `spec.md` (G2, `9d5442aed7e6`); `review/spec-feedback-2.md`; `reviews/spec-review.md` pass 3; constitution 1.6.0 P6, P7, P20; `integration-architecture-standard.md` 2.7.0 IA-12.
