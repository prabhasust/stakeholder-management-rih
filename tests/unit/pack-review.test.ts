// Simulated marking and pack review tests for FR-017 and FR-024.
import { describe, expect, it } from "vitest";
import { createPendingPackReview, isShowcaseBlocked } from "../../data/synthetic/pack-review";
import { SIMULATED_FOOTER, SIMULATED_WATERMARK } from "../../data/synthetic/simulated-markings";
import type { WritingAuditRecord } from "../../data/synthetic/types";

describe("FR-017 pack showcase review", () => {
  it("blocks pending showcase use and defines footer and watermark", () => {
    const review = createPendingPackReview();
    expect(isShowcaseBlocked(review)).toBe(true);
    expect(SIMULATED_FOOTER).toContain("SIMULATED DATA");
    expect(SIMULATED_WATERMARK).toBe("SIMULATED DATA");
  });

  it("FR-023 keeps showcase blocked while a writing item remains pending", () => {
    const review = createPendingPackReview();
    const pendingAudit: WritingAuditRecord = {
      itemId: "PACK-ITEM-001",
      writingRunId: "WRITE-RUN-001",
      promptText: "Synthetic storyline plan",
      modelSetting: "build-time coding agent",
      sourceFactIds: ["WF-ACT-001"],
      safetyDecisionIds: ["SYN-SAF-01"],
      generatedOutput: "Procedural simulated working context.",
      handEdit: "none",
      actorId: null,
      approvedBy: null,
      approvedAt: null,
      reviewStatus: "pending",
    };

    expect(isShowcaseBlocked(review, [pendingAudit])).toBe(true);
  });
});
