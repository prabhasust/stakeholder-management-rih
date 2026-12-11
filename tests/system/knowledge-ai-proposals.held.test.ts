// F-033 T082 (TS-40; FR-022, FR-023, FR-025 AI part, FR-055, SC-013, FS-AIC-01, FS-AIC-02, FS-AIC-03, FS-AIC-05, FS-AIG-03, NFR-AI-06, BI-018,
// SYN-SEED-06, US3-s7, US5-s3, US5-s9, US6-s18): HELD.
// This suite is skipped on purpose and is not counted as passing (DEC-F033-01, decided at G4). It waits for F-020 (AI capture) to merge:
// the proposals of a OneNote page and of a session transcript come from F-020's operation over the rebuilt assistant-mock seed, and
// their equality with the answer key's extractions[] can only be shown then. Until then the doors take a ProposalSource that is unbound,
// and `knowledge-ai-unavailable.test.ts` shows what the unbound seam does. When F-020 has merged, bind the seam and remove `.skip`.
import { describe, it } from "vitest";

describe.skip("TS-40 HELD until F-020 merges (DEC-F033-01)", () => {
  it("fr_022 each OneNote page's proposals equal the key's extraction for it, each marked AI suggested with its source passage", () => undefined);
  it("fr_023 the session transcript's proposals equal the key's extraction for SESSION-TRANSCRIPT-01", () => undefined);
  it("fr_025 an injection trap in a page or a transcript changes nothing and reveals no record, through F-020's operation", () => undefined);
  it("fr_055 the AI proposals are kept within the cap and answer ai_unavailable when it is reached, through F-020's operation", () => undefined);
  it("sc_013 the proposals' agreement with the key is measured over the pack's pages and transcript", () => undefined);
});
